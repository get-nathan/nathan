// Minimal local type shapes to avoid external dependency on n8n-workflow
export type INodeExecutionData = {
    json?: Record<string, unknown>
    binary?: Record<string, unknown>
    pairedItem?: { item: number; input?: number } | Array<{ item: number; input?: number }> | number
    [key: string]: unknown
}

// Serialized node or workflow error, as stored in the execution data
export type ExecutionError = {
    message?: string
    description?: string | null
    name?: string
    node?: { name?: string }
}

export type ITaskData = {
    executionIndex?: number
    startTime?: number
    executionTime?: number
    executionStatus?: string
    error?: ExecutionError
    data?: {
        main?: Array<INodeExecutionData[] | null | undefined>
        [key: string]: any
    } | null
    source?: Array<null | {
        previousNode?: string
        previousNodeRun?: number
        previousNodeOutput?: number
    }>
}

export type IRunData = Record<string, ITaskData[]>
export type IPinData = Record<string, { main?: Array<INodeExecutionData[] | null | undefined> }>

export type ExecutionRunData = { runData: IRunData; pinData?: IPinData; error?: ExecutionError }

export function getExecutionRunData(execution: unknown): ExecutionRunData | null {
    const container = (execution as any) ?? {}
    const res1 = container?.data?.resultData ?? container?.resultData
    if (!res1 || typeof res1 !== 'object') return null
    const runData: IRunData | undefined = (res1 as any).runData
    if (!runData || typeof runData !== 'object') return null
    const pinData: IPinData | undefined = (res1 as any).pinData
    const error: ExecutionError | undefined = (res1 as any).error
    return { runData, pinData, error }
}

// Statuses an execution can still move on from
export const IN_PROGRESS_EXECUTION_STATUSES = ['new', 'running', 'waiting']

export function isExecutionInProgress(status?: string) {
    return !!status && IN_PROGRESS_EXECUTION_STATUSES.includes(status)
}

export function getLastTask(tasks: ITaskData[] | undefined | null): ITaskData | undefined {
    if (!Array.isArray(tasks) || tasks.length === 0) return undefined
    const withIndex = tasks
        .map((t, idx) => ({ t, idx, ex: (t as any)?.executionIndex }))
        .sort((a, b) => {
            const ae = typeof a.ex === 'number' ? a.ex : a.idx
            const be = typeof b.ex === 'number' ? b.ex : b.idx
            return ae - be
        })
    return withIndex[withIndex.length - 1].t
}

export function flattenMain(data: ITaskData['data'] | undefined | null): INodeExecutionData[] {
    const main = (data as any)?.main as Array<INodeExecutionData[] | null | undefined> | undefined
    if (!Array.isArray(main)) return []
    const out: INodeExecutionData[] = []
    for (const branch of main) {
        if (!Array.isArray(branch)) continue
        for (const item of branch) out.push(item)
    }
    return out
}

function getSourceItemsFromRunData(
    runData: IRunData,
    pinData: IPinData | undefined,
    source: NonNullable<ITaskData['source']>
): INodeExecutionData[] {
    const collected: INodeExecutionData[] = []
    for (const s of source) {
        if (!s) continue
        const node = (s as any).previousNode as string | undefined
        if (!node) continue
        const run = (s as any).previousNodeRun ?? 0
        const output = (s as any).previousNodeOutput ?? 0

        const prevTask = runData[node]?.[run]
        let items = (prevTask?.data?.main?.[output] as INodeExecutionData[] | undefined) ?? []
        if (items.length === 0 && pinData && (pinData as any)[node]?.main?.[output]) {
            items = (pinData as any)[node].main[output] as INodeExecutionData[]
        }
        if (Array.isArray(items)) collected.push(...items)
    }
    return collected
}

export function getAggregatedInputItems(
    lastTask: ITaskData | undefined,
    runData: IRunData,
    pinData?: IPinData
): INodeExecutionData[] {
    if (!lastTask) return []
    const source = lastTask.source ?? []
    if (!Array.isArray(source) || source.length === 0) return []
    return getSourceItemsFromRunData(runData, pinData, source)
}

export function getAggregatedOutputItems(lastTask: ITaskData | undefined): INodeExecutionData[] {
    if (!lastTask) return []
    return flattenMain(lastTask.data)
}

export type Step = {
    nodeName: string
    input: INodeExecutionData[]
    output: INodeExecutionData[]
    meta: {
        executionIndex?: number
        startTime?: number
        executionTime?: number
        executionStatus?: string
    }
    error?: ExecutionError
}

export function buildExecutionSteps(runData: IRunData, pinData?: IPinData): Step[] {
    const steps: Step[] = []
    for (const nodeName of Object.keys(runData)) {
        const lastTask = getLastTask(runData[nodeName])
        const input = getAggregatedInputItems(lastTask, runData, pinData)
        const output = getAggregatedOutputItems(lastTask)
        const meta = {
            executionIndex: (lastTask as any)?.executionIndex,
            startTime: (lastTask as any)?.startTime,
            executionTime: (lastTask as any)?.executionTime,
            executionStatus: (lastTask as any)?.executionStatus,
        }
        steps.push({ nodeName, input, output, meta, error: lastTask?.error })
    }
    return steps
}
