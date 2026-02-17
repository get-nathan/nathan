import { fetchExecutions } from '@/api/queries/execution'
import ExecutionRow from '@/components/ExecutionRow'
import buildPlaceholder from '@/components/base/Placeholder'
import { usePersistedStore } from '@/store/persisted'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { ScrollView } from 'react-native'

export default function ExecutionsAllScreen() {
    const currentConnection = usePersistedStore((state) => state.currentConnection)
    const currentProjectId = useMemo(() => currentConnection?.currentProjectId, [currentConnection])

    const executionsQuery = useQuery({
        queryKey: ['projects', currentProjectId, 'executions'],
        queryFn: () => fetchExecutions({ limit: 100 }),
        enabled: !!currentProjectId,
    })

    const executions = useMemo(() => {
        return executionsQuery.data?.results || []
    }, [executionsQuery.data])

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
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

    if (Placeholder) {
        return Placeholder
    }

    return (
        <ScrollView
            contentInsetAdjustmentBehavior="automatic"
            nestedScrollEnabled={true}
            style={{ flex: 1 }}
            contentContainerStyle={{
                flexDirection: 'column',
                paddingBottom: 32,
            }}
        >
            {executions?.map((execution, index) => (
                <ExecutionRow key={execution.id} execution={execution} isLight={index % 2 === 0} />
            ))}
        </ScrollView>
    )
}
