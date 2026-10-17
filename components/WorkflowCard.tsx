import { fetchExecutions } from '@/api/queries/execution'
import { EXEUCTION_STATUS_COLORS } from '@/lib/constants'
import { formatDate } from '@/lib/format'
import type { WorkflowSummary } from '@/lib/types'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { Entypo } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
// import SquircleView from 'react-native-fast-squircle';
import { useMemo } from 'react'
import { Text, TouchableOpacity, View, useWindowDimensions } from 'react-native'

export default function WorkflowCard({
    workflow,
    onPress,
}: { workflow: WorkflowSummary; onPress?: () => void }) {
    const { width: windowWidth } = useWindowDimensions()
    const connectionId = useCurrentConnectionId()

    const lastWorkflowExecutionsQuery = useQuery({
        queryKey: [connectionId, 'workflows', workflow.id, 'executions', 'last'],
        queryFn: async () => {
            const executions = await fetchExecutions({
                filter: {
                    workflowId: workflow.id,
                },
            })
            return executions
        },
        enabled: !!workflow.id,
    })

    const lastWorkflowExecution = useMemo(() => {
        return lastWorkflowExecutionsQuery.data?.results[0] || null
    }, [lastWorkflowExecutionsQuery.data])

    const width = useMemo(() => {
        if (windowWidth < 744) {
            return '47.5%'
        }

        if (windowWidth < 1024) {
            return '31.6%'
        }

        if (windowWidth < 1280) {
            return '23.6%'
        }

        return '18.9%'
    }, [windowWidth])

    return (
        <View
            key={workflow.id}
            // borderRadius={12}
            style={{
                width: width,
                height: 180,
                backgroundColor: COLORS.bgLevel2,
                elevation: 3,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: COLORS.hr,
                borderRadius: 12,
            }}
        >
            <TouchableOpacity
                style={{
                    flex: 1,
                    padding: 14,
                    paddingTop: 14,
                    paddingBottom: 12,
                    // gap: 0,
                    // backgroundColor: 'red',
                }}
                onPress={() => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
                    onPress?.()
                    router.push(`/workflows/${workflow.id}/home/`)
                }}
            >
                <View style={{ flexDirection: 'row' }}>
                    <Text
                        numberOfLines={2}
                        style={{
                            flex: 1,
                            color: COLORS.text,
                            fontSize: 16,
                            overflow: 'hidden',
                            height: 47,
                            lineHeight: 20,
                            fontWeight: '500',
                            // backgroundColor: '#ff000005',
                        }}
                        ellipsizeMode="tail"
                    >
                        {workflow.name}
                    </Text>
                </View>

                <View
                    style={{
                        gap: 12,
                        flex: 1,
                        justifyContent: 'space-between',
                        // backgroundColor: '#ff00ff05',
                    }}
                >
                    <TouchableOpacity
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 2,
                            paddingRight: 8,
                        }}
                    >
                        <Entypo
                            name={workflow.active ? 'check' : 'circle-with-cross'}
                            size={14.5}
                            color={workflow.active ? COLORS.successLighter : COLORS.dangerLighter}
                        />
                        <Text
                            style={{
                                color: COLORS.textMuted2,
                                fontSize: 12,
                                fontWeight: 'bold',
                                textTransform: 'uppercase',
                            }}
                        >
                            {workflow.active ? 'Activated' : 'Deactivated'}
                        </Text>
                    </TouchableOpacity>

                    <View
                        style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            // backgroundColor: 'blue',
                            paddingRight: 14,
                        }}
                    >
                        <Text
                            style={{
                                color: COLORS.textMuted,
                                fontSize: 12,
                                lineHeight: 14,
                            }}
                            numberOfLines={2}
                        >
                            Updated {formatDate(workflow.updatedAt)}
                        </Text>
                    </View>
                </View>
            </TouchableOpacity>

            <View style={{ height: 1, backgroundColor: COLORS.hr }} />

            <TouchableOpacity
                onPress={() => {
                    if (!lastWorkflowExecution) {
                        return
                    }

                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)
                    router.push(`/executions/${lastWorkflowExecution?.id}`)
                    onPress?.()
                }}
                style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 10,
                    paddingTop: 6,
                    paddingBottom: 10,
                    gap: 2,
                }}
            >
                <View style={{ maxWidth: '80%', flexDirection: 'column', gap: 2 }}>
                    <Text style={{ color: COLORS.text, fontSize: 12 }} numberOfLines={1}>
                        {lastWorkflowExecution
                            ? formatDate(lastWorkflowExecution?.createdAt)
                            : 'No recent executions'}
                    </Text>

                    <Text
                        style={{
                            color: COLORS.textMuted,
                            fontSize: 12,
                            fontWeight: 'semibold',
                        }}
                    >
                        {lastWorkflowExecution ? 'Tap to view' : 'Run your workflow'}
                    </Text>
                </View>

                {lastWorkflowExecution && (
                    <View
                        style={{
                            width: 12,
                            height: 12,
                            borderRadius: 6,
                            backgroundColor:
                                EXEUCTION_STATUS_COLORS[lastWorkflowExecution.status] ??
                                COLORS.textMuted,
                        }}
                    />
                )}
            </TouchableOpacity>
        </View>
    )
}
