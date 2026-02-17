import Alert from '@blazejkustra/react-native-alert'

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

    const res = await fetch(`${url}/rest/login`, {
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

    const data = await res.json()
    console.log('[login] data', JSON.stringify(data, null, 2))

    // Check if 2FA is required
    if (data.code === 998) {
        throw new MfaRequiredError()
    }

    if (!res.ok) {
        throw new Error('Invalid credentials')
    }

    const setCookie = res.headers.get('set-cookie')
    const n8nAuth = setCookie?.split('; ').find((cookie) => cookie.startsWith('n8n-auth='))
    const n8nAuthValue = n8nAuth?.split('=')[1]

    if (!n8nAuthValue) {
        throw new Error('Failed to login')
    }

    const userId = data.data.id

    return {
        browserId,
        n8nAuthValue,
        userId,
    }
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
