import { NativeModule, requireNativeModule } from 'expo'
import type { Connection } from './WidgetKit.types'

declare class WidgetKitModule extends NativeModule {
    setConnections(connections: Connection[]): void
    addConnection(connection: Connection): void
    removeConnection(id: string): void
    setIsSubscribed(isSubscribed: boolean): void
    clearAllConnections(): void
}

export default requireNativeModule<WidgetKitModule>('NathanWidgetKit')
