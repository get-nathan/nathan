import Text from '@/components/base/Text'
import { EXEUCTION_STATUS_COLORS } from '@/lib/constants'
import type { ExecutionSummary } from '@/lib/types'
import { COLORS } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { TouchableOpacity, View } from 'react-native'

export default function ExecutionRow({
    execution,
    isLight,
}: { execution: ExecutionSummary; isLight?: boolean }) {
    return (
        <TouchableOpacity
            style={{
                backgroundColor: isLight ? COLORS.bgLevel1 : undefined,
                padding: 16,
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTopWidth: 0.5,
                borderBottomWidth: 0.5,
                borderColor: COLORS.hr,
            }}
            onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
                router.push(`/executions/${execution.id}`)
            }}
        >
            <View style={{ flex: 1, gap: 4 }}>
                <Text
                    style={{
                        fontSize: 16,
                        color: COLORS.textMuted,
                        fontWeight: '600',
                        marginBottom: 4,
                    }}
                >
                    {new Date(execution.createdAt).toLocaleString()}
                </Text>
                <Text
                    style={{
                        fontSize: 14,
                        alignSelf: 'flex-start',
                        backgroundColor: EXEUCTION_STATUS_COLORS[execution.status]
                            .replace('rgb', 'rgba')
                            .replace(')', ',0.4)'),
                        color: COLORS.text,
                        borderWidth: 0.5,
                        borderColor: EXEUCTION_STATUS_COLORS[execution.status],
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 10,
                        textTransform: 'uppercase',
                    }}
                >
                    {execution.status}
                </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
                <Ionicons name="chevron-forward" color={COLORS.textMuted} size={24} />
            </View>
        </TouchableOpacity>
    )
}
