import { refreshSession } from '@/lib/n8n/client'
import { usePersistedStore } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native'

export default function RefreshScreen() {
    const { connectionId } = useLocalSearchParams<{ connectionId?: string }>()
    const connections = usePersistedStore((state) => state.connections)
    const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
    const [failedEmails, setFailedEmails] = useState<string[]>([])
    const hasStarted = useRef(false)

    useEffect(() => {
        if (hasStarted.current) return
        hasStarted.current = true

        const targets = connectionId
            ? connections.filter((c) => c.id === connectionId)
            : connections

        async function refresh() {
            // one connection at a time, so MFA prompts don't stack. A new session reaches the
            // widgets through WidgetSyncer; a failed one leaves the widget's previous token alone.
            const failed: string[] = []
            for (const connection of targets) {
                try {
                    await refreshSession(connection)
                } catch {
                    failed.push(connection.email)
                }
            }

            setFailedEmails(failed)

            if (targets.length === 0 || failed.length === targets.length) {
                setStatus('error')
                return
            }

            setStatus('success')

            // leave partial failures on screen so they can be read
            if (failed.length > 0) return

            setTimeout(() => {
                if (router.canGoBack()) {
                    router.back()
                } else {
                    router.replace('/home')
                }
            }, 1200)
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
                    {failedEmails.length > 0 && (
                        <>
                            <Text
                                style={{
                                    color: COLORS.danger,
                                    fontSize: 14,
                                    marginTop: 16,
                                    textAlign: 'center',
                                }}
                            >
                                Could not refresh {failedEmails.join(', ')}
                            </Text>
                            <GoBackButton />
                        </>
                    )}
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
                        {failedEmails.length > 0
                            ? `Could not log in to ${failedEmails.join(', ')}. Please try again.`
                            : 'This connection no longer exists.'}
                    </Text>
                    <GoBackButton />
                </>
            )}
        </View>
    )
}

function GoBackButton() {
    return (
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
            <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '500' }}>Go Back</Text>
        </TouchableOpacity>
    )
}
