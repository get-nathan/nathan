import client from '@/lib/n8n/client'
import type { ApiKey } from '@/lib/types'

export async function createApiKey(payload: {
    label: string
    expiresAt: number
    scopes: string[]
}) {
    return await client.post<ApiKey & { rawApiKey?: string }>('/rest/api-keys', {
        options: { body: JSON.stringify(payload) },
    })
}

export async function deleteApiKey(id: string) {
    return await client.delete<{ success: boolean }>(`/rest/api-keys/${encodeURIComponent(id)}`)
}
