import { fetchExecution } from '@/api/queries/execution'
import InfoRow from '@/components/base/InfoRow'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import Text from '@/components/base/Text'
import { formatDate } from '@/lib/format'
import { buildExecutionSteps, getExecutionRunData } from '@/lib/n8n/execution'
import { rehydrateIndexedJson } from '@/lib/n8n/rehydrate'
import { COLORS } from '@/theme/colors'
import { useQuery } from '@tanstack/react-query'
import { Stack, useLocalSearchParams, useNavigation } from 'expo-router'
import { useLayoutEffect, useMemo } from 'react'
import { ScrollView, View } from 'react-native'

export default function ExecutionIndexScreen() {
    const { executionId } = useLocalSearchParams<{ executionId: string }>()
    const navigation = useNavigation()

    const executionQuery = useQuery({
        queryKey: ['executions', executionId],
        queryFn: async () => {
            const execution = await fetchExecution(executionId)
            return execution
        },
        enabled: !!executionId,
    })

    const execution = useMemo(() => {
        return executionQuery.data
    }, [executionQuery.data])

    // console.log('execution', JSON.stringify(JSON.parse(execution?.data || '{}'), null, 2))

    const steps = useMemo(() => {
        if (!execution?.data) return [] as any[]
        const heap = JSON.parse(execution.data)
        const hydrated = rehydrateIndexedJson(heap) as any
        const payload = getExecutionRunData(hydrated)
        if (!payload) return []
        return buildExecutionSteps(payload.runData, payload.pinData)
    }, [execution?.data])

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            isLoading: executionQuery.isLoading,
            isError: executionQuery.isError,
            hasData: !!execution,
            emptyLabel: 'Missing execution',
            errorLabel: executionQuery.isError
                ? 'Error: ' + executionQuery.error.message
                : 'Could not fetch execution, please try again later.',
        })
    }, [executionQuery.isLoading, executionQuery.isError, executionQuery.error?.message, execution])

    useLayoutEffect(() => {
        // this changes the visual title of the page
        if (execution?.id) {
            navigation.setOptions({
                title: new Date(execution.startedAt).toLocaleString(),
            })
        }
    }, [navigation, execution])

    // pleasing compiler
    if (Placeholder || !execution) {
        return Placeholder
    }

    return (
        <>
            <Stack.Screen
                // name="index"
                options={{
                    // this changes the navigation title that appears next to "Back"
                    title: execution.id,
                    // headerRight: () => (
                    //     <TouchableOpacity
                    //         style={{
                    //             width: 20,
                    //             height: 20,
                    //         }}
                    //         onPress={() => {
                    //             queryClient.clear()
                    //         }}
                    //     >
                    //         <Ionicons name="cog" size={20} color={COLORS.gray950} />
                    //     </TouchableOpacity>
                    // ),
                }}
            />
            <ScrollView
                style={{ flex: 1 }}
                contentInsetAdjustmentBehavior="automatic"
                showsVerticalScrollIndicator={false}
                refreshControl={<RefreshControl onRefresh={executionQuery.refetch} />}
                contentContainerStyle={{ gap: 0, padding: 0 }}
            >
                <InfoRow label="Execution ID" value={execution.id} />
                <InfoRow label="Workflow" value={execution.workflowData.name} isLight={true} />
                <InfoRow label="Status" value={execution.status.toUpperCase()} />
                <InfoRow
                    label="Finished"
                    value={execution.finished ? 'YES' : 'NO'}
                    isLight={true}
                />
                <InfoRow
                    label="Run Time"
                    value={`${
                        new Date(execution.stoppedAt).getTime() -
                        new Date(execution.startedAt).getTime()
                    }ms`}
                />
                <InfoRow label="Created" value={formatDate(execution.createdAt)} isLight={true} />
                <InfoRow label="Started" value={formatDate(execution.startedAt)} />
                <InfoRow label="Stopped" value={formatDate(execution.stoppedAt)} isLight={true} />

                <InfoRow
                    label="Logs"
                    value={steps.length}
                    borderBottom={false}
                    description={
                        <View
                            style={{
                                flexDirection: 'column',
                                gap: 16,
                            }}
                        >
                            {steps.map((step) => (
                                <View
                                    key={step.nodeName}
                                    style={{
                                        paddingVertical: 16,
                                        borderRadius: 14,
                                        borderWidth: 1,
                                        borderColor: COLORS.hr,
                                        backgroundColor: COLORS.bgLevel2,
                                    }}
                                >
                                    <Text
                                        style={{
                                            fontWeight: '600',
                                            color: COLORS.text,
                                            marginBottom: 4,
                                            paddingHorizontal: 16,
                                        }}
                                    >
                                        {step.nodeName}
                                    </Text>
                                    <InfoRow
                                        label="Input"
                                        value={`${step.input.length} item${step.input.length === 1 ? '' : 's'}`}
                                        borderBottom={true}
                                        borderTop={false}
                                        description={
                                            <Text full={true} style={{ fontSize: 12 }}>
                                                {step.input.length > 0
                                                    ? JSON.stringify(
                                                          step.input[0]?.json ?? step.input[0],
                                                          null,
                                                          2
                                                      )
                                                    : "This is an item, but it's empty."}
                                            </Text>
                                        }
                                    />
                                    <InfoRow
                                        label="Output"
                                        value={`${step.output.length} item${step.output.length === 1 ? '' : 's'}`}
                                        borderBottom={false}
                                        borderTop={false}
                                        description={
                                            <Text full={true} style={{ fontSize: 12 }}>
                                                {step.output.length > 0
                                                    ? JSON.stringify(
                                                          step.output[0]?.json ?? step.output[0],
                                                          null,
                                                          2
                                                      )
                                                    : "This is an item, but it's empty."}
                                            </Text>
                                        }
                                    />
                                </View>
                            ))}
                        </View>
                    }
                />
            </ScrollView>
        </>
    )
}
