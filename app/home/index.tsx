import { fetchUser } from '@/api/queries/general'
import { fetchProjects } from '@/api/queries/project'
import { fetchProjectWorkflows } from '@/api/queries/workflow'
import InsightsCard from '@/components/InsightsCard'
import WorkflowCard from '@/components/WorkflowCard'
import { HeaderTouchableOpacity } from '@/components/base/HeaderTouchableOpacity'
import buildPlaceholder from '@/components/base/Placeholder'
import RefreshControl from '@/components/base/RefreshControl'
import { useElapsedTimeout, usePressScale } from '@/lib/hooks'
import { queryClient } from '@/lib/query'
import { mmkvStorage } from '@/lib/storage'
import { usePersistedStore } from '@/store/persisted'
import { COLORS, withAlpha } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import { HeaderButton } from '@react-navigation/elements'
import Sentry from '@sentry/react-native'
import { useQueries, useQuery } from '@tanstack/react-query'
import { isLiquidGlassAvailable } from 'expo-glass-effect'
import * as Haptics from 'expo-haptics'
import * as QuickActions from 'expo-quick-actions'
import { router, useNavigation } from 'expo-router'
import * as StoreReview from 'expo-store-review'
import { usePlacement, useSuperwall, useUser } from 'expo-superwall'
import * as WebBrowser from 'expo-web-browser'
import ms from 'ms'
import { useCallback, useEffect, useLayoutEffect, useMemo } from 'react'
import {
    Alert,
    type DimensionValue,
    Image,
    Platform,
    Pressable,
    ScrollView,
    Text,
    View,
    useWindowDimensions,
} from 'react-native'
import ContextMenu from 'react-native-context-menu-view'
import Animated from 'react-native-reanimated'

