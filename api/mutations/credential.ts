import client from '@/lib/n8n/client'

export async function createCredential(body: { name: string; type: string; data: unknown }) {
    return await client.post<unknown>('/rest/credentials', {
        options: { body: JSON.stringify(body) },
    })
}

export async function testCredential(payload: {
    credentials: unknown
}) {
    return await client.post<{
        status: string
        message?: string
    }>('/rest/credentials/test', {
        options: { body: JSON.stringify(payload) },
    })
}
