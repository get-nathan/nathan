import type { Credential } from '@/lib/types'
import { COLORS } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useCallback } from 'react'
import { TouchableOpacity, View } from 'react-native'
import Text from './base/Text'

export default function CredentialRow({
    credential,
    isLight,
}: { credential: Credential; isLight?: boolean }) {
    const showEditSheet = useCallback(async (credentialId: string) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        router.push(`/credentials/${credentialId}`)
    }, [])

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
            onPress={() => showEditSheet(credential.id)}
        >
            <View style={{ flex: 1 }}>
                <Text
                    style={{
                        fontSize: 16,
                        color: COLORS.text,
                        fontWeight: '600',
                        marginBottom: 4,
                    }}
                >
                    {credential.name}
                </Text>
                <Text style={{ fontSize: 14, color: COLORS.textMuted, marginBottom: 2 }}>
                    {credential.type}
                </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
                <Ionicons name="chevron-forward" color={COLORS.textMuted} size={24} />
            </View>
        </TouchableOpacity>
    )
}
