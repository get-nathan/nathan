import { loginWithMfaPrompt } from '@/lib/auth'
import WidgetKitModule from '@/modules/widgetkit'
import { usePersistedStore } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native'

export default function RefreshScreen() {
    const { connectionId } = useLocalSearchParams<{ connectionId?: string }>()
    const connections = usePersistedStore((state) => state.connections)
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
    const hasStarted = useRef(false)

    useEffect(() => {
        if (hasStarted.current) return
        hasStarted.current = true

        const connection = connectionId ? connections.find((c) => c.id === connectionId) : null

        async function refresh() {
            try {
                const widgetConnections = await Promise.all(
                    connections.map(async (c) => {
                        try {
                            const target = connection && c.id === connection.id ? connection : c
                            const { n8nAuthValue, browserId } = await loginWithMfaPrompt(
                                target.url,
                                target.email,
                                target.password
                            )
                            return {
                                id: c.id,
                                url: c.url,
                                email: c.email,
                                authToken: n8nAuthValue,
                                browserId,
                            }
                        } catch {
                            return {
                                id: c.id,
                                url: c.url,
                                email: c.email,
                                authToken: '',
                                browserId: '',
                            }
                        }
                    })
                )

                WidgetKitModule.setConnections(widgetConnections)
                setStatus('success')

                setTimeout(() => {
                    if (router.canGoBack()) {
                        router.back()
                    } else {
                        router.replace('/home')
                    }
                }, 1200)
            } catch {
                setStatus('error')
            }
        }

        refresh()
    }, [connectionId, connections])

    return (
        <View
            style={{
                flex: 1,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: COLORS.bgApp,
                padding: 32,
            }}
        >
            {status === 'loading' && (
                <>
                    <ActivityIndicator size="large" color={COLORS.text} />
                    <Text
                        style={{
                            color: COLORS.textMuted,
                            fontSize: 16,
                            marginTop: 20,
                            textAlign: 'center',
                        }}
                    >
                        Refreshing session{connectionId ? '' : 's'}...
                    </Text>
                </>
            )}

            {status === 'success' && (
                <>
                    <Text style={{ fontSize: 40 }}>✓</Text>
                    <Text
                        style={{
                            color: COLORS.text,
                            fontSize: 18,
                            fontWeight: '600',
                            marginTop: 16,
                            textAlign: 'center',
                        }}
                    >
                        Session refreshed
                    </Text>
                    <Text
                        style={{
                            color: COLORS.textMuted,
                            fontSize: 14,
                            marginTop: 8,
                            textAlign: 'center',
                        }}
                    >
                        Your widget will update shortly
                    </Text>
                </>
            )}

            {status === 'error' && (
                <>
                    <Text style={{ fontSize: 40 }}>✗</Text>
                    <Text
                        style={{
                            color: COLORS.danger,
                            fontSize: 18,
                            fontWeight: '600',
                            marginTop: 16,
                            textAlign: 'center',
                        }}
                    >
                        Failed to refresh session
                    </Text>
                    <Text
                        style={{
                            color: COLORS.textMuted,
                            fontSize: 14,
                            marginTop: 8,
                            textAlign: 'center',
                        }}
                    >
                        Please try logging in again
                    </Text>
                    <TouchableOpacity
                        onPress={() => {
                            if (router.canGoBack()) {
                                router.back()
                            } else {
                                router.replace('/home')
                            }
                        }}
                        style={{
                            marginTop: 24,
                            paddingVertical: 12,
                            paddingHorizontal: 24,
                            borderRadius: 10,
                            backgroundColor: COLORS.bgLevel2,
                        }}
                    >
                        <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '500' }}>
                            Go Back
                        </Text>
                    </TouchableOpacity>
                </>
            )}
        </View>
    )
}
