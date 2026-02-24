//  https://docs.expo.dev/workflow/configuration/#switching-configuration-based-on-the-environment
//  https://docs.expo.dev/versions/latest/config/app/#backgroundcolor
//  https://docs.expo.dev/versions/latest/config/app/#primarycolor

module.exports = ({ config }) => {
    return {
        ...config,
        primaryColor: '#000000',
        backgroundColor: '#000000',

        name: process.env.EXPO_PUBLIC_APP_NAME,
        slug: process.env.EXPO_PUBLIC_APP_SLUG,
        scheme: process.env.EXPO_PUBLIC_APP_SCHEME,
        version: process.env.EXPO_PUBLIC_APP_VERSION,
        owner: process.env.EXPO_PUBLIC_OWNER,

        orientation: 'portrait',
        icon: './assets/icon.png',
        userInterfaceStyle: 'dark',
        newArchEnabled: true,

        ios: {
            appleTeamId: process.env.EXPO_PUBLIC_APPLE_TEAM_ID,
            bundleIdentifier: process.env.EXPO_PUBLIC_BUNDLE_IDENTIFIER,
            supportsTablet: true,
            config: {
                usesNonExemptEncryption: false,
            },
            infoPlist: {
                SKIncludeConsumableInAppPurchaseHistory: true,
                NSAppTransportSecurity: {
                    NSAllowsArbitraryLoads: true,
                },
            },
            entitlements: {
                'com.apple.security.application-groups': [process.env.EXPO_PUBLIC_WIDGET_GROUP],
            },
        },

        androidNavigationBar: {
            enforceContrast: false,
        },
        android: {
            package: process.env.EXPO_PUBLIC_ANDROID_PACKAGE,
            adaptiveIcon: {
                foregroundImage: './assets/icon-android.png',
            },
            googleServicesFile: './google-services.json',
            playStoreUrl: process.env.EXPO_PUBLIC_ANDROID_STORE_URL,
            predictiveBackGestureEnabled: false,
            blockedPermissions: [
                'android.permission.READ_MEDIA_IMAGES',
                'android.permission.READ_MEDIA_VIDEO',
            ],
        },

        plugins: [
            [
                'expo-build-properties',
                {
                    ios: {
                        networkInspector: false,
                    },
                    android: {
                        usesCleartextTraffic: true,
                        minSdkVersion: 24,
                        targetSdkVersion: 35,
                    },
                },
            ],
            './plugins/withAndroidHeap',
            'expo-router',
            [
                'expo-splash-screen',
                {
                    image: './assets/splash-icon.png',
                    resizeMode: 'contain',
                    backgroundColor: '#181A1B',
                    imageWidth: 200,
                    android: {
                        imageWidth: 180,
                    },
                },
            ],
            './plugins/withHotUpdaterAndroidFix',
            [
                '@hot-updater/react-native',
                {
                    channel: 'production',
                },
            ],
            [
                '@sentry/react-native/expo',
                {
                    url: 'https://sentry.io/',
                    project: process.env.EXPO_PUBLIC_SENTRY_PROJECT,
                    organization: process.env.EXPO_PUBLIC_SENTRY_ORG,
                    experimental_android: {
                        enableAndroidGradlePlugin: true,
                        autoUploadProguardMapping: true,
                        includeProguardMapping: true,
                        dexguardEnabled: true,
                        uploadNativeSymbols: true,
                        autoUploadNativeSymbols: true,
                        includeNativeSources: true,
                        includeSourceContext: true,
                    },
                },
            ],
            [
                './plugins/withAndroidWidget',
                {
                    src: './targets/widget-android',
                    versions: {
                        glance: '1.1.1',
                        kotlinExtension: '2.0.0',
                        gson: '2.13.2',
                        activityCompose: '1.11.0',
                        composeUi: '1.9.3',
                        material3: '1.4.0',
                        workRuntime: '2.10.5',
                        chart: '3.1.0',
                    },
                    widgets: [
                        {
                            receiverName: 'SmallWorkflowShortcutWidgetReceiver',
                            configurationActivity: 'SmallWorkflowShortcutConfigurationActivity',
                            resource: '@xml/small_workflow_shortcut_widget_info',
                            description: '@string/small_workflow_shortcut_description',
                            title: '@string/small_workflow_shortcut_title',
                        },
                        {
                            receiverName: 'MediumWorkflowStatsWidgetReceiver',
                            configurationActivity: 'MediumWorkflowStatsConfigurationActivity',
                            resource: '@xml/medium_workflow_stats_widget_info',
                            description: '@string/medium_workflow_stats_description',
                            title: '@string/medium_workflow_stats_title',
                        },
                        {
                            receiverName: 'LargeWorkflowsListWidgetReceiver',
                            configurationActivity: 'LargeWorkflowsListConfigurationActivity',
                            resource: '@xml/large_workflows_list_widget_info',
                            description: '@string/large_workflows_list_description',
                            title: '@string/large_workflows_list_title',
                        },
                    ],
                },
            ],

            [
                'expo-alternate-app-icons',
                [
                    {
                        name: 'Dark',
                        ios: './assets/icon-dark.png',
                        android: {
                            foregroundImage: './assets/icon-dark.png',
                        },
                    },
                    {
                        name: 'Light',
                        ios: './assets/icon-light.png',
                        android: {
                            foregroundImage: './assets/icon-light.png',
                        },
                    },
                    {
                        name: 'Nippy',
                        ios: './assets/icon-nippy.png',
                        android: {
                            foregroundImage: './assets/icon-nippy.png',
                        },
                    },
                    {
                        name: 'NippyOld',
                        ios: './assets/icon-nippy-old.png',
                        android: {
                            foregroundImage: './assets/icon-nippy-old.png',
                        },
                    },
                ],
            ],
            '@bacons/apple-targets',
            'expo-quick-actions',
            'expo-font',
            'expo-web-browser',
            'expo-asset',
            'expo-image',
            'expo-video',
            'expo-sharing',
            [
                'expo-audio',
                {
                    microphonePermission: false,
                    recordAudioAndroid: false,
                    enableBackgroundPlayback: false,
                    enableBackgroundRecording: false,
                },
            ],
            ['expo-camera', { recordAudioAndroid: false }],
            'expo-image-picker',
        ],

        experiments: {
            typedRoutes: true,
        },
        extra: {
            router: {
                origin: false,
            },
            eas: {
                projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID,
            },
        },
    }
}
