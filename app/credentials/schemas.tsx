import { fetchCredentialSchema } from '@/api/queries/credential'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useFlashlistProps, useSearchParams } from '@/lib/hooks'
import { COLORS } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import { router, useNavigation } from 'expo-router'
import { useLayoutEffect, useMemo, useState } from 'react'
import { Text, TouchableOpacity, View } from 'react-native'

const log = (...args: any[]) => {
    console.log('[CredentialSchemasScreen]', ...args)
}

export default function CredentialSchemasScreen() {
    const { workflowId } = useSearchParams<{ workflowId: string }>()

    const navigation = useNavigation()
    const [requestedCount, setRequestedCount] = useState(100)
    const [searchString, setSearchString] = useState('')

    const credentialSchemaQuery = useQuery({
        queryKey: ['credentials', 'schema'],
        queryFn: async () => {
            const credentialTypes = await fetchCredentialSchema()
            return credentialTypes
        },
    })

    const credentialSchemas = useMemo(() => {
        return credentialSchemaQuery.data || []
    }, [credentialSchemaQuery.data])

    const filteredCredentialSchemas = useMemo(() => {
        return (
            credentialSchemas
                .filter(
                    (credentialSchema) =>
                        credentialSchema.displayName &&
                        !credentialSchema.displayName.includes('OAuth')
                )
                .filter((credentialSchema) =>
                    credentialSchema.name.toLowerCase().includes(searchString.toLowerCase())
                ) || []
        )
    }, [credentialSchemas, searchString])

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            isLoading: credentialSchemaQuery.isLoading,
            hasData: credentialSchemas.length > 0,
            emptyLabel: 'No credential schemas found',
            isError: credentialSchemaQuery.isError,
            errorLabel:
                'Failed to fetch credential schemas' + credentialSchemaQuery.error?.message
                    ? `(${credentialSchemaQuery.error?.message})`
                    : '',
        })
    }, [
        credentialSchemas.length,
        credentialSchemaQuery.isLoading,
        credentialSchemaQuery.isError,
        credentialSchemaQuery.error?.message,
    ])
    const { overrideProps } = useFlashlistProps(Placeholder)

    useLayoutEffect(() => {
        navigation.setOptions({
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
            refreshControl={<RefreshControl onRefresh={credentialSchemaQuery.refetch} />}
            showsVerticalScrollIndicator={false}
            data={filteredCredentialSchemas}
            overrideProps={overrideProps}
            ListEmptyComponent={Placeholder}
            renderItem={({ item: credentialSchema, index: credentialSchemaIndex }) => (
                <TouchableOpacity
                    style={{
                        backgroundColor:
                            credentialSchemaIndex % 2 === 0 ? COLORS.bgLevel1 : undefined,
                        padding: 16,
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}
                    onPress={() => router.push(`/credentials/add?schema=${credentialSchema.name}`)}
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
                            {credentialSchema.displayName}
                        </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                        <Ionicons name="chevron-forward" color={COLORS.textMuted} size={24} />
                    </View>
                </TouchableOpacity>
            )}
            ListFooterComponent={
                requestedCount === filteredCredentialSchemas.length ? (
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
