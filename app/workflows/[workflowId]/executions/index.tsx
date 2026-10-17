import { fetchExecutions } from '@/api/queries/execution'
import { fetchWorkflow } from '@/api/queries/workflow'
import ExecutionRow from '@/components/ExecutionRow'
import buildPlaceholder, { buildErrorLabel } from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useFlashlistProps, useSearchParams } from '@/lib/hooks'
import { isExecutionInProgress } from '@/lib/n8n/execution'
import { useCurrentConnectionId } from '@/store/persisted'
import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import ms from 'ms'
import { useMemo } from 'react'

export default function WorkflowExecutionsScreen() {
    const { workflowId } = useSearchParams<{ workflowId: string }>()
    const connectionId = useCurrentConnectionId()

    const workflowQuery = useQuery({
        queryKey: [connectionId, 'workflows', workflowId],
        queryFn: async () => {
            const workflow = await fetchWorkflow(workflowId)
            return workflow
        },
        enabled: !!workflowId,
    })

    const workflowExecutionsQuery = useQuery({
        queryKey: [connectionId, 'workflows', workflowId, 'executions'],
        queryFn: async () => {
            const executions = await fetchExecutions({
                filter: {
                    workflowId,
                },
            })
            return executions
        },
        enabled: !!workflowId,
        // keep polling while any listed execution hasn't finished
        refetchInterval: (query) =>
            query.state.data?.results.some((execution) => isExecutionInProgress(execution.status))
                ? ms('5s')
                : false,
    })

    const workflowExecutions = useMemo(() => {
        return workflowExecutionsQuery.data?.results || []
    }, [workflowExecutionsQuery.data])

    const Placeholder = useMemo(() => {
        const emptyWorkflow = buildPlaceholder({
            inList: true,
            isLoading: workflowQuery.isLoading,
            hasData: !!workflowQuery.data,
            emptyLabel: 'No workflow found',
            isError: workflowQuery.isError,
            errorLabel: buildErrorLabel('Failed to fetch workflow', workflowQuery.error?.message),
        })

        if (emptyWorkflow) {
            return emptyWorkflow
        }

        const emptyCredentials = buildPlaceholder({
            inList: true,
            isLoading: workflowExecutionsQuery.isLoading,
            hasData: workflowExecutions.length > 0,
            emptyLabel: 'No executions found',
            isError: workflowExecutionsQuery.isError,
            errorLabel: buildErrorLabel(
                'Failed to fetch executions',
                workflowExecutionsQuery.error?.message
            ),
        })
        return emptyCredentials
    }, [
        workflowQuery.isLoading,
        workflowQuery.isError,
        workflowQuery.error?.message,
        workflowExecutions.length,
        workflowExecutionsQuery.isLoading,
        workflowExecutionsQuery.isError,
        workflowExecutionsQuery.error?.message,
        workflowQuery.data,
    ])
    const { overrideProps } = useFlashlistProps(Placeholder)

    return (
        <FlashList
            contentInsetAdjustmentBehavior="automatic"
            refreshControl={<RefreshControl onRefresh={workflowExecutionsQuery.refetch} />}
            showsVerticalScrollIndicator={false}
            data={workflowExecutions}
            overrideProps={overrideProps}
            ListEmptyComponent={Placeholder}
            renderItem={({ item: execution, index: executionIndex }) => (
                <ExecutionRow
                    execution={execution}
                    isLight={executionIndex % 2 === 0}
                    showWorkflow={false}
                />
            )}
        />
    )
}
