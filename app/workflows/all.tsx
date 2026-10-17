import { fetchProjectWorkflows } from '@/api/queries/workflow'
import WorkflowCard from '@/components/WorkflowCard'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { usePersistedStore } from '@/store/persisted'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useMemo } from 'react'
import { ScrollView } from 'react-native'

export default function WorkflowAllScreen() {
    const currentConnection = usePersistedStore((state) => state.currentConnection)
    const currentProjectId = useMemo(() => currentConnection?.currentProjectId, [currentConnection])

    // same query as the home screen's recent workflows
    const projectWorkflowsQuery = useQuery({
        queryKey: [currentConnection?.id, 'projects', currentProjectId, 'workflows'],
        queryFn: () => fetchProjectWorkflows(currentProjectId!),
        enabled: !!currentProjectId,
    })

    const workflows = useMemo(() => {
        return projectWorkflowsQuery.data || []
    }, [projectWorkflowsQuery.data])

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            isLoading: projectWorkflowsQuery.isLoading,
            isError: projectWorkflowsQuery.isError,
            hasData: workflows.length > 0,
            emptyLabel: 'No workflows found, create one in the N8N Web Editor!',
            errorLabel: projectWorkflowsQuery.isError
                ? 'Error: ' + projectWorkflowsQuery.error.message
                : 'An error occurred while fetching workflows, please try again later.',
        })
    }, [
        projectWorkflowsQuery.isLoading,
        projectWorkflowsQuery.isError,
        workflows.length,
        projectWorkflowsQuery.error?.message,
    ])

    if (Placeholder) {
        return Placeholder
    }

    return (
        <ScrollView
            contentInsetAdjustmentBehavior="automatic"
            nestedScrollEnabled={true}
            refreshControl={<RefreshControl onRefresh={projectWorkflowsQuery.refetch} />}
            style={{ flex: 1 }}
            contentContainerStyle={{
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 15,
                padding: 16,
                paddingBottom: 32,
            }}
        >
            {workflows?.map((workflow) => (
                <WorkflowCard
                    key={workflow.id}
                    workflow={workflow}
                    onPress={() => {
                        router.back()
                    }}
                />
            ))}
        </ScrollView>
    )
}
