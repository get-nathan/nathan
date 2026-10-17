import { create } from 'zustand'

export interface Session {
    browserId: string
    authToken: string
}

interface StoreState {
    // n8n sessions keyed by connection id, so each instance keeps its own login
    sessions: Record<string, Session>
    setSession: (connectionId: string, session: Session) => void
    clearSession: (connectionId: string) => void
}

export const useStore = create<StoreState>()((set) => ({
    sessions: {},
    setSession: (connectionId, session) => {
        set((state) => ({ sessions: { ...state.sessions, [connectionId]: session } }))
    },
    clearSession: (connectionId) => {
        set((state) => {
            const { [connectionId]: _removed, ...sessions } = state.sessions
            return { sessions }
        })
    },
}))
