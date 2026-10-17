import client from '@/lib/n8n/client'
import type { Credential, CredentialDefinition } from '@/lib/types'

export async function fetchCredentials(params?: {
    includeScopes?: boolean
    includeData?: boolean
    filter?: object
}) {
    const search = new URLSearchParams()
    if (params?.includeScopes) search.set('includeScopes', 'true')
    if (params?.includeData) search.set('includeData', 'true')
    if (params?.filter) search.set('filter', JSON.stringify(params.filter))
    const qs = search.toString()
    return await client.get<Credential[]>(`/rest/credentials${qs ? `?${qs}` : ''}`)
}

export async function fetchCredential(id: string) {
    const search = new URLSearchParams()
    search.set('includeData', 'true')
    return await client.get<Credential>(
        `/rest/credentials/${encodeURIComponent(id)}?${search.toString()}`
    )
}

export async function updateCredential(
    id: string,
    payload: Partial<
        Pick<Credential, 'id' | 'name' | 'type' | 'homeProject' | 'sharedWithProjects'>
    > & {
        data?: Record<string, unknown> | string
    }
) {
    return await client.patch<Credential>(`/rest/credentials/${encodeURIComponent(id)}`, {
        options: {
            body: JSON.stringify(payload),
        },
    })
}

export async function deleteCredential(id: string) {
    return await client.delete<void>(`/rest/credentials/${encodeURIComponent(id)}`)
}

// Credentials schema JSON
export async function fetchCredentialSchema() {
    return await client.get<CredentialDefinition[]>('/types/credentials.json', {
        unwrapData: false,
    })
}
