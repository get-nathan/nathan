import client from '@/lib/n8n/client'
import type { ExecutionDetailed, ExecutionSummary } from '@/lib/types'

export async function fetchExecutions(params?: { filter?: object; limit?: number }) {
    const search = new URLSearchParams()
    if (params?.filter) search.set('filter', JSON.stringify(params.filter))
    if (typeof params?.limit === 'number') search.set('limit', String(params.limit))
    const qs = search.toString()
    return await client.get<{
        results: ExecutionSummary[]
        count: number
        estimated: boolean
        concurrentExecutionsCount: number
    }>(`/rest/executions${qs ? `?${qs}` : ''}`)
}

export async function fetchExecution(id: string) {
    return await client.get<ExecutionDetailed>(`/rest/executions/${encodeURIComponent(id)}`)
}
