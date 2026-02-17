import { create } from 'zustand'

interface StoreState {
    currentClient: {
        browserId: string
        authToken: string
    } | null
}

export const useStore = create<StoreState>()((set, get) => ({
    currentClient: null,
}))
