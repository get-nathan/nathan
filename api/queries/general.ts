import client, { type ConnectionTarget } from '@/lib/n8n/client'
import type {
    ApiKey,
    CommunityNodeType,
    DateRangeKey,
    GlobalLimits,
    InsightsSummary,
    LicenseInfo,
    ModuleSettings,
    Role,
    Tag,
    User,
} from '@/lib/types'
import type { Settings } from '@/types/settings'

export async function fetchUser({ connection }: { connection?: ConnectionTarget } = {}) {
    return await client.get<User>('/rest/login', undefined, connection)
}

export async function fetchModuleSettings() {
    return await client.get<ModuleSettings>('/rest/module-settings')
}

export async function fetchSettings() {
    return await client.get<Settings>('/rest/settings')
}

export async function fetchGlobalLimits() {
    return await client.get<GlobalLimits>('/rest/data-tables-global/limits')
}

export async function fetchInsightsSummary(dateRange: DateRangeKey) {
    const path = `/rest/insights/summary?dateRange=${encodeURIComponent(dateRange)}`
    return await client.get<InsightsSummary>(path)
}

export async function fetchRoles() {
    return await client.get<{
        global: Role[]
        project: Role[]
        credential: Role[]
        workflow: Role[]
    }>('/rest/roles')
}

export async function fetchApiKeys() {
    return await client.get<ApiKey[]>('/rest/api-keys')
}

export async function fetchApiKeysAvailableScopes() {
    return await client.get<string[]>('/rest/api-keys/scopes')
}

// Community node types (schema)
export async function fetchCommunityNodeTypes() {
    return await client.get<CommunityNodeType[]>('/rest/community-node-types')
}

export async function fetchTimezones() {
    return await client.get<Record<string, string>>('/rest/options/timezones')
}

// License
export async function fetchLicenseInfo() {
    return await client.get<LicenseInfo>('/rest/license')
}

// Tags
export async function fetchTags({ withUsageCount = false } = {}) {
    const search = new URLSearchParams()
    if (withUsageCount) search.set('withUsageCount', 'true')
    const qs = search.toString()
    return await client.get<Tag[]>(`/rest/tags${qs ? `?${qs}` : ''}`)
}
