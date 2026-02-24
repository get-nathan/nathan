import { loginWithMfaPrompt } from '@/lib/auth'
import { useStore } from '@/store/default'
import { usePersistedStore } from '@/store/persisted'

// In-flight login promises keyed by connection url+email to prevent duplicate logins
const inflightLogins = new Map<string, Promise<{ browserId: string; n8nAuthValue: string }>>()

async function ensureClient(
    connection: ReturnType<typeof usePersistedStore.getState>['currentConnection']
) {
    let currentClient = useStore.getState().currentClient
    if (!currentClient) {
        const key = `${connection!.url}|${connection!.email}`
        let promise = inflightLogins.get(key)
        if (!promise) {
            promise = loginWithMfaPrompt(connection!.url, connection!.email, connection!.password, {
                promptMessage:
                    'Your session expired. Enter the 6-digit code from your authenticator app to continue.',
            }).finally(() => {
                inflightLogins.delete(key)
            })
            inflightLogins.set(key, promise)
        }
        const authData = await promise
        currentClient = {
            browserId: authData.browserId,
            authToken: authData.n8nAuthValue,
        }
        useStore.setState({ currentClient })
    }
    return currentClient
}

async function http(
    path: string,
    config: RequestInit & { __parseResponse?: boolean; __unwrapData?: boolean },
    connectionId?: string
) {
    let currentClient = useStore.getState().currentClient

    const currentConnection = connectionId
        ? usePersistedStore.getState().connections.find((c) => c.id === connectionId)
        : usePersistedStore.getState().currentConnection

    if (!currentConnection) {
        throw new Error('Current connection not found')
    }

    if (!currentClient) {
        currentClient = await ensureClient(currentConnection)
    }

    const url = `${currentConnection.url}${path}`

    console.log('[n8n.http] url', url)

    const buildRequest = (client: NonNullable<typeof currentClient>): Request => {
        const headers = new Headers(config.headers as HeadersInit)

        headers.set('X-N8N-API-KEY', client.authToken)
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
        })
    }

    const attempt = async (client: NonNullable<typeof currentClient>): Promise<Response> => {
        const request = buildRequest(client)
        return await fetch(request)
    }

    let response: Response = await attempt(currentClient)

    // If unauthorized, force a fresh login and retry once
    if (response.status === 401 || response.status === 403) {
        try {
            useStore.setState({ currentClient: null })
            const refreshed = await ensureClient(currentConnection)
            response = await attempt(refreshed)
        } catch (_e) {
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
    connectionId?: string
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'GET',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, connectionId)) as T
}

async function POST<T>(
    path: string,
    config: {
        options?: RequestInit
        receiveRawBody?: boolean
        unwrapData?: boolean
    } = {},
    connectionId?: string
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'POST',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, connectionId)) as T
}

async function PUT<T>(
    path: string,
    config: {
        options?: RequestInit
        receiveRawBody?: boolean
        unwrapData?: boolean
    } = {},
    connectionId?: string
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'PUT',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, connectionId)) as T
}

async function PATCH<T>(
    path: string,
    config: {
        options?: RequestInit
        receiveRawBody?: boolean
        unwrapData?: boolean
    } = {},
    connectionId?: string
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'PATCH',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, connectionId)) as T
}

async function DELETE<T>(
    path: string,
    config: { options?: RequestInit; receiveRawBody?: boolean; unwrapData?: boolean } = {},
    connectionId?: string
) {
    const { options, receiveRawBody, unwrapData } = config
    const init = {
        method: 'DELETE',
        ...options,
        __parseResponse: !receiveRawBody,
        __unwrapData: typeof unwrapData === 'boolean' ? unwrapData : true,
    }
    return (await http(path, init, connectionId)) as T
}

export default {
    get: GET,
    post: POST,
    put: PUT,
    patch: PATCH,
    delete: DELETE,
}
