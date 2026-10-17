import { fetchExecutions } from '@/api/queries/execution'
import ExecutionRow from '@/components/ExecutionRow'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useFlashlistProps } from '@/lib/hooks'
import { isExecutionInProgress } from '@/lib/n8n/execution'
import { usePersistedStore } from '@/store/persisted'
import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import ms from 'ms'
import { useMemo } from 'react'

export default function ExecutionsAllScreen() {
    const currentConnection = usePersistedStore((state) => state.currentConnection)
    const currentProjectId = useMemo(() => currentConnection?.currentProjectId, [currentConnection])

    const executionsQuery = useQuery({
        queryKey: [currentConnection?.id, 'projects', currentProjectId, 'executions'],
        queryFn: () => fetchExecutions({ limit: 100 }),
        enabled: !!currentProjectId,
        // keep polling while any listed execution hasn't finished
        refetchInterval: (query) =>
            query.state.data?.results.some((execution) => isExecutionInProgress(execution.status))
                ? ms('5s')
                : false,
    })

    const executions = useMemo(() => {
        return executionsQuery.data?.results || []
    }, [executionsQuery.data])

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            inList: true,
            isLoading: executionsQuery.isLoading,
            isError: executionsQuery.isError,
            hasData: executions.length > 0,
            emptyLabel: 'No executions found, run a workflow first!',
            errorLabel: executionsQuery.isError
                ? 'Error: ' + executionsQuery.error.message
                : 'An error occurred while fetching executions, please try again later.',
        })
    }, [
        executionsQuery.isLoading,
        executionsQuery.isError,
        executions.length,
        executionsQuery.error?.message,
    ])
    const { overrideProps } = useFlashlistProps(Placeholder)

    return (
        <FlashList
            contentInsetAdjustmentBehavior="automatic"
            refreshControl={<RefreshControl onRefresh={executionsQuery.refetch} />}
            showsVerticalScrollIndicator={false}
            data={executions}
            overrideProps={overrideProps}
            ListEmptyComponent={Placeholder}
            renderItem={({ item: execution, index }) => (
                <ExecutionRow execution={execution} isLight={index % 2 === 0} />
            )}
        />
    )
}
