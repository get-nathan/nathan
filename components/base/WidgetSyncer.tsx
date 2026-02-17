import { loginWithMfaPrompt } from '@/lib/auth'
import { useSearchParams } from '@/lib/hooks'
import { queryClient } from '@/lib/query'
import WidgetKitModule from '@/modules/widgetkit'
import { usePersistedStore } from '@/store/persisted'
import { useUser } from 'expo-superwall'
import { useEffect, useRef } from 'react'

export function WidgetSyncer({ children }: { children: React.ReactNode }) {
    const { subscriptionStatus } = useUser()
    const connections = usePersistedStore((state) => state.connections)
    const currentConnection = usePersistedStore((state) => state.currentConnection)
    const switchConnection = usePersistedStore((state) => state.switchConnection)
    const { _widgetConnectionId } = useSearchParams<{ _widgetConnectionId?: string }>()
    const tokenCacheRef = useRef<Record<string, string>>({})

    useEffect(() => {
        if (_widgetConnectionId && _widgetConnectionId !== currentConnection?.id) {
            switchConnection({ connectionId: _widgetConnectionId })
            queryClient.resetQueries()
        }
    }, [_widgetConnectionId, currentConnection?.id, switchConnection])

    useEffect(() => {
        if (subscriptionStatus.status === 'UNKNOWN') {
            return
        }
        WidgetKitModule.setIsSubscribed(__DEV__ || subscriptionStatus.status !== 'INACTIVE')
    }, [subscriptionStatus.status])

    useEffect(() => {
        async function syncAllTokens() {
            const widgetConnections = await Promise.all(
                connections.map(async (c) => {
                    try {
                        const { n8nAuthValue, browserId } = await loginWithMfaPrompt(
                            c.url,
                            c.email,
                            c.password
                        )
                        tokenCacheRef.current[c.id] = n8nAuthValue
                        return { id: c.id, url: c.url, email: c.email, authToken: n8nAuthValue, browserId }
                    } catch {
                        const cached = tokenCacheRef.current[c.id]
                        return { id: c.id, url: c.url, email: c.email, authToken: cached ?? '', browserId: '' }
                    }
                })
            )
            WidgetKitModule.setConnections(widgetConnections)
        }
        syncAllTokens()
    }, [connections])

    return <>{children}</>
}
