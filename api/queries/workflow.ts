import client from '@/lib/n8n/client'
import type { Credential, WorkflowDetailed, WorkflowSummary } from '@/lib/types'

export async function fetchWorkflows(params: {
    includeScopes?: boolean
    includeFolders?: boolean
    filter?: object
    skip?: number
    take?: number
}) {
    const search = new URLSearchParams()
    if (params.includeScopes) search.set('includeScopes', 'true')
    if (params.includeFolders) search.set('includeFolders', 'true')
    if (params.filter) search.set('filter', JSON.stringify(params.filter))
    if (typeof params.skip === 'number') search.set('skip', String(params.skip))
    if (typeof params.take === 'number') search.set('take', String(params.take))
    return await client.get<{
        count: number
        data: WorkflowSummary[]
    }>(`/rest/workflows?${search.toString()}`, {
        unwrapData: false,
    })
}

// A project's workflows without archived ones, most recently updated first
export async function fetchProjectWorkflows(projectId: string) {
    const { data } = await fetchWorkflows({ filter: { projectId } })
    return data
        .filter((workflow) => !workflow.isArchived)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
}

export async function fetchActiveWorkflows() {
    return await client.get<string[]>('/rest/active-workflows')
}

export async function fetchWorkflow(id: string) {
    return await client.get<WorkflowDetailed>(`/rest/workflows/${encodeURIComponent(id)}`)
}

// for workflow as in "available for this workflow, but not necessarily used"
export async function fetchCredentialsForWorkflow(workflowId: string) {
    return await client.get<Credential[]>(
        `/rest/credentials/for-workflow?workflowId=${encodeURIComponent(workflowId)}`
    )
}
