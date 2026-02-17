import client from '@/lib/n8n/client'

export async function runWorkflow(
    id: string,
    body: {
        workflowData: unknown
        startNodes: unknown[]
        triggerToStartFrom?: { name: string } | null
    }
) {
    return await client.post<{
        executionId: string
    }>(`/rest/workflows/${encodeURIComponent(id)}/run`, {
        options: { body: JSON.stringify(body) },
    })
}

export async function updateWorkflow(id: string, body: unknown) {
    return await client.patch<unknown>(`/rest/workflows/${encodeURIComponent(id)}`, {
        options: { body: JSON.stringify(body as any) },
    })
}

export async function toggleWorkflow(id: string, active: boolean, versionId: string) {
    return await client.patch<unknown>(`/rest/workflows/${encodeURIComponent(id)}`, {
        options: { body: JSON.stringify({ versionId, active }) },
    })
}

export async function archiveWorkflow(id: string) {
    return await client.post<unknown>(`/rest/workflows/${encodeURIComponent(id)}/archive`)
}

export async function unarchiveWorkflow(id: string) {
    return await client.post<unknown>(`/rest/workflows/${encodeURIComponent(id)}/unarchive`)
}

export async function deleteWorkflow(id: string) {
    return await client.delete<unknown>(`/rest/workflows/${encodeURIComponent(id)}`)
}
