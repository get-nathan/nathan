import { fetchInsightsSummary } from '@/api/queries/general'
import { formatDurationShort, formatNumber } from '@/lib/format'
import type { DateRangeKey } from '@/lib/types'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { View } from 'react-native'
import Text from './base/Text'

export default function InsightsCard({ dateRange = 'week' as DateRangeKey }) {
    const connectionId = useCurrentConnectionId()
    const query = useQuery({
        queryKey: [connectionId, 'insights', 'summary', dateRange],
        queryFn: async () => await fetchInsightsSummary(dateRange),
    })

    const total = useMemo(() => query.data?.total?.value ?? null, [query.data])
    const failed = useMemo(() => query.data?.failed?.value ?? null, [query.data])
    const avgMs = useMemo(() => query.data?.averageRunTime?.value ?? null, [query.data])

    return (
        <View
            style={{
                width: '100%',
                height: 120,
                backgroundColor: COLORS.bgLevel1,
                borderRadius: 10,
                padding: 12,
                flexDirection: 'column',
                gap: 10,
                borderWidth: 1,
                borderColor: COLORS.hr,
            }}
        >
            <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
                <Text style={{ fontSize: 14, color: COLORS.text }}>Overview</Text>
            </View>

            <View
                style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                }}
            >
                <View
                    style={{
                        flex: 1,
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 10,
                    }}
                >
                    <Text style={{ fontSize: 20, fontWeight: '900', color: COLORS.text }}>
                        {typeof total === 'number' ? String(formatNumber(total)) : '—'}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.info }}>
                        Total Exec.
                    </Text>
                </View>

                <View
                    style={{
                        flex: 1,
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 10,
                    }}
                >
                    <Text style={{ fontSize: 20, fontWeight: '900', color: COLORS.text }}>
                        {typeof failed === 'number' ? String(formatNumber(failed)) : '—'}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.danger }}>
                        Failed Exec.
                    </Text>
                </View>

                <View
                    style={{
                        flex: 1,
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 10,
                    }}
                >
                    <Text style={{ fontSize: 20, fontWeight: '900', color: COLORS.text }}>
                        {typeof avgMs === 'number' ? formatDurationShort(avgMs) : '—'}
                    </Text>
                    <Text style={{ fontSize: 14, fontWeight: 'bold', color: COLORS.success }}>
                        Run Time
                    </Text>
                </View>
            </View>
        </View>
    )
}
