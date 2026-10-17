export type ApiData<T> = { data: T }

export type DateISO = string

export type DateRangeKey = 'day' | 'week' | '2weeks' | 'month' | 'quarter' | '6months' | 'year'

export interface ModuleSettings {
    insights: {
        summary: boolean
        dashboard: boolean
        dateRanges: Array<{
            key: DateRangeKey
            licensed: boolean
            granularity: 'hour' | 'day' | 'week'
        }>
    }
    'community-packages': {
        communityNodesEnabled: boolean
        unverifiedCommunityNodesEnabled: boolean
    }
}

export interface GlobalLimits {
    totalBytes: number
    quotaStatus: string
    dataTables: Record<string, unknown>
}

// export interface MyProject {
//     id: string
//     name: string
//     type: 'personal' | 'team' | string
//     role?: string
//     scopes?: string[]
//     icon?: string | null
//     description?: string | null
//     createdAt: DateISO
//     updatedAt: DateISO
// }

export interface Project {
    id: string
    name: string
    type: 'personal' | 'team' | string
    icon?: string | null
    description?: string | null
    createdAt: DateISO
    updatedAt: DateISO
}

export interface ProjectFragment extends Pick<Project, 'id' | 'type' | 'name' | 'icon'> {}

// export interface ProjectDetailed extends Project {
//     projectRelations?: {
//         createdAt: DateISO
//         updatedAt: DateISO
//         userId: string
//         projectId: string
//         role: Role
//     }[]
// }

// ex-ProjectDetailedWithMembers
export interface ProjectDetailed extends Project {
    relations: {
        id: string
        email: string
        firstName: string
        lastName: string
        role: string
    }[]
    scopes: string[]
}

export interface Role {
    slug: string
    displayName: string
    roleType: 'global' | 'project' | 'credential' | 'workflow' | string
    scopes: string[]
    licensed: boolean
}

export interface ApiKey {
    id: string
    userId: string
    label: string
    scopes: string[]
    apiKey?: string
    audience: string
    expiresAt: number
}

export interface Tag {
    id: string
    name: string
    createdAt: DateISO
    updatedAt: DateISO
}

export interface InsightsMetric {
    value: number
    unit: string
    deviation: number | null
}

export interface InsightsSummary {
    averageRunTime: InsightsMetric
    failed: InsightsMetric
    failureRate: InsightsMetric
    timeSaved: InsightsMetric
    total: InsightsMetric
}

export interface WorkflowSummary {
    id: string
    name: string
    resource?: string
    active: boolean
    isArchived: boolean
    settings?: Record<string, unknown>
    versionId: string
    parentFolder: string | null
    tags: Tag[]
    homeProject: ProjectFragment
    sharedWithProjects: unknown[]
    scopes: string[]
    createdAt: DateISO
    updatedAt: DateISO
}

export interface WorkflowShared {
    createdAt: DateISO
    updatedAt: DateISO
    role: string
    workflowId: string
    projectId: string
    project: ProjectDetailed
}

export interface WorkflowDetailed {
    id: string
    name: string
    active: boolean
    isArchived: boolean
    nodes: {
        parameters?: Record<string, unknown>
        id?: string
        name?: string
        type?: string
        typeVersion?: number
        position?: number[]
        webhookId?: string
        credentials?: Record<string, unknown>
    }[]
    connections: Record<string, unknown>
    settings: {
        executionOrder: 'v1' | 'v0'
        timezone?: string
        saveDataErrorExecution?: 'all' | 'none'
        saveDataSuccessExecution?: 'all' | 'none'
        saveExecutionProgress?: boolean
        saveManualExecutions?: boolean
        executionTimeout?: number
        errorWorkflow?: string
        callerPolicy?: 'workflowsFromSameOwner' | 'workflowsFromAnyOwner'
        availableInMCP?: boolean
    }
    staticData: unknown | null
    meta: unknown | null
    pinData: Record<string, unknown>
    versionId: string
    triggerCount: number
    shared?: WorkflowShared[]
    tags: Tag[]
    parentFolder?: string | null
    scopes: string[]
    createdAt: DateISO
    updatedAt: DateISO
}

export interface Credential {
    id: string
    name: string
    type: string
    data?: Record<string, unknown> | string
    isManaged: boolean
    homeProject?: ProjectFragment
    sharedWithProjects?: unknown[]
    scopes?: string[]
    createdAt?: DateISO
    updatedAt?: DateISO
}

