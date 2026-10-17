import { createCredential } from '@/api/mutations/credential'
import { fetchCredentialSchema, invalidateCredentialLists } from '@/api/queries/credential'
import CredentialForm, {
    computeRequiredPropertiesFilled,
    isOAuthCredentialType,
    pruneCredentialData,
} from '@/components/CredentialForm'
import buildPlaceholder from '@/components/base/Placeholder'
import { useSearchParams } from '@/lib/hooks'
import { applyDefaults } from '@/lib/n8n/credentials'
import { usePersistedStore } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { useMutation, useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router, useNavigation } from 'expo-router'
import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Text, TextInput, TouchableOpacity } from 'react-native'
import { Keyboard, TouchableWithoutFeedback, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function AddCredentialScreen() {
    const { schema } = useSearchParams<{ schema: string; workflowId: string }>()
    const navigation = useNavigation()
    const currentConnection = usePersistedStore((state) => state.currentConnection)

    const schemaQuery = useQuery({
        queryKey: [currentConnection?.id, 'credential-schema'],
        queryFn: fetchCredentialSchema,
    })

    const [name, setName] = useState('')
    const [data, setData] = useState<Record<string, unknown>>({})

    useEffect(() => {
        if (!schema || !schemaQuery.data) return
        const defs = schemaQuery.data
        const def = defs.find((d) => d.name === schema)
        const displayName = def?.displayName || schema
        setName(`${displayName} account`)
        const withDefaults = applyDefaults(defs as any, schema, {})
        setData(withDefaults)
    }, [schema, schemaQuery.data])

    useLayoutEffect(() => {
        if (!schema || !schemaQuery.data) return
        const def = schemaQuery.data.find((d) => d.name === schema)
        const displayName = def?.displayName || schema
        navigation.setOptions({ title: `Add ${displayName}` })
    }, [navigation, schema, schemaQuery.data])

    const isOAuth = useMemo(() => {
        if (!schema || !schemaQuery.data) return false
        return isOAuthCredentialType(schemaQuery.data, schema)
    }, [schema, schemaQuery.data])

    const isValid = useMemo(() => {
        if (!schema || !schemaQuery.data) return false
        const propsValid = computeRequiredPropertiesFilled(schemaQuery.data, schema, data)
        // server requires credential names to be 3-128 characters
        const trimmedName = name.trim()
        return propsValid && trimmedName.length >= 3 && trimmedName.length <= 128 && !isOAuth
    }, [schema, schemaQuery.data, data, name, isOAuth])

    const createMutation = useMutation({
        mutationFn: async () => {
            const defs = schemaQuery.data!
            const pruned = pruneCredentialData(defs, schema!, data)
            return await createCredential({
                name: name.trim(),
                type: schema!,
                data: pruned,
                projectId: currentConnection?.currentProjectId ?? undefined,
            })
        },
        onSuccess: () => {
            invalidateCredentialLists(currentConnection?.id)
            router.back()
        },
        onError: (error: any) => {
            alert(error?.message || 'Failed to create credential')
        },
    })

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            isLoading: schemaQuery.isLoading,
            isError: schemaQuery.isError,
            hasData: !!schemaQuery.data,
            emptyLabel: 'Missing schema',
            errorLabel: schemaQuery.error ? String(schemaQuery.error?.message) : 'Failed to load',
        })
    }, [schemaQuery.isLoading, schemaQuery.isError, schemaQuery.data, schemaQuery.error])

    if (Placeholder) return Placeholder

    return (
        <SafeAreaView style={{ flex: 1 }}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View
                    style={{
                        padding: 24,
                        paddingTop: 16,
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        flex: 1,
                    }}
                >
                    <View style={{ flexDirection: 'column', gap: 16, flex: 1 }}>
                        {isOAuth ? (
                            <View
                                style={{
                                    backgroundColor: COLORS.warning + '20',
                                    borderLeftWidth: 3,
                                    borderLeftColor: COLORS.warning,
                                    paddingHorizontal: 12,
                                    paddingVertical: 12,
                                    borderRadius: 4,
                                }}
                            >
                                <Text style={{ color: COLORS.text, fontSize: 14 }}>
                                    ⚠️ OAuth flows are not supported in the mobile app
                                </Text>
                            </View>
                        ) : null}

                        <View style={{ gap: 8 }}>
                            <Text style={{ fontSize: 14, color: COLORS.text }}>Name</Text>
                            <TextInput
                                value={name}
                                onChangeText={setName}
                                placeholder="Credential name"
                                placeholderTextColor={COLORS.textMuted}
                                autoCorrect={false}
                                maxLength={128}
                                style={{
                                    borderRadius: 8,
                                    paddingHorizontal: 12,
                                    paddingVertical: 12,
                                    backgroundColor: COLORS.bgLevel2,
                                    color: COLORS.text,
                                }}
                            />
                            <Text style={{ fontSize: 12, color: COLORS.textMuted }}>
                                Between 3 and 128 characters.
                            </Text>
                        </View>

                        <CredentialForm
                            typeName={schema!}
                            definitions={schemaQuery.data!}
                            value={data}
                            onChange={setData}
                        />
                    </View>

                    <TouchableOpacity
                        style={{
                            padding: 16,
                            paddingHorizontal: 16,
                            borderRadius: 8,
                            backgroundColor: COLORS.success,
                        }}
                        disabled={createMutation.isPending || !isValid}
                        onPress={async () => {
                            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
                            createMutation.mutate()
                        }}
                    >
                        <Text
                            style={{
                                color: COLORS.text,
                                textAlign: 'center',
                                fontSize: 16,
                                fontWeight: '600',
                                textTransform: 'uppercase',
                            }}
                        >
                            {createMutation.isPending
                                ? 'Creating...'
                                : isValid
                                  ? 'Create'
                                  : 'Fill required fields'}
                        </Text>
                    </TouchableOpacity>
                </View>
            </TouchableWithoutFeedback>
        </SafeAreaView>
    )
}
