import { fetchExecutions } from '@/api/queries/execution'
import StatusBadge, { StatusDot } from '@/components/base/StatusBadge'
import { formatDate } from '@/lib/format'
import { usePressScale } from '@/lib/hooks'
import type { WorkflowSummary } from '@/lib/types'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS, withAlpha } from '@/theme/colors'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
// import SquircleView from 'react-native-fast-squircle';
import { useMemo } from 'react'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import Animated from 'react-native-reanimated'

export default function WorkflowCard({
    workflow,
    onPress,
}: { workflow: WorkflowSummary; onPress?: () => void }) {
    const { width: windowWidth } = useWindowDimensions()
    const connectionId = useCurrentConnectionId()
    const { animatedStyle, onPressIn, onPressOut } = usePressScale()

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
        <Animated.View
            key={workflow.id}
            style={[
                {
                    width: width,
                    height: 180,
                    backgroundColor: COLORS.bgLevel2,
                    elevation: 3,
                    overflow: 'hidden',
                    borderWidth: 1,
                    // active workflows get a green edge, so they stand out at a glance
                    borderColor: workflow.active ? withAlpha(COLORS.success, 0.35) : COLORS.hr,
                    borderRadius: 14,
                },
                animatedStyle,
            ]}
        >
            <Pressable
                style={{
                    flex: 1,
                    padding: 14,
                    paddingBottom: 12,
                    gap: 8,
                }}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                onPress={() => {
                    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
                    onPress?.()
                    router.push(`/workflows/${workflow.id}/home`)
                }}
            >
                <ActiveBadge active={workflow.active} />

                <Text
                    numberOfLines={2}
                    style={{
                        color: COLORS.text,
                        fontSize: 16,
                        lineHeight: 20,
                        fontWeight: '600',
                    }}
                    ellipsizeMode="tail"
                >
                    {workflow.name}
                </Text>

                <Text
                    style={{
                        marginTop: 'auto',
                        color: COLORS.textMuted,
                        fontSize: 12,
                        lineHeight: 14,
                    }}
                    numberOfLines={2}
                >
                    Updated {formatDate(workflow.updatedAt)}
                </Text>
            </Pressable>

            <View style={{ height: 1, backgroundColor: COLORS.hr }} />

            <Pressable
                disabled={!lastWorkflowExecution}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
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
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 10,
                }}
            >
                {lastWorkflowExecution ? (
                    <>
                        <StatusBadge status={lastWorkflowExecution.status} sm={true} />
                        <Text
                            style={{ flexShrink: 1, color: COLORS.textMuted, fontSize: 11 }}
                            numberOfLines={1}
                        >
                            {formatDate(lastWorkflowExecution.createdAt)}
                        </Text>
                    </>
                ) : (
                    <Text style={{ color: COLORS.textMuted, fontSize: 12 }}>No runs yet</Text>
                )}
            </Pressable>
        </Animated.View>
    )
}

function ActiveBadge({ active }: { active: boolean }) {
    const color = active ? COLORS.success : COLORS.textMuted

    return (
        <View
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                alignSelf: 'flex-start',
                gap: 5,
                paddingHorizontal: 7,
                paddingVertical: 2,
                borderRadius: 999,
                backgroundColor: withAlpha(color, active ? 0.14 : 0.1),
            }}
        >
            <StatusDot color={color} size={5} />
            <Text style={{ color, fontSize: 11, fontWeight: '600' }}>
                {active ? 'Active' : 'Inactive'}
            </Text>
        </View>
    )
}
