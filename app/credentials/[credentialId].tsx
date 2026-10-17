import {
    deleteCredential,
    fetchCredential,
    fetchCredentialSchema,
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
import { COLORS } from '@/theme/colors'
import { useMutation, useQuery } from '@tanstack/react-query'
import * as Haptics from 'expo-haptics'
import { router, useNavigation } from 'expo-router'
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import {
    Alert,
    Keyboard,
    Text,
    TouchableOpacity,
    TouchableWithoutFeedback,
    View,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function EditCredentialScreen() {
    const { credentialId } = useSearchParams<{
        credentialId: string
    }>()
    const navigation = useNavigation()

    const [editableCredential, setEditableCredential] = useState<any>(null)

    const credentialQuery = useQuery({
        queryKey: ['credentials', credentialId],
        queryFn: async () => {
            const credential = await fetchCredential(credentialId)
            return credential
        },
        enabled: !!credentialId,
    })

    const schemaQuery = useQuery({
        queryKey: ['credential-schema'],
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
            queryClient.resetQueries({ queryKey: ['credentials', credentialId] })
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
            queryClient.resetQueries({ queryKey: ['credentials', credentialId] })
            router.back()
        },
        onError: (error) => {
            Alert.alert('Error', error.message)
        },
    })

    const showDeletePrompt = useCallback(() => {
        Alert.alert('Delete Credential', `Are you sure you want to delete "${credentialId}"?`, [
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
    }, [deleteCredentialMutation, credentialId])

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
            const baseData =
                credentialQuery.data.data && typeof credentialQuery.data.data === 'object'
                    ? (credentialQuery.data.data as Record<string, unknown>)
                    : {}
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

    const isValid = useMemo(() => {
        if (!schemaQuery.data) return true
        const values: Record<string, unknown> =
            editableCredential?.data && typeof editableCredential.data === 'object'
                ? (editableCredential.data as Record<string, unknown>)
                : {}
        const typeName = editableCredential?.type || ''
        return computeRequiredPropertiesFilled(schemaQuery.data, typeName, values)
    }, [schemaQuery.data, editableCredential])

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
                        {schemaQuery.data ? (
                            <CredentialForm
                                typeName={editableCredential.type}
                                definitions={schemaQuery.data}
                                value={
                                    editableCredential.data &&
                                    typeof editableCredential.data === 'object'
                                        ? (editableCredential.data as Record<string, unknown>)
                                        : {}
                                }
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

                                // check if it has changed
                                try {
                                    const prev =
                                        credentialQuery.data?.data &&
                                        typeof credentialQuery.data.data === 'object'
                                            ? (credentialQuery.data.data as Record<string, unknown>)
                                            : {}
                                    const isSame =
                                        JSON.stringify(prev) ===
                                        JSON.stringify(editableCredential.data || {})
                                    if (isSame) return
                                } catch (_e) {}

                                // Prune credential data like the web editor does
                                const prunedData = schemaQuery.data
                                    ? pruneCredentialData(
                                          schemaQuery.data,
                                          editableCredential.type,
                                          editableCredential.data &&
                                              typeof editableCredential.data === 'object'
                                              ? (editableCredential.data as Record<string, unknown>)
                                              : {}
                                      )
                                    : editableCredential.data

                                editCredentialMutation.mutate({
                                    credentialId,
                                    name: editableCredential.name,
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
                                      : 'Fill required fields'}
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

// moved to lib/credentials
