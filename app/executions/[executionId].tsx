import { fetchExecution } from '@/api/queries/execution'
import InfoRow from '@/components/base/InfoRow'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import Text from '@/components/base/Text'
import { formatDate, formatDurationShort } from '@/lib/format'
import {
    type ExecutionError,
    type INodeExecutionData,
    buildExecutionSteps,
    getExecutionRunData,
    isExecutionInProgress,
} from '@/lib/n8n/execution'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { useQuery } from '@tanstack/react-query'
import { Stack, useLocalSearchParams, useNavigation } from 'expo-router'
import { parse } from 'flatted'
import ms from 'ms'
import { useLayoutEffect, useMemo } from 'react'
import { ScrollView, View } from 'react-native'

// rendering thousands of JSON blocks freezes the screen
const MAX_ITEMS_SHOWN = 100

export default function ExecutionIndexScreen() {
    const { executionId } = useLocalSearchParams<{ executionId: string }>()
    const navigation = useNavigation()

    const connectionId = useCurrentConnectionId()

    const executionQuery = useQuery({
        queryKey: [connectionId, 'executions', executionId],
        queryFn: async () => {
            const execution = await fetchExecution(executionId)
            return execution
        },
        enabled: !!executionId,
        // keep polling until the execution finishes
        refetchInterval: (query) =>
            isExecutionInProgress(query.state.data?.status) ? ms('3s') : false,
    })

    const execution = useMemo(() => {
        return executionQuery.data
    }, [executionQuery.data])

    const isInProgress = isExecutionInProgress(execution?.status)

    // execution data is encoded with `flatted`, like n8n's own UI reads it
    const { steps, executionError, hasParseError } = useMemo(() => {
        if (!execution?.data) return { steps: [], hasParseError: false }
        try {
            const payload = getExecutionRunData(parse(execution.data))
            if (!payload) return { steps: [], hasParseError: false }
            return {
                steps: buildExecutionSteps(payload.runData, payload.pinData),
                executionError: payload.error,
                hasParseError: false,
            }
        } catch {
            return { steps: [], hasParseError: true }
        }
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
                // queued executions haven't started yet
                title: new Date(execution.startedAt ?? execution.createdAt).toLocaleString(),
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
                    value={
                        execution.startedAt && execution.stoppedAt
                            ? formatDurationShort(
                                  new Date(execution.stoppedAt).getTime() -
                                      new Date(execution.startedAt).getTime()
                              )
                            : isInProgress
                              ? 'Running…'
                              : '—'
                    }
                />
                <InfoRow label="Created" value={formatDate(execution.createdAt)} isLight={true} />
                <InfoRow
                    label="Started"
                    value={execution.startedAt ? formatDate(execution.startedAt) : '—'}
                />
                <InfoRow
                    label="Stopped"
                    value={
                        execution.stoppedAt
                            ? formatDate(execution.stoppedAt)
                            : isInProgress
                              ? 'Running…'
                              : '—'
                    }
                    isLight={true}
                />

                {executionError ? (
                    <InfoRow
                        label="Error"
                        value={executionError.node?.name ?? ''}
                        description={<ErrorText error={executionError} />}
                    />
                ) : null}

                <InfoRow
                    label="Logs"
                    value={steps.length}
                    borderBottom={false}
                    description={
                        hasParseError ? (
                            <Text full={true} style={{ fontSize: 14, color: COLORS.dangerLighter }}>
                                Could not read this execution's data.
                            </Text>
                        ) : (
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
                                            borderColor: step.error ? COLORS.danger : COLORS.hr,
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
                                        {step.error ? (
                                            <InfoRow
                                                label="Error"
                                                value=""
                                                borderBottom={true}
                                                borderTop={false}
                                                description={<ErrorText error={step.error} />}
                                            />
                                        ) : null}
                                        <InfoRow
                                            label="Input"
                                            value={`${step.input.length} item${step.input.length === 1 ? '' : 's'}`}
                                            borderBottom={true}
                                            borderTop={false}
                                            description={<ItemsText items={step.input} />}
                                        />
                                        <InfoRow
                                            label="Output"
                                            value={`${step.output.length} item${step.output.length === 1 ? '' : 's'}`}
                                            borderBottom={false}
                                            borderTop={false}
                                            description={<ItemsText items={step.output} />}
                                        />
                                    </View>
                                ))}
                            </View>
                        )
                    }
                />
            </ScrollView>
        </>
    )
}

function ErrorText({ error }: { error: ExecutionError }) {
    return (
        <View style={{ gap: 6 }}>
            <Text full={true} style={{ fontSize: 14, color: COLORS.dangerLighter }}>
                {error.message || 'Unknown error'}
            </Text>
            {error.description ? (
                <Text full={true} style={{ fontSize: 12, color: COLORS.textMuted }}>
                    {error.description}
                </Text>
            ) : null}
        </View>
    )
}

function ItemsText({ items }: { items: INodeExecutionData[] }) {
    if (items.length === 0) {
        return (
            <Text full={true} style={{ fontSize: 12 }}>
                No items.
            </Text>
        )
    }

    return (
        <View style={{ gap: 12 }}>
            {items.slice(0, MAX_ITEMS_SHOWN).map((item, index) => (
                <Text
                    // items have no ids, and the list never reorders
                    key={index}
                    full={true}
                    style={{ fontSize: 12 }}
                >
                    {JSON.stringify(item?.json ?? item, null, 2)}
                </Text>
            ))}
            {items.length > MAX_ITEMS_SHOWN ? (
                <Text full={true} style={{ fontSize: 12, color: COLORS.textMuted }}>
                    Showing the first {MAX_ITEMS_SHOWN} of {items.length} items.
                </Text>
            ) : null}
        </View>
    )
}
