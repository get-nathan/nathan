import { fetchInsightsSummary } from '@/api/queries/general'
import Text from '@/components/base/Text'
import { formatDurationShort, formatNumber } from '@/lib/format'
import type { DateRangeKey, InsightsMetric } from '@/lib/types'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS, withAlpha } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import { View } from 'react-native'

const DATE_RANGE_LABELS: Record<DateRangeKey, string> = {
    day: 'Last 24 hours',
    week: 'Last 7 days',
    '2weeks': 'Last 14 days',
    month: 'Last 30 days',
    quarter: 'Last 90 days',
    '6months': 'Last 6 months',
    year: 'Last year',
}

export default function InsightsCard({ dateRange = 'week' as DateRangeKey }) {
    const connectionId = useCurrentConnectionId()
    const query = useQuery({
        queryKey: [connectionId, 'insights', 'summary', dateRange],
        queryFn: async () => await fetchInsightsSummary(dateRange),
    })

    const summary = query.data

    return (
        <View style={{ gap: 10 }}>
            <View
                style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                }}
            >
                <Text style={{ fontSize: 15, fontWeight: '600', color: COLORS.text }}>
                    Overview
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.textMuted }}>
                    {DATE_RANGE_LABELS[dateRange]}
                </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
                <MetricTile
                    label="Executions"
                    icon="flash-outline"
                    accent={COLORS.info}
                    value={summary?.total ? String(formatNumber(summary.total.value)) : null}
                    change={percentChange(summary?.total, 'higherIsBetter')}
                />
                <MetricTile
                    label="Failed"
                    icon="alert-circle-outline"
                    accent={COLORS.danger}
                    value={summary?.failed ? String(formatNumber(summary.failed.value)) : null}
                    change={percentChange(summary?.failed, 'lowerIsBetter')}
                />
                <MetricTile
                    label="Avg. run time"
                    icon="timer-outline"
                    accent={COLORS.success}
                    value={
                        summary?.averageRunTime
                            ? formatDurationShort(summary.averageRunTime.value)
                            : null
                    }
                    change={durationChange(summary?.averageRunTime)}
                />
            </View>
        </View>
    )
}

type Change = { text: string; isUp: boolean; color: string }

// n8n reports `deviation` as the absolute change from the previous period; like its UI, counts
// are shown as a percentage of the previous value
function percentChange(
    metric: InsightsMetric | undefined,
    direction: 'higherIsBetter' | 'lowerIsBetter'
): Change | null {
    if (!metric?.deviation) return null
    const previous = metric.value - metric.deviation
    if (previous <= 0) return null

    const isUp = metric.deviation > 0
    const isGood = direction === 'higherIsBetter' ? isUp : !isUp
    return {
        text: `${Math.round(Math.abs(metric.deviation / previous) * 100)}%`,
        isUp,
        color: isGood ? COLORS.success : COLORS.danger,
    }
}

// run time changes are neither good nor bad, so they stay neutral
function durationChange(metric: InsightsMetric | undefined): Change | null {
    if (!metric?.deviation) return null
    return {
        text: formatDurationShort(Math.abs(metric.deviation)),
        isUp: metric.deviation > 0,
        color: COLORS.textMuted,
    }
}

function MetricTile({
    label,
    icon,
    accent,
    value,
    change,
}: {
    label: string
    icon: keyof typeof Ionicons.glyphMap
    accent: string
    value: string | null
    change: Change | null
}) {
    return (
        <View
            style={{
                flex: 1,
                gap: 8,
                padding: 12,
                borderRadius: 14,
                backgroundColor: withAlpha(accent, 0.08),
                borderWidth: 1,
                borderColor: withAlpha(accent, 0.22),
            }}
        >
            <View
                style={{
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: withAlpha(accent, 0.18),
                }}
            >
                <Ionicons name={icon} size={16} color={accent} />
            </View>

            <View style={{ gap: 2 }}>
                <Text
                    style={{
                        fontSize: 22,
                        fontWeight: '800',
                        color: COLORS.text,
                        fontVariant: ['tabular-nums'],
                    }}
                >
                    {value ?? '—'}
                </Text>
                <Text style={{ fontSize: 12, color: COLORS.textMuted }}>{label}</Text>
            </View>

            {change ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    <Ionicons
                        name={change.isUp ? 'arrow-up' : 'arrow-down'}
                        size={11}
                        color={change.color}
                    />
                    <Text
                        style={{
                            fontSize: 11,
                            fontWeight: '600',
                            color: change.color,
                            fontVariant: ['tabular-nums'],
                        }}
                    >
                        {change.text}
                    </Text>
                </View>
            ) : null}
        </View>
    )
}
