import { fetchCredentialsForWorkflow, fetchWorkflow } from '@/api/queries/workflow'
import CredentialRow from '@/components/CredentialRow'
import { HeaderTouchableOpacity } from '@/components/base/HeaderTouchableOpacity'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useFlashlistProps, useSearchParams } from '@/lib/hooks'
import { COLORS } from '@/theme/colors'
import { FontAwesome6 } from '@expo/vector-icons'
import { FlashList } from '@shopify/flash-list'
import { useQuery } from '@tanstack/react-query'
import { isLiquidGlassAvailable } from 'expo-glass-effect'
import * as Haptics from 'expo-haptics'
import { router, useNavigation } from 'expo-router'
import { useLayoutEffect, useMemo, useState } from 'react'
import { Text, TouchableOpacity } from 'react-native'

export default function WorkflowCredentialsScreen() {
    const { workflowId } = useSearchParams<{ workflowId: string }>()
    const navigation = useNavigation()
    const [requestedCount, setRequestedCount] = useState(100)
    const [searchString, setSearchString] = useState('')

    const workflowQuery = useQuery({
        queryKey: ['workflows', workflowId],
        queryFn: async () => {
            const workflow = await fetchWorkflow(workflowId)
            return workflow
        },
        enabled: !!workflowId,
    })

    const workflow = useMemo(() => {
        return workflowQuery.data
    }, [workflowQuery.data])

    const availableCredentialsQuery = useQuery({
        queryKey: ['workflows', workflowId, 'credentials'],
        queryFn: async () => {
            const credentials = await fetchCredentialsForWorkflow(workflowId)
            return credentials
        },
        enabled: !!workflowId,
    })

    const availableCredentials = useMemo(() => {
        return availableCredentialsQuery.data || []
    }, [availableCredentialsQuery.data])

    console.log('availableCredentials', JSON.stringify(availableCredentials, null, 2))

    const workflowCredentials = useMemo(() => {
        return availableCredentials.filter((credential) =>
            workflow?.nodes.some((node) =>
                Object.values(node.credentials || {}).some(
                    (value) =>
                        // pleaseing the compiler
                        value &&
                        typeof value === 'object' &&
                        'id' in value &&
                        value.id === credential.id
                )
            )
        )
    }, [availableCredentials, workflow?.nodes])

    const filteredCredentials = useMemo(
        () =>
            workflowCredentials.filter((credential) =>
                credential.name.toLowerCase().includes(searchString.toLowerCase())
            ) || [],
        [workflowCredentials, searchString]
    )

    const Placeholder = useMemo(() => {
        const emptyWorkflow = buildPlaceholder({
            isLoading: workflowQuery.isLoading,
            hasData: !!workflowQuery.data,
            emptyLabel: 'No workflow found',
            isError: workflowQuery.isError,
            errorLabel:
                'Failed to fetch workflow' + workflowQuery.error?.message
                    ? `(${workflowQuery.error?.message})`
                    : '',
        })

        if (emptyWorkflow) {
            return emptyWorkflow
        }

        const emptyCredentials = buildPlaceholder({
            isLoading: availableCredentialsQuery.isLoading,
            hasData: filteredCredentials.length > 0,
            emptyLabel: 'This workflow does not use any credentials',
            isError: availableCredentialsQuery.isError,
            errorLabel:
                'Failed to fetch credentials' + availableCredentialsQuery.error?.message
                    ? `(${availableCredentialsQuery.error?.message})`
                    : '',
        })
        return emptyCredentials
    }, [
        workflowQuery.isLoading,
        workflowQuery.isError,
        workflowQuery.error?.message,
        filteredCredentials.length,
        availableCredentialsQuery.isLoading,
        availableCredentialsQuery.isError,
        availableCredentialsQuery.error?.message,
        workflowQuery.data,
    ])
    const { overrideProps } = useFlashlistProps(Placeholder)

    useLayoutEffect(() => {
        navigation.setOptions({
            headerRight: () => (
                <HeaderTouchableOpacity
                    onPress={() => {
                        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
                            (error) => {
                                console.error(error)
                            }
                        )
                        router.push(`/credentials/schemas?workflowId=${workflowId}`)
                    }}
                >
                    <FontAwesome6
                        // name={isLiquidGlassAvailable() ? 'add-sharp' : 'add-circle'}
                        name="plus"
                        size={isLiquidGlassAvailable() ? 24 : 36}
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
    }, [navigation, workflowId])

    return (
        <FlashList
            contentInsetAdjustmentBehavior="automatic"
            refreshControl={<RefreshControl onRefresh={availableCredentialsQuery.refetch} />}
            showsVerticalScrollIndicator={false}
            data={filteredCredentials}
            overrideProps={overrideProps}
            ListEmptyComponent={Placeholder}
            renderItem={({ item: cred, index: credIndex }) => (
                <CredentialRow credential={cred} isLight={credIndex % 2 === 0} />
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
