import client from '@/lib/n8n/client'

// without `projectId` n8n puts the credential in the personal project
export async function createCredential(body: {
    name: string
    type: string
    data: unknown
    projectId?: string
}) {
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
