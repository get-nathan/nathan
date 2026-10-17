import ActivityIndicator from '@/components/base/ActivityIndicator'
import Text from '@/components/base/Text'
import { usePersistedStore } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { Entypo, Ionicons } from '@expo/vector-icons'
import Clipboard from '@react-native-clipboard/clipboard'
import { useMutation } from '@tanstack/react-query'
import * as Notifications from 'expo-notifications'
import { useCallback, useRef, useState } from 'react'
import { Alert, Linking, Platform, ScrollView, TouchableOpacity, View } from 'react-native'

export default function NotificationsScreen() {
    const webhookUrl = usePersistedStore((state) => state.webhookUrl)

    const [isCopied, setIsCopied] = useState(false)

    const createWebhookMutation = useMutation({
        mutationFn: async (pushToken: string) => {
            const url =
                Platform.OS === 'android'
                    ? process.env.EXPO_PUBLIC_WEBHOOK_URL + '/google/notifications'
                    : process.env.EXPO_PUBLIC_WEBHOOK_URL + '/apple/notifications'

            const randomString = new Array(12)
                .fill(0)
                .map(() => Math.random().toString(36).charAt(2))
                .join('')

            const res = await fetch(url, {
                method: 'POST',
                body: JSON.stringify({
                    token: pushToken,
                    verification: randomString,
                }),
            })

            if (!res.ok) {
                throw new Error('Failed to register webhook')
            }

            return randomString
        },
    })

    const handleCopy = useCallback(() => {
        if (!webhookUrl) return
        Clipboard.setString(webhookUrl)
        setIsCopied(true)
        setTimeout(() => {
            setIsCopied(false)
        }, 2000)
    }, [webhookUrl])

    // covers the permission prompt and push token too, not only the webhook request
    const [isEnabling, setIsEnabling] = useState(false)
    const isEnablingRef = useRef(false)

    const enableWebhook = useCallback(async () => {
        if (isEnablingRef.current) return
        isEnablingRef.current = true
        setIsEnabling(true)

        try {
            const { status: currentStatus } = await Notifications.getPermissionsAsync()

            if (currentStatus !== Notifications.PermissionStatus.GRANTED) {
                const { status } = await Notifications.requestPermissionsAsync()

                if (status !== Notifications.PermissionStatus.GRANTED) {
                    Alert.alert('Error', 'You have denied push notifications permission.')
                    return
                }
            }

            let pushToken: string
            try {
                pushToken = (await Notifications.getDevicePushTokenAsync()).data
            } catch {
                Alert.alert('Push notifications could not be enabled', 'Please try again later')
                return
            }

            let webhookVerification: string
            try {
                webhookVerification = await createWebhookMutation.mutateAsync(pushToken)
            } catch {
                Alert.alert(
                    'Could not create your notifications URL',
                    'Please check your internet connection and try again.'
                )
                return
            }

            usePersistedStore.setState({
                webhookUrl: `${process.env.EXPO_PUBLIC_WEBHOOK_URL}/webhook?v=${webhookVerification}`,
            })
        } catch {
            Alert.alert(
                'Push notifications could not be enabled',
                'Could not check the notifications permission, please try again later.'
            )
        } finally {
            isEnablingRef.current = false
            setIsEnabling(false)
        }
    }, [createWebhookMutation])

    return (
        <ScrollView
            contentContainerStyle={{
                paddingTop: 24,
                paddingHorizontal: 20,
                paddingBottom: 42,
            }}
            contentInsetAdjustmentBehavior="automatic"
            showsVerticalScrollIndicator={false}
        >
            {webhookUrl ? (
                <View
                    style={{
                        // backgroundColor: COLORS.info.replace('rgb', 'rgba').replace(')', ',0.8)'),
                        backgroundColor: COLORS.info.replace('rgb', 'rgba').replace(')', ',0.02)'),
                        width: '100%',
                        borderRadius: 10,
                        padding: 16,
                        paddingBottom: 18,
                        flexDirection: 'column',
                        gap: 24,
                        borderWidth: 1,
                        borderColor: COLORS.info,
                    }}
                >
                    <Text
                        style={{
                            fontSize: 20,
                            fontWeight: 500,
                            color: COLORS.infoLighter,
                        }}
                    >
                        Notifications URL
                    </Text>

                    <Text
                        full={true}
                        style={{
                            color: COLORS.infoLighter,
                            paddingVertical: 14,
                            fontSize: 14,
                            fontWeight: '500',
                            borderRadius: 10,
                            paddingHorizontal: 10,
                            backgroundColor: COLORS.bgLevel2,
                            borderWidth: 1,
                            borderColor: COLORS.hr,
                        }}
                    >
                        {webhookUrl}
                    </Text>
                    <TouchableOpacity
                        onPress={handleCopy}
                        style={{
                            backgroundColor: COLORS.info,
                            padding: 10,
                            borderRadius: 10,
                            alignItems: 'center',
                            justifyContent: 'center',
                            alignSelf: 'center',
                            flexDirection: 'row',
                            gap: 8,
                        }}
                    >
                        <Text style={{ color: COLORS.bgApp, fontSize: 14, fontWeight: '500' }}>
                            {isCopied ? 'Copied!' : 'TAP TO COPY'}
                        </Text>
                        {!isCopied && <Ionicons name="copy" size={16} color={COLORS.bgLevel2} />}
                    </TouchableOpacity>
                </View>
            ) : (
                <View
                    style={{
                        // backgroundColor: COLORS.info.replace('rgb', 'rgba').replace(')', ',0.8)'),
                        backgroundColor: COLORS.info.replace('rgb', 'rgba').replace(')', ',0.02)'),
                        width: '100%',
                        borderRadius: 10,
                        padding: 16,
                        paddingBottom: 18,
                        flexDirection: 'column',
                        gap: 24,
                        borderWidth: 1,
                        borderColor: COLORS.info,
                    }}
                >
                    <Text
                        style={{
                            fontSize: 20,
                            fontWeight: 500,
                            color: COLORS.infoLighter,
                        }}
                    >
                        Enable Notifications
                    </Text>

                    <Text
                        full={true}
                        style={{
                            color: COLORS.infoLighter,
                            fontSize: 14,
                            fontWeight: '500',
                        }}
                    >
                        Let's enable push notifications first!
                    </Text>
                    <TouchableOpacity
                        onPress={enableWebhook}
                        disabled={isEnabling}
                        style={{
                            backgroundColor: COLORS.info,
                            padding: 10,
                            borderRadius: 10,
                            alignItems: 'center',
                            justifyContent: 'center',
                            alignSelf: 'center',
                            flexDirection: 'row',
                            gap: 8,
                        }}
                    >
                        {isEnabling ? (
                            <ActivityIndicator sm={true} monochrome={true} />
                        ) : (
                            <Text style={{ color: COLORS.bgApp, fontSize: 14, fontWeight: '500' }}>
                                TAP TO ENABLE
                            </Text>
                        )}
                    </TouchableOpacity>
                </View>
            )}

            <Text style={{ fontSize: 18, fontWeight: 'bold', marginTop: 24, marginBottom: 10 }}>
                Steps
            </Text>

            <View
                style={{
                    flexDirection: 'column',
                    gap: 16,
                }}
            >
                <StepCard
                    title="#1 — Erorr Handling Workflow"
                    description="If you don't have one already, create a workflow for handling errors. This is a great way to ensure that your notifications are delivered even if there are errors."
                    link={{
                        url: 'https://docs.n8n.io/flow-logic/error-handling/#create-and-set-an-error-workflow',
                        title: 'Tap here to see how',
                    }}
                />

                <StepCard
                    title="#2 — Create Node"
                    description='Inside your error handling workflow, add a "HTTP Request" node. Copy the URL from the "Notifications URL" section above and paste it into the "URL" field of the HTTP Request node. You can go ahead and save the node, no other changes are needed.'
                />

                <StepCard
                    title="#3 — Enjoy"
                    description="That's it! You're all set. Now you can be sure that whenever there's an error, you'll be notified."
                />
            </View>
        </ScrollView>
    )
}

function StepCard({
    title,
    description,
    link,
}: {
    title: string
    description: string
    link?: {
        url: string
        title: string
    }
}) {
    return (
        <View
            style={{
                flexDirection: 'column',
                gap: 10,
                backgroundColor: COLORS.bgLevel2,
                width: '100%',
                padding: 16,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: COLORS.hr,
            }}
        >
            <Text style={{ fontSize: 16, fontWeight: 500, color: COLORS.textMuted2 }}>{title}</Text>
            <Text full={true} style={{ lineHeight: 24 }}>
                {description}
            </Text>
            {link && (
                <TouchableOpacity
                    onPress={() => Linking.openURL(link.url)}
                    style={{
                        flexDirection: 'row',
                        gap: 8,
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: 10,
                        padding: 10,
                        backgroundColor: COLORS.bgLevel1,
                    }}
                >
                    <Text style={{ color: COLORS.info, fontSize: 14, fontWeight: '500' }}>
                        {link.title}
                    </Text>
                    <Entypo name="link" size={14} color={COLORS.info} />
                </TouchableOpacity>
            )}
        </View>
    )
}
