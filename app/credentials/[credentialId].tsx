import {
    deleteCredential,
    fetchCredential,
    fetchCredentialSchema,
    invalidateCredentialLists,
    updateCredential,
} from '@/api/queries/credential'
import CredentialForm, {
    computeRequiredPropertiesFilled,
    isOAuthCredentialType,
    pruneCredentialData,
} from '@/components/CredentialForm'
import buildPlaceholder from '@/components/base/Placeholder'
import { useSearchParams } from '@/lib/hooks'
import { applyDefaults } from '@/lib/n8n/credentials'
import { queryClient } from '@/lib/query'
import { useCurrentConnectionId } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { useMutation, useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router, useNavigation } from 'expo-router'
import isEqual from 'lodash/isEqual'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import {
    Alert,
    Keyboard,
    Text,
    TextInput,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

// credential data can also come back as an (encrypted) string
function asCredentialData(data: unknown) {
    return data && typeof data === 'object' ? (data as Record<string, unknown>) : {}
}

export default function EditCredentialScreen() {
    const { credentialId } = useSearchParams<{
        credentialId: string
    }>()
    const navigation = useNavigation()
    const connectionId = useCurrentConnectionId()

    const [editableCredential, setEditableCredential] = useState<any>(null)
    const [isDeleted, setIsDeleted] = useState(false)

    const credentialQuery = useQuery({
        queryKey: [connectionId, 'credentials', credentialId],
        queryFn: async () => {
            const credential = await fetchCredential(credentialId)
            return credential
        },
        // a deleted credential would 404 while the screen is dismissed
        enabled: !!credentialId && !isDeleted,
    })

    const schemaQuery = useQuery({
        queryKey: [connectionId, 'credential-schema'],
        queryFn: fetchCredentialSchema,
    })

    const editCredentialMutation = useMutation({
        mutationFn: async (updatedCredential: any) => {
            // n8n validates the PATCH body as a full credential entity, so
            // `name` and `type` must always be sent alongside `data`
            await updateCredential(updatedCredential.credentialId, {
                id: updatedCredential.credentialId,
                name: updatedCredential.name,
                type: updatedCredential.type,
                data: updatedCredential.data,
            })
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [connectionId, 'credentials', credentialId] })
            invalidateCredentialLists(connectionId)
            router.back()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const deleteCredentialMutation = useMutation({
        mutationFn: async () => {
            await deleteCredential(credentialId as string)
        },
        onSuccess: () => {
            setIsDeleted(true)
            queryClient.removeQueries({ queryKey: [connectionId, 'credentials', credentialId] })
            invalidateCredentialLists(connectionId)
            router.back()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const credentialName = credentialQuery.data?.name
    const showDeletePrompt = useCallback(() => {
        Alert.alert('Delete Credential', `Are you sure you want to delete "${credentialName}"?`, [
            {
                text: 'Cancel',
                style: 'cancel',
            },
            {
                text: 'Delete',
                style: 'destructive',
                onPress: () => {
                    deleteCredentialMutation.mutate()
                },
            },
        ])
    }, [deleteCredentialMutation, credentialName])

    const Placeholder = useMemo(() => {
        return buildPlaceholder({
            isLoading: credentialQuery.isLoading,
            isError: credentialQuery.isError,
            hasData: !!editableCredential,
            emptyLabel: 'Missing credential',
            errorLabel: credentialQuery.isError
                ? 'Error: ' + credentialQuery.error.message
                : 'Could not fetch credential, please try again later.',
        })
    }, [
        credentialQuery.isLoading,
        editableCredential,
        credentialQuery.isError,
        credentialQuery.error?.message,
    ])

    useEffect(() => {
        if (credentialQuery.data && schemaQuery.data) {
            const defs = schemaQuery.data
            const type = credentialQuery.data.type
            const baseData = asCredentialData(credentialQuery.data.data)
            const withDefaults = applyDefaults(defs as any, type, baseData)
            setEditableCredential({ ...credentialQuery.data, data: withDefaults })
        }
    }, [credentialQuery.data, schemaQuery.data])

    useLayoutEffect(() => {
        if (!credentialQuery.data) return
        navigation.setOptions({
            title: `Edit ${credentialQuery.data.name}`,
        })
    }, [credentialQuery.data, navigation])

    // server requires credential names to be 3-128 characters
    const isNameValid = useMemo(() => {
        const trimmed = (editableCredential?.name || '').trim()
        return trimmed.length >= 3 && trimmed.length <= 128
    }, [editableCredential?.name])

    const isValid = useMemo(() => {
        if (!isNameValid) return false
        if (!schemaQuery.data) return true
        const values = asCredentialData(editableCredential?.data)
        const typeName = editableCredential?.type || ''
        return computeRequiredPropertiesFilled(schemaQuery.data, typeName, values)
    }, [schemaQuery.data, editableCredential, isNameValid])

    const isOAuth = useMemo(() => {
        if (!schemaQuery.data || !editableCredential?.type) return false
        return isOAuthCredentialType(schemaQuery.data, editableCredential.type)
    }, [schemaQuery.data, editableCredential?.type])

    // pleasing compiler
    if (Placeholder || !editableCredential) {
        return Placeholder
    }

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
                    <View style={{ flexDirection: 'column', gap: 20, flex: 1 }}>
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
                                value={editableCredential.name}
                                onChangeText={(name) =>
                                    setEditableCredential((c: any) => ({ ...c, name }))
                                }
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

                        {schemaQuery.data ? (
                            <CredentialForm
                                typeName={editableCredential.type}
                                definitions={schemaQuery.data}
                                value={asCredentialData(editableCredential.data)}
                                onChange={(next) =>
                                    setEditableCredential((c: any) => ({ ...c, data: next }))
                                }
                            />
                        ) : null}
                    </View>

                    <View style={{ flexDirection: 'column', gap: 10 }}>
                        <TouchableOpacity
                            style={{
                                padding: 16,
                                paddingHorizontal: 16,
                                borderRadius: 8,
                                backgroundColor: COLORS.success,
                            }}
                            disabled={editCredentialMutation.isPending || !isValid}
                            onPress={async () => {
                                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)

                                const name = editableCredential.name.trim()
                                const nextData = asCredentialData(editableCredential.data)

                                if (!schemaQuery.data) {
                                    editCredentialMutation.mutate({
                                        credentialId,
                                        name,
                                        type: editableCredential.type,
                                        data: nextData,
                                    })
                                    return
                                }

                                // Prune credential data like the web editor does, keeping the
                                // redacted secrets so n8n restores them instead of deleting them
                                const prune = (data: Record<string, unknown>) =>
                                    pruneCredentialData(
                                        schemaQuery.data,
                                        editableCredential.type,
                                        data,
                                        { keepRedacted: true }
                                    )
                                const prunedData = prune(nextData)

                                // compare against the server data the form started from
                                // (defaults filled in), both pruned the same way
                                const prevPrunedData = prune(
                                    applyDefaults(
                                        schemaQuery.data as any,
                                        editableCredential.type,
                                        asCredentialData(credentialQuery.data?.data)
                                    )
                                )
                                if (
                                    name === credentialQuery.data?.name &&
                                    isEqual(prevPrunedData, prunedData)
                                ) {
                                    router.back()
                                    return
                                }

                                editCredentialMutation.mutate({
                                    credentialId,
                                    name,
                                    type: editableCredential.type,
                                    data: prunedData,
                                })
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
                                {editCredentialMutation.isPending
                                    ? 'Saving...'
                                    : isValid
                                      ? 'Save'
                                      : isNameValid
                                        ? 'Fill required fields'
                                        : 'Enter a name'}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            disabled={deleteCredentialMutation.isPending}
                            onPress={() => showDeletePrompt()}
                        >
                            <Text
                                style={{
                                    color: COLORS.danger,
                                    textAlign: 'center',
                                    fontSize: 14,
                                    fontWeight: '600',
                                }}
                            >
                                {deleteCredentialMutation.isPending ? 'Deleting...' : 'Delete'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </TouchableWithoutFeedback>
        </SafeAreaView>
    )
}
