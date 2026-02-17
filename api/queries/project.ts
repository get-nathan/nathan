import client from '@/lib/n8n/client'
import type { Project, ProjectDetailed } from '@/lib/types'

export async function fetchProjects({ connectionId }: { connectionId?: string } = {}) {
    return await client.get<Project[]>('/rest/projects/my-projects', undefined, connectionId)
}

// export async function fetchProject(name: string) {
//     const path = `/rest/projects/${encodeURIComponent(name)}`
//     return await client.get<ProjectDetailed>>(path)
// }

export async function fetchProject(
    idOrName: string,
    { connectionId }: { connectionId?: string } = {}
) {
    const path = `/rest/projects/${encodeURIComponent(idOrName)}`
    return await client.get<ProjectDetailed>(path, undefined, connectionId)
}

export async function fetchProjectsCount() {
    return await client.get<{ personal: number; team: number }>('/rest/projects/count')
}
