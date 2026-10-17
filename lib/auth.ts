import Alert from '@blazejkustra/react-native-alert'
import pRetry from 'p-retry'

// Transient statuses worth retrying; definitive errors (401, 404) are not. 429 isn't either:
// n8n rate-limits logins (5 per window) and quick retries only use up the remaining attempts.
const RETRYABLE_STATUSES = new Set([408, 500, 502, 503, 504])

class RetryableStatusError extends Error {
    readonly response: Response

    constructor(response: Response) {
        super(`Retryable HTTP status ${response.status}`)
        this.response = response
    }
}

export async function fetchWithRetry(
    input: RequestInfo | URL,
    init?: RequestInit
): Promise<Response> {
    try {
        return await pRetry(
            async () => {
                const response = await fetch(input, init)
                if (RETRYABLE_STATUSES.has(response.status)) {
                    throw new RetryableStatusError(response)
                }
                return response
            },
            {
                retries: 5,
                minTimeout: 250,
                // Can't pass init.signal as p-retry's `signal` option: RN's
                // AbortSignal shim lacks throwIfAborted(), which p-retry calls.
                shouldRetry: () => !init?.signal?.aborted,
            }
        )
    } catch (error) {
        // Retries exhausted on an HTTP error: hand back the last response so
        // callers still see its status and body.
        if (error instanceof RetryableStatusError) return error.response
        throw error
    }
}

// multiple cookies can be folded into one header, separated by commas
const N8N_AUTH_COOKIE_REGEX = /(?:^|[;,]\s*)n8n-auth=([^;,]+)/

export const NOT_N8N_MESSAGE = "This doesn't look like an n8n instance, please check the URL."

export function isJsonResponse(response: Response) {
    return (response.headers.get('content-type') || '').includes('application/json')
}

export function generateBrowserId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0 // 0..15
        const v = c === 'x' ? r : (r & 0x3) | 0x8 // set RFC 4122 variant
        return v.toString(16)
    })
}

export class MfaRequiredError extends Error {
    constructor() {
        super('MFA required')
        this.name = 'MfaRequiredError'
    }
}

export class MfaCancelledError extends Error {
    constructor() {
        super('MFA cancelled')
        this.name = 'MfaCancelledError'
    }
}

export async function login(url: string, email: string, password: string, mfaCode?: string) {
    const browserId = generateBrowserId()

    const body: Record<string, string> = {
        emailOrLdapLoginId: email,
        password: password,
    }

    if (mfaCode) {
        body.mfaCode = mfaCode
    }

    const res = await fetchWithRetry(`${url}/rest/login`, {
        method: 'POST',
        body: JSON.stringify(body),
        headers: {
            'Accept': 'application/json, text/plain, */*',
            'Content-Type': 'application/json',
            'User-Agent':
                'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
            'browser-id': browserId,
        },
    })

    const data = await readLoginResponse(res, !!mfaCode)

    const n8nAuthValue = (res.headers.get('set-cookie') || '').match(N8N_AUTH_COOKIE_REGEX)?.[1]

    if (!n8nAuthValue) {
        throw new Error('Failed to login')
    }

    const userId = data.data?.id

    return {
        browserId,
        n8nAuthValue,
        userId,
    }
}

function rateLimitMessage(res: Response) {
    const retryAfter = Number(res.headers.get('retry-after'))
    return retryAfter > 0
        ? `Too many login attempts, please try again in ${retryAfter} seconds.`
        : 'Too many login attempts, please try again in a minute.'
}

// Parses the /rest/login response, throwing a readable error for anything but a login
async function readLoginResponse(res: Response, withMfaCode: boolean) {
    // checked before the content type, since n8n answers rate-limited logins with plain text
    if (res.status === 429) {
        throw new Error(rateLimitMessage(res))
    }

    // a wrong URL usually answers with an HTML page
    if (!isJsonResponse(res)) {
        throw new Error(
            res.status >= 500
                ? `The server is not responding (HTTP ${res.status})`
                : NOT_N8N_MESSAGE
        )
    }

    const data = await res.json().catch(() => null)
    if (!data) {
        throw new Error(NOT_N8N_MESSAGE)
    }

    // Check if 2FA is required
    if (data.code === 998) {
        throw new MfaRequiredError()
    }

    if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
            throw new Error(withMfaCode ? 'Invalid two-factor code' : 'Invalid credentials')
        }
        throw new Error(data.message || `Could not log in (HTTP ${res.status})`)
    }

    return data
}

export async function loginWithMfaPrompt(
    url: string,
    email: string,
    password: string,
    options?: { promptMessage?: string; mfaCode?: string }
): Promise<{ browserId: string; n8nAuthValue: string; userId: string }> {
    try {
        return await login(url, email, password, options?.mfaCode)
    } catch (error) {
        if (error instanceof MfaRequiredError) {
            return new Promise((resolve, reject) => {
                Alert.prompt(
                    'Two-Factor Authentication',
                    options?.promptMessage || 'Enter the 6-digit code from your authenticator app',
                    [
                        {
                            text: 'Cancel',
                            style: 'cancel',
                            onPress: () => reject(new MfaCancelledError()),
                        },
                        {
                            text: 'Verify',
                            onPress: async (code?: string) => {
                                if (!code) {
                                    reject(new MfaCancelledError())
                                    return
                                }
                                try {
                                    const result = await loginWithMfaPrompt(url, email, password, {
                                        ...options,
                                        mfaCode: code,
                                    })
                                    resolve(result)
                                } catch (err) {
                                    reject(err)
                                }
                            },
                        },
                    ]
                )
            })
        }
        throw error
    }
}