export default function HomeScreen() {
    const navigation = useNavigation()
    const { registerPlacement } = usePlacement()
    const { subscriptionStatus } = useUser()
    const { getPresentationResult } = useSuperwall()
    const { width: windowWidth } = useWindowDimensions()

    const connections = usePersistedStore((state) => state.connections)
    const currentConnection = usePersistedStore((state) => state.currentConnection)
    const currentProjectId = useMemo(() => currentConnection?.currentProjectId, [currentConnection])

    const removeConnection = usePersistedStore((state) => state.removeConnection)
    const switchConnection = usePersistedStore((state) => state.switchConnection)

    // every connection is queried for the connection menu; only the current one can ask for an
    // MFA code, the others fail quietly and offer "Switch to Connection" instead
    const usersQueries = useQueries({
        queries: connections.map((connection) => ({
            queryKey: [connection.id, 'user'],
            queryFn: async () => await fetchUser({ connection: connection.id }),
            meta: { targetsConnection: true },
        })),
    })

    const usersProjectsQuery = useQueries({
        queries: connections.map((connection) => ({
            queryKey: [connection.id, 'projects'],
            queryFn: async () => await fetchProjects({ connection: connection.id }),
            meta: { targetsConnection: true },
        })),
    })

    const projectWorkflowsQuery = useQuery({
        queryKey: [currentConnection?.id, 'projects', currentProjectId, 'workflows'],
        queryFn: () => fetchProjectWorkflows(currentProjectId!),
        enabled: !!currentProjectId,
    })

    const currentConnectionIndex = useMemo(() => {
        return connections.findIndex((connection) => connection.id === currentConnection?.id)
    }, [connections, currentConnection?.id])

    const currentUserQuery =
        currentConnectionIndex >= 0 ? usersQueries[currentConnectionIndex] : null
    const currentProjectsQuery =
        currentConnectionIndex >= 0 ? usersProjectsQuery[currentConnectionIndex] : null

    const currentUser = useMemo(() => {
        return currentUserQuery?.data
    }, [currentUserQuery?.data])

    const currentUserProjects = useMemo(() => {
        return currentProjectsQuery?.data || []
    }, [currentProjectsQuery?.data])

    const currentProject = useMemo(() => {
        if (!currentProjectId || !currentUserProjects || currentUserProjects.length === 0)
            return undefined
        return currentUserProjects.find((p) => p.id === currentProjectId)
    }, [currentUserProjects, currentProjectId])

    const hasValidHomeContext = useMemo(
        () => !!currentUser && !!currentProject,
        [currentUser, currentProject]
    )
    const canShowHomeEmptyLabel = useElapsedTimeout()

    useEffect(() => {
        if (!currentConnection?.id || currentUserProjects.length === 0) return

        // pick a project when the connection has none yet, or when the user lost access to the
        // current one; the personal project is the one every user has
        const hasCurrentProject =
            !!currentProjectId && currentUserProjects.some((p) => p.id === currentProjectId)
        if (!hasCurrentProject) {
            const fallbackProject =
                currentUserProjects.find((p) => p.type === 'personal') ?? currentUserProjects[0]
            switchConnection({ connectionId: currentConnection.id, projectId: fallbackProject.id })
        }
    }, [currentProjectId, currentUserProjects, switchConnection, currentConnection?.id])

    const latestWorkflows = useMemo(() => {
        if (!projectWorkflowsQuery.data) return []

        if (windowWidth < 744) {
            return projectWorkflowsQuery.data.slice(0, 5)
        }

        if (windowWidth < 1024) {
            return projectWorkflowsQuery.data.slice(0, 8)
        }

        if (windowWidth < 1280) {
            return projectWorkflowsQuery.data.slice(0, 11)
        }

        return projectWorkflowsQuery.data.slice(0, 14)
    }, [projectWorkflowsQuery.data, windowWidth])

    const cardWidth = useMemo(() => {
        if (windowWidth < 744) {
            return '47.5%'
        }

        if (windowWidth < 1024) {
            return '31.6%'
        }

        if (windowWidth < 1280) {
            return '23.6%'
        }

        return '18.9%'
    }, [windowWidth])

    useEffect(() => {
        if (subscriptionStatus.status !== 'INACTIVE') {
            QuickActions.isSupported().then((supported) => {
                if (!supported) return
                QuickActions.setItems(
                    Platform.OS === 'ios'
                        ? [
                              {
                                  id: '0',
                                  title: 'Bugs?',
                                  subtitle: 'Open an issue on GitHub!',
                                  icon: 'mail',
                              },
                          ]
                        : []
                )
            })
            return
        }

        try {
            getPresentationResult('LifetimeOffer_1').then((presentationResult) => {
                if (
                    ['placementnotfound', 'noaudiencematch'].includes(
                        presentationResult.type.toLowerCase()
                    )
                ) {
                    return
                }
                setTimeout(() => {
                    registerPlacement({
                        placement: 'LifetimeOffer_1',
                        feature: () => {
                            Alert.alert('Congrats!', 'You unlocked lifetime access to Nathan.')
                        },
                    }).catch((error) => {
                        Sentry.captureException(error)
                        console.error('Error registering LifetimeOffer_1', error)
                    })
                }, 1000)
            })

            QuickActions.isSupported().then((supported) => {
                if (!supported) return
                QuickActions.setItems([
                    {
                        id: '0',
                        title:
                            Platform.OS === 'android'
                                ? 'Tap here for 50% off!'
                                : "Don't delete me ):",
                        subtitle: "Here's 50% off for life!",
                        icon: 'love',
                        params: { href: '/?showLfo1=1' },
                    },
                ])
            })
        } catch (error) {
            Sentry.captureException(error)
        }
    }, [registerPlacement, getPresentationResult, subscriptionStatus.status])

    const handleAddConnection = useCallback(() => {
        const featureFn = () => {
            router.push('/login')
        }

        if (__DEV__) {
            featureFn()
            return
        }

        registerPlacement({
            placement: 'AddConnection',
            feature: featureFn,
        }).catch((error) => {
            Sentry.captureException(error)
            console.error('Error registering AddConnection', error)
            Alert.alert('Error', 'Something went wrong, please try again.')
        })
    }, [registerPlacement])

    const handleOpenNotifications = useCallback(() => {
        const featureFn = () => {
            router.push('/notifications')
        }

        if (__DEV__) {
            featureFn()
            return
        }

        registerPlacement({
            placement: 'OpenNotifications',
            feature: featureFn,
        }).catch((error) => {
            Sentry.captureException(error)
            console.error('Error registering OpenNotifications', error)
            Alert.alert('Error', 'Something went wrong, please try again.')
        })
    }, [registerPlacement])

    const confirmRemoveConnection = useCallback(
        (connectionId?: string) => {
            if (!connectionId) return

            Alert.alert('Remove Connection', 'Are you sure you want to remove this connection?', [
                {
                    text: 'Remove',
                    onPress: () => {
                        removeConnection(connectionId)

                        // if we had 1 connection before, we will have none
                        if (connections.length === 1) {
                            mmkvStorage.clearAll()
                            router.dismissAll()
                            router.replace('/login')
                            queryClient.clear()
                            return
                        }
                    },
                    style: 'destructive',
                },
                {
                    text: 'Cancel',
                    style: 'cancel',
                },
            ])
        },
        [connections.length, removeConnection]
    )

    const fallbackHeaderActions = useMemo(() => {
        return [
            ...connections.map((connection) => ({
                title: connection.email || 'Unknown',
                subtitle:
                    connection.id === currentConnection?.id ? 'Current Connection' : undefined,
                systemIcon: connection.id === currentConnection?.id ? 'checkmark.circle' : 'circle',
                destructive: false,
            })),
            {
                title: 'Remove Current Connection',
                systemIcon: 'trash',
                destructive: true,
            },
            {
                title: 'Add Connection',
                systemIcon: 'plus',
                destructive: false,
            },
        ]
    }, [connections, currentConnection?.id])

    const headerConnectionItems = useMemo(() => {
        return connections.map((connection, index) => ({
            connectionId: connection.id,
            title: usersQueries[index]?.data?.email || connection.email || 'Unknown',
            projects: usersProjectsQuery[index]?.data || [],
        }))
    }, [connections, usersQueries, usersProjectsQuery])

    const HomePlaceholder = useMemo(() => {
        const isCurrentContextLoading =
            !!currentConnection &&
            !!(currentUserQuery?.isLoading || currentProjectsQuery?.isLoading || false)
        const isCurrentContextError =
            !hasValidHomeContext && !!(currentUserQuery?.isError || currentProjectsQuery?.isError)

        const homeEmptyLabel = (() => {
            if (!canShowHomeEmptyLabel) {
                return ''
            }
            if (!currentConnection) {
                return 'No connection selected. Use the top-left menu to add or switch connections.'
            }
            if (!currentUser) {
                return 'This connection looks invalid. Use the top-left menu to switch, remove, or add a connection.'
            }
            if (!currentProject) {
                return 'Could not load a valid project. Use the top-left menu to switch, remove, or add a connection.'
            }
            return 'Home is temporarily unavailable, are you connected to the internet?'
        })()

        return buildPlaceholder({
            isLoading: isCurrentContextLoading,
            isError: isCurrentContextError,
            hasData: hasValidHomeContext,
            emptyLabel: homeEmptyLabel,
            errorLabel:
                'Could not refresh this connection. Use the top-left menu to switch, remove, or add a connection.',
        })
    }, [
        hasValidHomeContext,
        currentConnection,
        currentUser,
        currentProject,
        canShowHomeEmptyLabel,
        currentUserQuery?.isLoading,
        currentProjectsQuery?.isLoading,
        currentUserQuery?.isError,
        currentProjectsQuery?.isError,
    ])

    useLayoutEffect(() => {
        if (!hasValidHomeContext) {
            navigation.setOptions({
                headerShown: true,
                title: currentConnection?.email || 'Connection Issue',
                headerLargeTitle: true,
                headerLeft: () => (
                    <ContextMenu
                        dropdownMenuMode={true}
                        actions={fallbackHeaderActions}
                        onPress={(e) => {
                            if (e.nativeEvent.name === 'Add Connection') {
                                handleAddConnection()
                                return
                            }

                            if (e.nativeEvent.name === 'Remove Current Connection') {
                                confirmRemoveConnection(currentConnection?.id)
                                return
                            }

                            // Android omits indexPath for top-level items; they carry
                            // their root position in `index` instead
                            const [connectionPath] = e.nativeEvent.indexPath ?? [
                                e.nativeEvent.index,
                            ]
                            const selectedConnection = connections[connectionPath]
                            if (!selectedConnection) return
                            switchConnection({
                                connectionId: selectedConnection.id,
                            })
                        }}
                    >
                        <HeaderButton
                            style={{
                                marginRight: isLiquidGlassAvailable() ? undefined : 10,
                            }}
                        >
                            <Image
                                source={require('@/assets/icon.png')}
                                borderRadius={16}
                                style={{ width: 32, height: 32 }}
                            />
                        </HeaderButton>
                    </ContextMenu>
                ),
                headerRight: () => null,
            })
            return
        }

        navigation.setOptions({
            headerShown: true,
            title:
                currentProject?.type === 'personal'
                    ? currentProject?.name
                          .split(' <')[0]
                          .replaceAll('<', '')
                          .replaceAll('>', '') // default name is in `Name <email>` format
                    : currentProject?.name,
            headerLargeTitle: true,
            headerLeft: () => (
                <ContextMenu
                    dropdownMenuMode={true}
                    actions={[
                        ...headerConnectionItems.map((connectionItem) => ({
                            title: connectionItem.title,
                            inlineChildren: true,
                            actions: [
                                ...(connectionItem.projects.map((project) => ({
                                    title:
                                        project.type === 'personal'
                                            ? project.name
                                                  .split(' <')[0]
                                                  .replaceAll('<', '')
                                                  .replaceAll('>', '') // default name is in `Name <email>` format
                                            : project.name,
                                    subtitle:
                                        project.type === 'personal'
                                            ? 'Personal'
                                            : project.description || undefined,
                                    destructive: false,
                                    systemIcon:
                                        project.id === currentProject?.id
                                            ? 'circle.fill'
                                            : 'smallcircle.filled.circle',
                                })) || []),

                                // projects of other connections may not load (e.g. they need an
                                // MFA code), so offer switching to the connection itself
                                ...(connectionItem.projects.length === 0 &&
                                connectionItem.connectionId !== currentConnection?.id
                                    ? [
                                          {
                                              title: 'Switch to Connection',
                                              systemIcon: 'arrow.right.circle',
                                              destructive: false,
                                          },
                                      ]
                                    : []),

                                {
                                    title: 'Remove Connection',
                                    systemIcon: 'trash',
                                    destructive: true,
                                },
                            ],
                        })),
                        {
                            title: 'Notifications',
                            systemIcon: 'bell',
                            destructive: false,
                        },
                        {
                            title: 'Add Connection',
                            systemIcon: 'plus',
                            destructive: false,
                        },
                    ]}
                    onPress={(e) => {
                        if (e.nativeEvent.name === 'Remove Connection') {
                            const [userPath] = e.nativeEvent.indexPath ?? [e.nativeEvent.index] // [userPath, actionPath]
                            // we can  use the same index because they get displayed in the same order
                            const selectedConnection = headerConnectionItems[userPath]
                            const connectionId = selectedConnection?.connectionId
                            confirmRemoveConnection(connectionId)

                            return
                        }

                        if (e.nativeEvent.name === 'Switch to Connection') {
                            const [userPath] = e.nativeEvent.indexPath ?? [e.nativeEvent.index]
                            const selectedConnection = headerConnectionItems[userPath]
                            if (!selectedConnection) return
                            switchConnection({ connectionId: selectedConnection.connectionId })
                            return
                        }

                        if (e.nativeEvent.name === 'Add Connection') {
                            handleAddConnection()
                            return
                        }

                        if (e.nativeEvent.name === 'Notifications') {
                            handleOpenNotifications()
                            return
                        }

                        const [userPath, projectPath] = e.nativeEvent.indexPath ?? [
                            e.nativeEvent.index,
                        ]
                        const selectedConnection = headerConnectionItems[userPath]
                        const selectedProject = selectedConnection?.projects[projectPath]
                        if (!selectedProject || !selectedConnection) return

                        switchConnection({
                            connectionId: selectedConnection.connectionId,
                            projectId: selectedProject.id,
                        })
                    }}
                >
                    <HeaderButton
                        style={{
                            marginRight: isLiquidGlassAvailable() ? undefined : 10,
                        }}
                    >
                        <Image
                            source={require('@/assets/icon.png')}
                            borderRadius={16}
                            style={{ width: 32, height: 32 }}
                        />
                    </HeaderButton>
                </ContextMenu>
            ),
            headerRight: () => (
                <ContextMenu
                    actions={[
                        {
                            title: 'Credentials',
                            systemIcon: 'arrow.up.circle',
                        },
                        {
                            title: 'Executions',
                            systemIcon: 'globe',
                        },
                        {
                            title: 'Icons',
                            systemIcon: 'app.gift',
                        },
                        {
                            title: '',
                            inlineChildren: true,
                            actions: [
                                {
                                    title: 'Feedback',
                                    systemIcon: 'message',
                                },
                                {
                                    title: 'Rate',
                                    systemIcon: 'star.fill',
                                },
                                {
                                    title: 'More Features',
                                    systemIcon: 'arrow.up.circle',
                                },
                            ],
                        },
                    ]}
                    dropdownMenuMode={true}
                    onPress={async (e) => {
                        if (e.nativeEvent.name === 'Credentials') {
                            router.push('/credentials/')
                            return
                        }
                        if (e.nativeEvent.name === 'Executions') {
                            router.push('/executions/all')
                            return
                        }
                        if (e.nativeEvent.name === 'More Features') {
                            Alert.alert(
                                'Vrrom Vroom!',
                                'More features, including an integrated editor, are coming soon!\n\nWould you like to boost the development process by surprising us with a ⭐?',
                                [
                                    {
                                        text: 'Sure!',
                                        onPress: () => {
                                            alert('Thank you!')
                                        },
                                        style: 'default',
                                    },
                                    {
                                        text: 'No',
                                        style: 'cancel',
                                    },
                                ]
                            )
                            return
                        }
                        if (e.nativeEvent.name === 'Icons') {
                            if (__DEV__) {
                                router.push('/icons')
                                return
                            }

                            registerPlacement({
                                placement: 'AppIcons',
                                feature: () => {
                                    router.push('/icons')
                                },
                            })
                            return
                        }
                        if (e.nativeEvent.name === 'Feedback') {
                            await WebBrowser.openBrowserAsync(process.env.EXPO_PUBLIC_FEEDBACK_URL!)
                            return
                        }
                        if (e.nativeEvent.name === 'Rate') {
                            Alert.alert(
                                'Do you like Nathan?',
                                'Let us know about your experience.',
                                [
                                    {
                                        text: 'No',
                                        onPress: () => {
                                            Alert.alert(
                                                'Thank you!',
                                                'Your review has been sent successfully.'
                                            )
                                        },
                                    },
                                    {
                                        text: 'Yes',
                                        onPress: () => {
                                            if (
                                                usePersistedStore.getState().installationTs <
                                                Date.now() - ms('1d')
                                            ) {
                                                StoreReview.requestReview()
                                                return
                                            }

                                            registerPlacement({
                                                placement: 'LifetimeOffer_1_Show',
                                                feature: async () => {
                                                    await StoreReview.requestReview()
                                                },
                                            }).catch((error) => {
                                                Sentry.captureException(error)
                                                console.error(
                                                    'Error registering LifetimeOffer_1_Show for Rate',
                                                    error
                                                )
                                            })
                                        },
                                    },
                                ]
                            )
                            return
                        }
                    }}
                >
                    <HeaderTouchableOpacity>
                        <Ionicons name="ellipsis-horizontal-sharp" size={32} color={COLORS.text} />
                    </HeaderTouchableOpacity>
                </ContextMenu>
            ),
        })
    }, [
        navigation,
        hasValidHomeContext,
        currentConnection?.email,
        currentConnection?.id,
        fallbackHeaderActions,
        connections,
        headerConnectionItems,
        switchConnection,
        registerPlacement,
        confirmRemoveConnection,
        handleAddConnection,
        handleOpenNotifications,
        currentProject,
    ])

    if (HomePlaceholder) return HomePlaceholder

    return (
        <>
            <ScrollView
                style={{
                    flex: 1,
                }}
                contentContainerStyle={{
                    paddingTop: 16,
                    paddingBottom: 40,
                    // gap: 12,
                }}
                refreshControl={<RefreshControl onRefresh={projectWorkflowsQuery.refetch} />}
                showsVerticalScrollIndicator={false}
                contentInsetAdjustmentBehavior="automatic"
            >
                <View style={{ flexDirection: 'column', paddingHorizontal: 16, gap: 20 }}>
                    {/* Insights */}
                    <InsightsCard />

                    {/* Recent Projects + View All Projects */}
                    <View
                        style={{
                            flexDirection: 'row',
                            flexWrap: 'wrap',
                            gap: 18,
                            // backgroundColor: 'blue',
                        }}
                    >
                        {latestWorkflows.map((workflow) => (
                            <WorkflowCard workflow={workflow} key={workflow.id} />
                        ))}

                        <ViewAllWorkflowsCard width={cardWidth} />
                    </View>
                </View>
            </ScrollView>
        </>
    )
}

function ViewAllWorkflowsCard({ width }: { width: DimensionValue }) {
    const { animatedStyle, onPressIn, onPressOut } = usePressScale()

    return (
        <Animated.View
            style={[
                {
                    width,
                    height: 180,
                    overflow: 'hidden',
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: withAlpha(COLORS.info, 0.3),
                    backgroundColor: withAlpha(COLORS.info, 0.08),
                },
                animatedStyle,
            ]}
        >
            <Pressable
                style={{
                    flex: 1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    gap: 12,
                }}
                onPressIn={onPressIn}
                onPressOut={onPressOut}
                onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)
                    router.push('/workflows/all')
                }}
            >
                <View
                    style={{
                        width: 44,
                        height: 44,
                        borderRadius: 22,
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: withAlpha(COLORS.info, 0.18),
                    }}
                >
                    <Ionicons name="grid-outline" size={20} color={COLORS.info} />
                </View>
                <Text style={{ color: COLORS.infoLighter, fontWeight: '600' }}>
                    View all workflows
                </Text>
            </Pressable>
        </Animated.View>
    )
}
