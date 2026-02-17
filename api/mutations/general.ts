import client from '@/lib/n8n/client'
import type { Tag } from '@/lib/types'

// Webhooks
export async function findWebhook(body: {
    path: string
    method: string
}) {
    return await client.post<unknown>('/rest/webhooks/find', {
        options: { body: JSON.stringify(body) },
    })
}

// Tags
export async function createTag(payload: { name: string }) {
    return await client.post<Tag>('/rest/tags', {
        options: { body: JSON.stringify(payload) },
    })
}
