import { MfaCancelledError, MfaRequiredError, login, loginWithMfaPrompt } from '@/lib/auth'
import { type Session, useStore } from '@/store/default'
import { type Connection, usePersistedStore } from '@/store/persisted'

// In-flight logins keyed by connection id, so concurrent requests share one login
const inflightLogins = new Map<string, { promise: Promise<Session>; prompt: boolean }>()

/**
 * Returns the connection's session, logging in when there is none yet.
 * With `prompt: false` it never asks for an MFA code and throws `MfaRequiredError` instead.
 */
export async function ensureSession(
    connection: Connection,
    { prompt = true }: { prompt?: boolean } = {}
): Promise<Session> {
    const existing = useStore.getState().sessions[connection.id]
    if (existing) return existing

    const inflight = inflightLogins.get(connection.id)
    if (inflight) {
        try {
            return await inflight.promise
        } catch (error) {
            // a background login can't ask for the MFA code, so ask now
            if (prompt && !inflight.prompt && error instanceof MfaRequiredError) {
                return await ensureSession(connection, { prompt })
            }
            throw error
        }
    }

    const promise = (async () => {
        try {
            const authData = prompt
                ? await loginWithMfaPrompt(connection.url, connection.email, connection.password, {
                      promptMessage:
                          'Your session expired. Enter the 6-digit code from your authenticator app to continue.',
                  })
                : await login(connection.url, connection.email, connection.password)
            const session = { browserId: authData.browserId, authToken: authData.n8nAuthValue }
            // don't bring back a connection that was removed while logging in
            if (usePersistedStore.getState().connections.some((c) => c.id === connection.id)) {
                useStore.getState().setSession(connection.id, session)
            }
            return session
        } finally {
            inflightLogins.delete(connection.id)
        }
    })()
    inflightLogins.set(connection.id, { promise, prompt })
    return await promise
}

// Drops a session that stopped working, unless another request already replaced it
function invalidateSession(connectionId: string, session: Session) {
    if (useStore.getState().sessions[connectionId]?.authToken === session.authToken) {
        useStore.getState().clearSession(connectionId)
    }
}

/** Logs in again even when the connection has a session, e.g. to hand widgets a fresh token. */
export async function refreshSession(connection: Connection) {
    const session = useStore.getState().sessions[connection.id]
    if (session) invalidateSession(connection.id, session)
    return await ensureSession(connection)
}

// Requests go to the current connection unless a connection (or its id) is given
export type ConnectionTarget = string | Connection

function resolveConnection(target?: ConnectionTarget) {
    if (target && typeof target === 'object') return target
    const { connections, currentConnection } = usePersistedStore.getState()
    return target ? connections.find((c) => c.id === target) : currentConnection
}

async function http(
    path: string,
    config: RequestInit & { __parseResponse?: boolean; __unwrapData?: boolean },
    target?: ConnectionTarget
) {
    const connection = resolveConnection(target)

    if (!connection) {
        throw new Error('Current connection not found')
    }

    // only the connection on screen may ask for an MFA code; others fail quietly
    const prompt = connection.id === usePersistedStore.getState().currentConnection?.id

    const session = await ensureSession(connection, { prompt })

    const url = `${connection.url}${path}`

    console.log('[n8n.http] url', url)

    const buildRequest = (client: Session): Request => {
        const headers = new Headers(config.headers as HeadersInit)

        headers.set('X-N8N-API-KEY', client.authToken)
        // the session cookie is sent by hand and the native cookie jar is skipped, because the jar
        // keeps one cookie per host and every login to a host would replace it
        headers.set('Cookie', `n8n-auth=${client.authToken}`)
        headers.set('browser-id', client.browserId)
        headers.set(
            'User-Agent',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36'
        )

        if (!headers.has('Content-Type') && !headers.has('content-type')) {
            headers.set('Content-Type', 'application/json')
        }

        return new Request(url, {
            ...config,
            headers,
            credentials: 'omit',
        })
    }

    const attempt = async (client: Session): Promise<Response> => {
        const request = buildRequest(client)
        return await fetch(request)
    }

    let response: Response = await attempt(session)

    // If the session expired, log in again and retry once.
    // 403 means missing scopes or license, which a new login doesn't fix.
    if (response.status === 401) {
        try {
            invalidateSession(connection.id, session)
            const refreshed = await ensureSession(connection, { prompt })
            response = await attempt(refreshed)
        } catch (error) {
            if (error instanceof MfaRequiredError || error instanceof MfaCancelledError) {
                throw error
            }
            // fall through to normal error handling below
        }
    }

    if (!response.ok) {
        let message = `HTTP ${response.status}`
        const contentType = response.headers.get('content-type') || ''
        try {
            if (contentType.includes('application/json')) {
                const errJson = (await response.json()) as any
                console.log('[n8n.http] errJson', errJson)
                const maybeMessage = errJson?.error?.message || errJson?.message
                if (maybeMessage) message = maybeMessage
            } else {
                const text = await response.text()
                if (text) message = text
            }
        } catch (_parseErr) {
            // ignore parse errors; use default message
        }
        throw new Error(message)
    }

    // Handle no content
    if (response.status === 204) {
        return null as any
    }

    if (!config.__parseResponse) {
        const text = await response.text()
        return text as any
    }

    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
        try {
            const data = (await response.json()) as any
            if (config.__unwrapData) {
                if (!('data' in data)) {
                    throw new Error('Response is not a valid API data object')
                }
                return data.data
            }
            return data
        } catch (error) {
            console.log('[n8n.http] Error parsing JSON response', error)
            return null as any
        }
    }

    // Fallback: return text for non-JSON
    const text = await response.text()
    return (text || null) as any
}

async function GET<T>(
    path: string,
    config: { options?: RequestInit; receiveRawBody?: boolean; unwrapData?: boolean } = {},
    target?: ConnectionTarget
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'GET',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, target)) as T
}

async function POST<T>(
    path: string,
    config: {
        options?: RequestInit
        receiveRawBody?: boolean
        unwrapData?: boolean
    } = {},
    target?: ConnectionTarget
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'POST',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, target)) as T
}

async function PUT<T>(
    path: string,
    config: {
        options?: RequestInit
        receiveRawBody?: boolean
        unwrapData?: boolean
    } = {},
    target?: ConnectionTarget
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'PUT',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, target)) as T
}

async function PATCH<T>(
    path: string,
    config: {
        options?: RequestInit
        receiveRawBody?: boolean
        unwrapData?: boolean
    } = {},
    target?: ConnectionTarget
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'PATCH',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, target)) as T
}

async function DELETE<T>(
    path: string,
    config: { options?: RequestInit; receiveRawBody?: boolean; unwrapData?: boolean } = {},
    target?: ConnectionTarget
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'DELETE',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, target)) as T
}

export default {
    get: GET,
    post: POST,
    put: PUT,
    patch: PATCH,
    delete: DELETE,
}
