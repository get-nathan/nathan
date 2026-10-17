import client, { type ConnectionTarget } from '@/lib/n8n/client'
import type { Project, ProjectDetailed } from '@/lib/types'

export async function fetchProjects({ connection }: { connection?: ConnectionTarget } = {}) {
    return await client.get<Project[]>('/rest/projects/my-projects', undefined, connection)
}

// export async function fetchProject(name: string) {
//     const path = `/rest/projects/${encodeURIComponent(name)}`
//     return await client.get<ProjectDetailed>>(path)
// }

export async function fetchProject(
    idOrName: string,
    { connection }: { connection?: ConnectionTarget } = {}
) {
    const path = `/rest/projects/${encodeURIComponent(idOrName)}`
    return await client.get<ProjectDetailed>(path, undefined, connection)
}

export async function fetchProjectsCount() {
    return await client.get<{ personal: number; team: number }>('/rest/projects/count')
}
