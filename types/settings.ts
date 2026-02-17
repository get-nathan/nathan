export interface Settings {
    inE2ETests?: boolean
    isDocker?: boolean
    databaseType?: string
    previewMode?: boolean
    endpointForm?: string
    endpointFormTest?: string
    endpointFormWaiting?: string
    endpointMcp?: string
    endpointMcpTest?: string
    endpointWebhook?: string
    endpointWebhookTest?: string
    endpointWebhookWaiting?: string
    saveDataErrorExecution?: string
    saveDataSuccessExecution?: string
    saveManualExecutions?: boolean
    saveExecutionProgress?: boolean
    executionTimeout?: number
    maxExecutionTimeout?: number
    workflowCallerPolicyDefaultOption?: string
    timezone?: string
    urlBaseWebhook?: string
    urlBaseEditor?: string
    binaryDataMode?: string
    nodeJsVersion?: string
    nodeEnv?: string
    versionCli?: string
    concurrency?: number
    isNativePythonRunnerEnabled?: boolean
    authCookie?: {
        secure?: boolean
    }
    releaseChannel?: string
    oauthCallbackUrls?: OauthCallbackUrls
    versionNotifications?: VersionNotifications
    instanceId?: string
    telemetry?: Telemetry
    posthog?: Posthog
    personalizationSurveyEnabled?: boolean
    defaultLocale?: string
    userManagement?: UserManagement
    sso?: Sso
    dataTables?: {
        maxSize?: number
    }
    publicApi?: PublicAPI
    workflowTagsDisabled?: boolean
    logLevel?: string
    hiringBannerEnabled?: boolean
    aiAssistant?: {
        enabled?: boolean
        setup?: boolean
    }
    templates?: Templates
    executionMode?: string
    isMultiMain?: boolean
    pushBackend?: string
    communityNodesEnabled?: boolean
    unverifiedCommunityNodesEnabled?: boolean
    deployment?: {
        type?: string
    }
    allowedModules?: {
        [key: string]: boolean
    }
    enterprise?: Enterprise
    mfa?: Mfa
    hideUsagePage?: boolean
    license?: License
    variables?: Variables
    banners?: {
        dismissed?: string[]
    }
    askAi?: {
        enabled?: boolean
    }
    aiBuilder?: {
        enabled?: boolean
    }
    aiCredits?: {
        enabled?: boolean
        credits?: number
    }
    workflowHistory?: WorkflowHistory
    pruning?: Pruning
    security?: Security
    easyAIWorkflowOnboarded?: boolean
    folders?: {
        enabled?: boolean
    }
    evaluation?: Evaluation
    activeModules?: string[]
    envFeatureFlags?: {
        [key: string]: boolean
    }
    missingPackages?: boolean
}

export interface Enterprise {
    sharing?: boolean
    ldap?: boolean
    saml?: boolean
    oidc?: boolean
    mfaEnforcement?: boolean
    logStreaming?: boolean
    advancedExecutionFilters?: boolean
    variables?: boolean
    sourceControl?: boolean
    auditLogs?: boolean
    externalSecrets?: boolean
    showNonProdBanner?: boolean
    debugInEditor?: boolean
    binaryDataS3?: boolean
    workflowHistory?: boolean
    workerView?: boolean
    advancedPermissions?: boolean
    apiKeyScopes?: boolean
    workflowDiffs?: boolean
    projects?: Projects
}

export interface Projects {
    team?: Variables
}

export interface Variables {
    limit?: number
}

export interface Evaluation {
    quota?: number
}

export interface License {
    consumerId?: string
    environment?: string
    planName?: string
}

export interface Mfa {
    enabled?: boolean
    enforced?: boolean
}

export interface OauthCallbackUrls {
    oauth1?: string
    oauth2?: string
}

export interface Posthog {
    enabled?: boolean
    apiHost?: string
    apiKey?: string
    autocapture?: boolean
    disableSessionRecording?: boolean
    proxy?: string
    debug?: boolean
}

export interface Pruning {
    isEnabled?: boolean
    maxAge?: number
    maxCount?: number
}

export interface PublicAPI {
    enabled?: boolean
    latestVersion?: number
    path?: string
    swaggerUi?: {
        enabled?: boolean
    }
}

export interface Security {
    blockFileAccessToN8nFiles?: boolean
}

export interface Sso {
    saml?: LDAP
    ldap?: LDAP
    oidc?: Oidc
}

export interface LDAP {
    loginEnabled?: boolean
    loginLabel?: string
}

export interface Oidc {
    loginEnabled?: boolean
    loginUrl?: string
    callbackUrl?: string
}

export interface Telemetry {
    enabled?: boolean
    config?: Config
}

export interface Config {
    key?: string
    url?: string
    proxy?: string
    sourceConfig?: string
}

export interface Templates {
    enabled?: boolean
    host?: string
}

export interface UserManagement {
    quota?: number
    showSetupOnFirstLoad?: boolean
    smtpSetup?: boolean
    authenticationMethod?: string
}

export interface VersionNotifications {
    enabled?: boolean
    endpoint?: string
    whatsNewEnabled?: boolean
    whatsNewEndpoint?: string
    infoUrl?: string
}

export interface WorkflowHistory {
    pruneTime?: number
    licensePruneTime?: number
}
