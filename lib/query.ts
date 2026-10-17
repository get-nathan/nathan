import { MfaCancelledError, MfaRequiredError } from '@/lib/auth'
import { usePersistedStore } from '@/store/persisted'
import { QueryClient } from '@tanstack/react-query'
import ms from 'ms'

// Query keys start with the id of the connection they belong to (`[connectionId, ...]`),
// so instances never read each other's cached data.
export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            gcTime: ms('24h'),
            staleTime: ms('1m'),
            networkMode: 'offlineFirst',
            // default is 3; retrying an MFA failure would only ask for the code again
            retry: (failureCount, error) =>
                !(error instanceof MfaRequiredError || error instanceof MfaCancelledError) &&
                failureCount < 2,
        },
    },
})

usePersistedStore.subscribe((state, prevState) => {
    // requests go to whichever connection is current when they run, so stop the previous
    // connection's fetches (and their retries) before they hit the new one. Queries that pass
    // their connection explicitly mark it with `meta.targetsConnection` and keep running.
    const prevConnectionId = prevState.currentConnection?.id
    if (prevConnectionId && prevConnectionId !== state.currentConnection?.id) {
        queryClient.cancelQueries({
            queryKey: [prevConnectionId],
            predicate: (query) => !query.meta?.targetsConnection,
        })
    }

    // drop the cache of removed connections
    for (const connection of prevState.connections) {
        if (!state.connections.some((c) => c.id === connection.id)) {
            queryClient.removeQueries({ queryKey: [connection.id] })
        }
    }
})
