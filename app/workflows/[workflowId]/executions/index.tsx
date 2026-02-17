import { fetchExecutions } from '@/api/queries/execution'
import { fetchWorkflow } from '@/api/queries/workflow'
import ExecutionRow from '@/components/ExecutionRow'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useFlashlistProps, useSearchParams } from '@/lib/hooks'
import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

export default function WorkflowExecutionsScreen() {
    const { workflowId } = useSearchParams<{ workflowId: string }>()

    const workflowQuery = useQuery({
        queryKey: ['workflows', workflowId],
        queryFn: async () => {
            const workflow = await fetchWorkflow(workflowId)
            return workflow
        },
        enabled: !!workflowId,
    })

    const workflowExecutionsQuery = useQuery({
        queryKey: ['workflows', workflowId, 'executions'],
        queryFn: async () => {
            const executions = await fetchExecutions({
                filter: {
                    workflowId,
                },
            })
            return executions
        },
        enabled: !!workflowId,
    })

    const workflowExecutions = useMemo(() => {
        return workflowExecutionsQuery.data?.results || []
    }, [workflowExecutionsQuery.data])

    const Placeholder = useMemo(() => {
        const emptyWorkflow = buildPlaceholder({
            isLoading: workflowQuery.isLoading,
            hasData: !!workflowQuery.data,
            emptyLabel: 'No workflow found',
            isError: workflowQuery.isError,
            errorLabel:
                'Failed to fetch workflow' + workflowQuery.error?.message
                    ? `(${workflowQuery.error?.message})`
                    : '',
        })

        if (emptyWorkflow) {
            return emptyWorkflow
        }

        const emptyCredentials = buildPlaceholder({
            isLoading: workflowExecutionsQuery.isLoading,
            hasData: workflowExecutions.length > 0,
            emptyLabel: 'No executions found',
            isError: workflowExecutionsQuery.isError,
            errorLabel:
                'Failed to fetch executions' + workflowExecutionsQuery.error?.message
                    ? `(${workflowExecutionsQuery.error?.message})`
                    : '',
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
                <ExecutionRow execution={execution} isLight={executionIndex % 2 === 0} />
            )}
        />
    )
}
