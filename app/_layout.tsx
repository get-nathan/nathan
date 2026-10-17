import { WidgetSyncer } from '@/components/base/WidgetSyncer'
import { useNotificationHandler } from '@/lib/hooks'
import { queryClient } from '@/lib/query'
import { mmkvStorage } from '@/lib/storage'
import { COLORS } from '@/theme/colors'
import { HotUpdater } from '@hot-updater/react-native'
import { DarkTheme, ThemeProvider } from '@react-navigation/native'
import * as Sentry from '@sentry/react-native'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { isRunningInExpoGo } from 'expo'
import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { activateKeepAwakeAsync } from 'expo-keep-awake'
import { useQuickActionRouting } from 'expo-quick-actions/router'
import { SplashScreen, Stack, useNavigationContainerRef } from 'expo-router'
import { SuperwallProvider } from 'expo-superwall'
import { useEffect } from 'react'
import { Platform } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'

const navigationIntegration = Sentry.reactNavigationIntegration({
    enableTimeToInitialDisplay: !isRunningInExpoGo(),
})

Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 1.0,
    profilesSampleRate: 1.0,
    environment: __DEV__ ? 'development' : 'production',
    replaysSessionSampleRate: 0.0,
    replaysOnErrorSampleRate: 1.0,
    attachViewHierarchy: true,
    attachScreenshot: true,
    integrations: [navigationIntegration, Sentry.mobileReplayIntegration()],
    enableNativeFramesTracking: !isRunningInExpoGo(),
})

const mmkvPersister = createSyncStoragePersister({
    storage: mmkvStorage,
})

// const clearStorage = () => {
//     mmkvStorage.clearAll()
//     queryClient.clear()
// }
// clearStorage()

export const unstable_settings = {
    initialRouteName: 'index',
    // 'stacks/[stackId]/(tabs)': {
    //     initialRouteName: 'index',
    // },
}

