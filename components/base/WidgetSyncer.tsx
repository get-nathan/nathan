import { useSearchParams } from '@/lib/hooks'
import { ensureSession } from '@/lib/n8n/client'
import WidgetKitModule from '@/modules/widgetkit'
import { type Session, useStore } from '@/store/default'
import { type Connection, usePersistedStore } from '@/store/persisted'
import { useUser } from 'expo-superwall'
import { useEffect, useMemo, useRef } from 'react'

function toWidgetConnection(connection: Connection, session: Session) {
    return {
        id: connection.id,
        url: connection.url,
        email: connection.email,
        authToken: session.authToken,
        browserId: session.browserId,
    }
}

export function WidgetSyncer({ children }: { children: React.ReactNode }) {
    const { subscriptionStatus } = useUser()
    const connections = usePersistedStore((state) => state.connections)
    const currentConnection = usePersistedStore((state) => state.currentConnection)
    const switchConnection = usePersistedStore((state) => state.switchConnection)
    const { _widgetConnectionId } = useSearchParams<{ _widgetConnectionId?: string }>()

    useEffect(() => {
        if (_widgetConnectionId && _widgetConnectionId !== currentConnection?.id) {
            switchConnection({ connectionId: _widgetConnectionId })
        }
    }, [_widgetConnectionId, currentConnection?.id, switchConnection])

    useEffect(() => {
        if (subscriptionStatus.status === 'UNKNOWN') {
            return
        }
        WidgetKitModule.setIsSubscribed(__DEV__ || subscriptionStatus.status !== 'INACTIVE')
    }, [subscriptionStatus.status])

    // widgets reuse the app's sessions: whenever a connection gets a new session (a login, a
    // re-login after expiry, the refresh screen), hand it to the widgets
    useEffect(() => {
        return useStore.subscribe((state, prevState) => {
            const { connections } = usePersistedStore.getState()
            for (const [connectionId, session] of Object.entries(state.sessions)) {
                if (prevState.sessions[connectionId]?.authToken === session.authToken) continue
                const connection = connections.find((c) => c.id === connectionId)
                if (connection) {
                    WidgetKitModule.addConnection(toWidgetConnection(connection, session))
                }
            }
        })
    }, [])

    // `switchConnection` recreates the connections array on every call (including project
    // switches), so sync only when the set of connections actually changes
    const connectionsSignature = useMemo(
        () => connections.map((c) => `${c.id}|${c.url}|${c.email}`).join(','),
        [connections]
    )
    const syncedIdsRef = useRef<string[]>([])
    const syncRunRef = useRef(0)

    // biome-ignore lint/correctness/useExhaustiveDependencies: keyed on the signature on purpose
    useEffect(() => {
        const run = ++syncRunRef.current

        const ids = connections.map((c) => c.id)
        for (const id of syncedIdsRef.current) {
            if (!ids.includes(id)) WidgetKitModule.removeConnection(id)
        }
        syncedIdsRef.current = ids

        // Background syncs never ask for an MFA code. A connection without a session keeps the
        // token the widget already has, so one offline launch doesn't log the widgets out.
        Promise.all(
            connections.map((connection) =>
                ensureSession(connection, { prompt: false }).catch(() => null)
            )
        ).then(() => {
            // a newer sync started in the meantime
            if (run !== syncRunRef.current) return

            const { sessions } = useStore.getState()
            const ready = connections.filter((c) => sessions[c.id])
            const widgetConnections = ready.map((c) => toWidgetConnection(c, sessions[c.id]))
            if (ready.length === connections.length) {
                // also drops anything the widgets have that the app doesn't
                WidgetKitModule.setConnections(widgetConnections)
                return
            }
            for (const widgetConnection of widgetConnections) {
                WidgetKitModule.addConnection(widgetConnection)
            }
        })
    }, [connectionsSignature])

    return <>{children}</>
}