export interface ExecutionSummary {
    id: string
    workflowId: string
    // included in execution lists
    workflowName?: string
    mode: string
    retryOf: string | null
    status: 'canceled' | 'crashed' | 'error' | 'new' | 'running' | 'success' | 'unknown' | 'waiting'
    createdAt: DateISO
    // null while queued (`new`)
    startedAt: DateISO | null
    // null until the execution finishes
    stoppedAt: DateISO | null
    waitTill: DateISO | null
    retrySuccessId: string | null
    annotation: { vote: unknown; tags: unknown[] }
    scopes: string[]
    finished: boolean
}

export interface ExecutionDetailed extends ExecutionSummary {
    deletedAt: DateISO | null
    data: string
    workflowData: {
        id: string
        name: string
        active: boolean
    }
    customData: unknown
}

export interface LicenseInfo {
    usage: {
        activeWorkflowTriggers: {
            value: number
            limit: number
            warningThreshold: number
        }
        workflowsHavingEvaluations: {
            value: number
            limit: number
        }
    }
    license: {
        planId: string
        planName: string
    }
}

// Credentials schema (from /types/credentials.json)
export interface CredentialProperty {
    displayName: string
    name: string
    type: string
    default?: unknown
    required?: boolean
    placeholder?: string
    description?: string
    hint?: string
    noDataExpression?: boolean
    typeOptions?: Record<string, unknown>
    displayOptions?: {
        show?: Record<string, unknown>
        hide?: Record<string, unknown>
    }
    options?: {
        name: string
        value: string
        description?: string
    }[]
}

export type CredentialIconUrl = string | { light: string; dark: string }

export interface CredentialDefinition {
    name: string
    displayName?: string
    documentationUrl?: string
    properties: CredentialProperty[]
    test?: {
        request?: {
            method?: string
            baseURL?: string
            url?: string
            qs?: Record<string, unknown>
            body?: unknown
        }
    }
    supportedNodes?: string[]
    iconUrl?: CredentialIconUrl
    authenticate?: {
        type?: string
        properties?: {
            headers?: Record<string, string>
            qs?: Record<string, string>
        }
    }
    httpRequestNode?: {
        name: string
        docsUrl?: string
        apiBaseUrl?: string
        apiBaseUrlPlaceholder?: string
    }
    extends?: string[]
}

// Community node types (from /rest/community-node-types)
export interface NodeProperty {
    name: string
    type: string
    default?: unknown
    options?: {
        name: string
        value: string
        action?: string
        description?: string
        routing?: unknown
    }[]
    required?: boolean
    displayName?: string
    subtitle?: string
    displayOptions?: {
        show?: Record<string, unknown>
        hide?: Record<string, unknown>
    }
    noDataExpression?: boolean
}

export interface NodeDescription {
    name: string
    codex?: unknown
    group: string[]
    inputs: string[]
    outputs: string[]
    version: number
    defaults: {
        name: string
    }
    subtitle?: string
    properties: NodeProperty[]
    description: string
    displayName: string
    originalName: string
    iconUrl?: string
}

export interface CommunityNodeType {
    nodeDescription: NodeDescription
    createdAt: DateISO
    updatedAt: DateISO
    authorGithubUrl?: string
    authorName?: string
    checksum?: string
    description?: string
    displayName?: string
    name: string
    numberOfStars?: number
    numberOfDownloads?: number
    packageName?: string
    npmVersion?: string
    isOfficialNode?: boolean
    isPublished?: boolean
    companyName?: string | null
    nodeVersions?: {
        checksum: string
        npmVersion: string
    }[]
    isInstalled: boolean
}

// User
export interface User {
    id: string
    email: string
    firstName: string
    lastName: string
    createdAt: DateISO
    lastActiveAt: DateISO
    personalizationAnswers: {
        version: string
        personalization_survey_submitted_at: DateISO
        personalization_survey_n8n_version: string
    }
    settings: {
        userActivated: boolean
        easyAIWorkflowOnboarded: boolean
    }
    disabled: boolean
    mfaEnabled: boolean
    isPending: boolean
    role: 'global:owner' | string
    signInType: string
    isOwner: boolean
    featureFlags: Record<string, string | boolean>
    globalScopes: string[]
    mfaAuthenticated: boolean
}
