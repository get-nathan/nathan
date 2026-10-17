import { fetchCredentialSchema } from '@/api/queries/credential'
import Text from '@/components/base/Text'
import { formatDate } from '@/lib/format'
import type { Credential } from '@/lib/types'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS, withAlpha } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import { useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useCallback } from 'react'
import { TouchableOpacity, View } from 'react-native'

// `microsoftSql` -> `Microsoft Sql`, for when the type list isn't cached
function humanizeType(type: string) {
    const words = type.replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    return words.charAt(0).toUpperCase() + words.slice(1)
}

export default function CredentialRow({
    credential,
    isLight,
}: { credential: Credential; isLight?: boolean }) {
    const connectionId = useCurrentConnectionId()

    // the type list is several MB, so only read it when another screen already loaded it
    const typeNameQuery = useQuery({
        queryKey: [connectionId, 'credential-schema'],
        queryFn: fetchCredentialSchema,
        enabled: false,
        select: (definitions) => definitions.find((d) => d.name === credential.type)?.displayName,
    })

    const showEditSheet = useCallback(async (credentialId: string) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        router.push(`/credentials/${credentialId}`)
    }, [])

    const details = [
        typeNameQuery.data ?? humanizeType(credential.type),
        credential.updatedAt ? `updated ${formatDate(credential.updatedAt)}` : null,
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
            onPress={() => showEditSheet(credential.id)}
        >
            <View
                style={{
                    width: 34,
                    height: 34,
                    borderRadius: 17,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: withAlpha(COLORS.warning, 0.16),
                }}
            >
                <Ionicons name="key-outline" size={17} color={COLORS.warning} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
                <Text style={{ fontSize: 16, color: COLORS.text, fontWeight: '600' }}>
                    {credential.name}
                </Text>
                <Text style={{ fontSize: 13, color: COLORS.textMuted }}>{details}</Text>
            </View>
            <Ionicons name="chevron-forward" color={COLORS.textMuted} size={20} />
        </TouchableOpacity>
    )
}
