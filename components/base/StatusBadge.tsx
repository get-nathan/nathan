import Text from '@/components/base/Text'
import { EXEUCTION_STATUS_COLORS } from '@/lib/constants'
import { isExecutionInProgress } from '@/lib/n8n/execution'
import type { ExecutionSummary } from '@/lib/types'
import { COLORS, withAlpha } from '@/theme/colors'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
    Easing,
    cancelAnimation,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated'

type ExecutionStatus = ExecutionSummary['status']

// the labels n8n's own UI uses
const STATUS_LABELS: Record<ExecutionStatus, string> = {
    canceled: 'Canceled',
    crashed: 'Crashed',
    error: 'Error',
    new: 'Queued',
    running: 'Running',
    success: 'Success',
    unknown: 'Unknown',
    waiting: 'Waiting',
}

/** Execution status pill: tinted fill, colored dot and label. The dot pulses while in progress. */
export default function StatusBadge({
    status,
    sm = false,
}: { status: ExecutionStatus; sm?: boolean }) {
    const color = EXEUCTION_STATUS_COLORS[status] ?? COLORS.textMuted

    return (
        <View
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                alignSelf: 'flex-start',
                gap: 6,
                paddingHorizontal: sm ? 8 : 10,
                paddingVertical: sm ? 3 : 5,
                borderRadius: 999,
                backgroundColor: withAlpha(color, 0.14),
                borderWidth: 1,
                borderColor: withAlpha(color, 0.35),
            }}
        >
            <StatusDot color={color} pulse={isExecutionInProgress(status)} />
            <Text style={{ fontSize: sm ? 11 : 12, fontWeight: '600', color }}>
                {STATUS_LABELS[status] ?? status}
            </Text>
        </View>
    )
}

export function StatusDot({
    color,
    pulse = false,
    size = 6,
}: { color: string; pulse?: boolean; size?: number }) {
    const reduceMotion = useReducedMotion()
    const opacity = useSharedValue(1)

    useEffect(() => {
        if (!pulse || reduceMotion) {
            opacity.value = 1
            return
        }
        opacity.value = withRepeat(
            withTiming(0.3, { duration: 800, easing: Easing.inOut(Easing.ease) }),
            -1,
            true
        )
        return () => cancelAnimation(opacity)
    }, [pulse, reduceMotion, opacity])

    const animatedStyle = useAnimatedStyle(() => ({ opacity: opacity.value }))

    return (
        <Animated.View
            style={[
                { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
                animatedStyle,
            ]}
        />
    )
}