function RootLayout() {
    const commonHeaderStyle = {
        headerTransparent: Platform.OS === 'ios',
        headerStyle: isLiquidGlassAvailable()
            ? undefined
            : {
                  backgroundColor: COLORS.bgApp,
              },
        headerTintColor: COLORS.text,
        headerShadowVisible: true,
        headerLargeTitleShadowVisible: false,
    }

    const commonContentStyle = {
        contentStyle: {
            backgroundColor: COLORS.bgApp,
        },
    }

    useQuickActionRouting()
    useNotificationHandler()
    const ref = useNavigationContainerRef()

    useEffect(() => {
        if (ref?.current) {
            navigationIntegration.registerNavigationContainer(ref)
        }
    }, [ref])

    useEffect(() => {
        SplashScreen.hide()
        activateKeepAwakeAsync()
    }, [])

    return (
        <GestureHandlerRootView>
            <KeyboardProvider statusBarTranslucent={true} navigationBarTranslucent={true}>
                <SuperwallProvider
                    apiKeys={{
                        ios: process.env.EXPO_PUBLIC_IOS_SUPERWALL_API_KEY,
                        android: process.env.EXPO_PUBLIC_ANDROID_SUPERWALL_API_KEY,
                    }}
                    options={{
                        paywalls: {
                            shouldPreload: true,
                            isHapticFeedbackEnabled: true,
                        },
                    }}
                >
                    <WidgetSyncer>
                        <PersistQueryClientProvider
                            client={queryClient}
                            persistOptions={{
                                persister: mmkvPersister,
                                // bumped when query keys change shape, so old caches are dropped
                                buster: 'connection-scoped-keys',
                                dehydrateOptions: {
                                    shouldDehydrateQuery: (query) =>
                                        query.state.status !== 'pending' &&
                                        query.state.status !== 'error' &&
                                        query.state.data !== undefined,
                                },
                            }}
                        >
                            <ThemeProvider value={DarkTheme}>
                                <Stack
                                    screenOptions={{
                                        navigationBarHidden: true,
                                    }}
                                >
                                    <Stack.Screen
                                        name="index"
                                        options={{
                                            title: '',
                                            headerShown: false,
                                            gestureEnabled: false,
                                            contentStyle: {
                                                backgroundColor: COLORS.bgApp,
                                            },
                                        }}
                                    />

                                    <Stack.Screen
                                        name="onboard/index"
                                        options={{
                                            headerShown: false,
                                            gestureEnabled: false,
                                            animation: 'none',
                                        }}
                                    />

                                    <Stack.Screen
                                        name="login/index"
                                        options={{
                                            title: 'Login',
                                            headerShown: false,
                                            // gestureEnabled: false,
                                            // animation: 'none',
                                            presentation: 'modal',
                                            ...commonContentStyle,
                                            autoHideHomeIndicator: true,
                                        }}
                                    />

                                    <Stack.Screen
                                        name="home/index"
                                        options={{
                                            title: 'Home',
                                            headerShown: Platform.OS === 'android',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            autoHideHomeIndicator: true,
                                        }}
                                    />

                                    <Stack.Screen
                                        name="notifications/index"
                                        options={{
                                            title: 'Notifications',
                                            headerShown: true,
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                        }}
                                    />

                                    <Stack.Screen
                                        name="workflows/all"
                                        options={{
                                            title: 'Workflows',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            presentation: 'modal',
                                        }}
                                    />

                                    <Stack.Screen
                                        name="workflows/[workflowId]"
                                        options={{
                                            title: 'Workflow',
                                            headerShown: false,
                                            animation: 'fade',
                                            animationDuration: 120,
                                            animationMatchesGesture: true,
                                            ...commonContentStyle,
                                        }}
                                    />

                                    <Stack.Screen
                                        name="credentials/index"
                                        options={{
                                            title: 'Credentials',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            autoHideHomeIndicator: true,
                                        }}
                                    />
                                    <Stack.Screen
                                        name="credentials/schemas"
                                        options={{
                                            title: 'Select an app',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            autoHideHomeIndicator: true,
                                        }}
                                    />
                                    <Stack.Screen
                                        name="credentials/add"
                                        options={{
                                            title: 'New Credential',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            headerLargeTitle: false,
                                            presentation: 'modal',
                                        }}
                                    />
                                    <Stack.Screen
                                        name="credentials/[credentialId]"
                                        options={{
                                            title: 'Edit Credential',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            headerLargeTitle: false,
                                            presentation: 'modal',
                                        }}
                                    />

                                    <Stack.Screen
                                        name="executions/all"
                                        options={{
                                            title: 'Executions',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            autoHideHomeIndicator: true,
                                        }}
                                    />
                                    <Stack.Screen
                                        name="executions/[executionId]"
                                        options={{
                                            title: 'Execution',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            headerLargeTitle: false,
                                            presentation: 'modal',
                                        }}
                                    />

                                    <Stack.Screen
                                        name="refresh/index"
                                        options={{
                                            title: '',
                                            headerShown: false,
                                            animation: 'fade',
                                            ...commonContentStyle,
                                        }}
                                    />

                                    <Stack.Screen
                                        name="icons/index"
                                        options={{
                                            title: 'App Icon',
                                            ...commonHeaderStyle,
                                            ...commonContentStyle,
                                            autoHideHomeIndicator: true,
                                        }}
                                    />
                                </Stack>
                            </ThemeProvider>
                        </PersistQueryClientProvider>
                    </WidgetSyncer>
                </SuperwallProvider>
            </KeyboardProvider>
        </GestureHandlerRootView>
    )
}

export default HotUpdater.wrap({
    baseURL: `${process.env.EXPO_PUBLIC_HOT_UPDATER_CLOUDFLARE_URL}/api/check-update`,
    updateStrategy: 'appVersion',
    updateMode: 'auto',
})(RootLayout)
