import { COLORS } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import { Icon, Label, VectorIcon } from 'expo-router'
import { NativeTabs } from 'expo-router/unstable-native-tabs'

export default function TabsLayout() {
    return (
        <NativeTabs disableTransparentOnScrollEdge={true} tintColor={COLORS.info}>
            <NativeTabs.Trigger name="home">
                <Label>Home</Label>
                <Icon src={<VectorIcon family={Ionicons} name="rocket" />} />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="credentials">
                <Label>Credentials</Label>
                <Icon src={<VectorIcon family={Ionicons} name="key" />} />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="executions">
                <Label>Executions</Label>
                <Icon src={<VectorIcon family={Ionicons} name="play-circle" />} />
            </NativeTabs.Trigger>
            <NativeTabs.Trigger name="settings">
                <Label>Settings</Label>
                <Icon src={<VectorIcon family={Ionicons} name="settings" />} />
            </NativeTabs.Trigger>
        </NativeTabs>
    )
}
