import StatusBadge from '@/components/base/StatusBadge'
import Text from '@/components/base/Text'
import { EXEUCTION_STATUS_COLORS } from '@/lib/constants'
import { formatDate, formatDurationShort } from '@/lib/format'
import { isExecutionInProgress } from '@/lib/n8n/execution'
import type { ExecutionSummary } from '@/lib/types'
import { COLORS, withAlpha } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { TouchableOpacity, View } from 'react-native'

const STATUS_ICONS: Record<ExecutionSummary['status'], keyof typeof Ionicons.glyphMap> = {
    canceled: 'stop',
    crashed: 'warning-outline',
    error: 'close',
    new: 'time-outline',
    running: 'play',
    success: 'checkmark',
    unknown: 'help',
    waiting: 'pause',
}

export function formatExecutionDuration(execution: ExecutionSummary) {
    if (execution.startedAt && execution.stoppedAt) {
        return formatDurationShort(
            new Date(execution.stoppedAt).getTime() - new Date(execution.startedAt).getTime()
        )
    }
    return isExecutionInProgress(execution.status) ? 'Running…' : null
}

export default function ExecutionRow({
    execution,
    isLight,
    showWorkflow = true,
}: {
    execution: ExecutionSummary
    isLight?: boolean
    // off on a workflow's own executions list, where the name would repeat on every row
    showWorkflow?: boolean
}) {
    const color = EXEUCTION_STATUS_COLORS[execution.status] ?? COLORS.textMuted
    // the badge already says when it's still running
    const duration = isExecutionInProgress(execution.status)
        ? null
        : formatExecutionDuration(execution)
    const title =
        showWorkflow && execution.workflowName
            ? execution.workflowName
            : formatDate(execution.createdAt)
    const details = [
        showWorkflow && execution.workflowName
            ? formatDate(execution.createdAt)
            : `#${execution.id}`,
        duration,
    ]
        .filter(Boolean)
        .join(' · ')

    return (
        <TouchableOpacity
            style={{
                backgroundColor: isLight ? COLORS.bgLevel1 : undefined,
                paddingHorizontal: 16,
                paddingVertical: 12,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                borderTopWidth: 0.5,
                borderBottomWidth: 0.5,
                borderColor: COLORS.hr,
            }}
            onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
                router.push(`/executions/${execution.id}`)
            }}
        >
            <View
                style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: withAlpha(color, 0.16),
                }}
            >
                <Ionicons name={STATUS_ICONS[execution.status] ?? 'help'} size={17} color={color} />
            </View>

            <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 16, color: COLORS.text, fontWeight: '600' }}>{title}</Text>
                <Text
                    style={{
                        fontSize: 13,
                        color: COLORS.textMuted,
                        fontVariant: ['tabular-nums'],
                    }}
                >
                    {details}
                </Text>
            </View>

            <StatusBadge status={execution.status} sm={true} />
            <Ionicons name="chevron-forward" color={COLORS.textMuted} size={20} />
        </TouchableOpacity>
    )
}
