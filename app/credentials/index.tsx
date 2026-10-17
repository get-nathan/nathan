import { fetchCredentials } from '@/api/queries/credential'
import { HeaderTouchableOpacity } from '@/components/base/HeaderTouchableOpacity'
import buildPlaceholder, { buildErrorLabel } from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useFlashlistProps } from '@/lib/hooks'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import { isLiquidGlassAvailable } from 'expo-glass-effect'
import * as Haptics from 'expo-haptics'
import { router, useNavigation } from 'expo-router'
import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'

export default function CredentialsScreen() {
    const navigation = useNavigation()
    const [requestedCount, setRequestedCount] = useState(100)
    const [searchString, setSearchString] = useState('')
    const connectionId = useCurrentConnectionId()

    const credentialsQuery = useQuery({
        queryKey: [connectionId, 'credentials'],
        queryFn: async () => {
            const credentials = await fetchCredentials()
            return credentials
        },
    })

    const credentials = useMemo(() => {
        return credentialsQuery.data || []
    }, [credentialsQuery.data])

    const showEditSheet = useCallback(async (credentialId: string) => {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning)
        router.push(`/credentials/${credentialId}`)
    }, [])

    const filteredCredentials = useMemo(
        () =>
            credentials.filter((credential) =>
                credential.name.toLowerCase().includes(searchString.toLowerCase())
            ) || [],
        [credentials, searchString]
    )

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            isLoading: credentialsQuery.isLoading,
            hasData: filteredCredentials.length > 0,
            emptyLabel: 'No credentials found',
            isError: credentialsQuery.isError,
            errorLabel: buildErrorLabel(
                'Failed to fetch credentials',
                credentialsQuery.error?.message
            ),
        })
    }, [
        filteredCredentials.length,
        credentialsQuery.isLoading,
        credentialsQuery.isError,
        credentialsQuery.error?.message,
    ])
    const { overrideProps } = useFlashlistProps(Placeholder)

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <HeaderTouchableOpacity
                    style={
                        isLiquidGlassAvailable()
                            ? undefined
                            : {
                                  height: 32,
                                  width: 32,
                              }
                    }
                    onPress={() => {
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
                            (error) => {
                                console.error(error)
                            }
                        )
                        router.push('/credentials/schemas')
                    }}
                >
                    <Ionicons
                        name={isLiquidGlassAvailable() ? 'add-sharp' : 'add-circle'}
                        size={32}
                        color={COLORS.text}
                    />
                </HeaderTouchableOpacity>
            ),
            headerSearchBarOptions: {
                placeholder: 'Search',
                hideWhenScrolling: true,
                barTintColor: COLORS.bgLevel2,
                textColor: COLORS.text,
                onChangeText: (event: any) => setSearchString(event.nativeEvent.text),
                autoCapitalize: 'none',
                tintColor: COLORS.bgLevel2,
                hintTextColor: COLORS.textMuted,
                headerIconColor: COLORS.bgLevel2,
            },
        })
    }, [navigation])

    return (
        <FlashList
            contentInsetAdjustmentBehavior="automatic"
            refreshControl={<RefreshControl onRefresh={credentialsQuery.refetch} />}
            showsVerticalScrollIndicator={false}
            data={filteredCredentials}
            overrideProps={overrideProps}
            ListEmptyComponent={Placeholder}
            renderItem={({ item: cred, index: credIndex }) => (
                <TouchableOpacity
                    style={{
                        backgroundColor: credIndex % 2 === 0 ? COLORS.bgLevel1 : undefined,
                        padding: 16,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                    onPress={() => showEditSheet(cred.id)}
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
                            {cred.name}
                        </Text>
                        <Text style={{ fontSize: 14, color: COLORS.textMuted, marginBottom: 2 }}>
                            {cred.type}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Ionicons name="chevron-forward" color={COLORS.textMuted} size={24} />
                    </View>
                </TouchableOpacity>
            )}
            ListFooterComponent={
                requestedCount === filteredCredentials.length ? (
                    <TouchableOpacity
                        style={{ padding: 16 }}
                        onPress={() => setRequestedCount(requestedCount + 100)}
                    >
                        <Text style={{ color: COLORS.textMuted, fontSize: 14 }}>Load More</Text>
                    </TouchableOpacity>
                ) : undefined
            }
        />
    )
}
