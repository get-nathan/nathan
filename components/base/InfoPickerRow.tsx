import Text from '@/components/base/Text'
import { COLORS, withAlpha } from '@/theme/colors'
import type { Ionicons } from '@expo/vector-icons'
import { TouchableOpacity } from 'react-native'
import ContextMenu from 'react-native-context-menu-view'
import ActivityIndicator from './ActivityIndicator'
import InfoRow from './InfoRow'

export default function InfoPickerRow({
    label,
    description,
    icon,
    options,
    displayValue,
    onSelect,
    backgroundColor,
    alignItems = 'center',
    isLoading = false,
    isLight = false,
    borderTop = true,
    borderBottom = true,
    tint,
}: {
    label: string
    description?: string
    icon?: keyof typeof Ionicons.glyphMap
    displayValue: string | number
    options: {
        title: string
        value: string | number | boolean
        systemIcon?: string
        disabled?: boolean
    }[]
    onSelect: (value: string | number | boolean) => void
    backgroundColor?: string
    alignItems?: 'center' | 'flex-start'
    isLoading?: boolean
    isLight?: boolean
    borderTop?: boolean
    borderBottom?: boolean
    // colors the chip to flag the current value (e.g. green when a workflow is active)
    tint?: string
}) {
    return (
        <InfoRow
            label={label}
            description={description}
            icon={icon}
            value={
                isLoading ? (
                    <ActivityIndicator sm={true} />
                ) : (
                    <ContextMenu
                        dropdownMenuMode={true}
                        actions={options.map((option) => ({
                            title: option.title,
                            systemIcon: option.systemIcon,
                            disabled: option.disabled,
                        }))}
                        onPress={(e) => {
                            const selectedOption = options.find(
                                (option) => option.title === e.nativeEvent.name
                            )
                            if (selectedOption) {
                                onSelect(selectedOption.value)
                            }
                        }}
                    >
                        <ActionChip isLight={isLight} tint={tint}>
                            <Text
                                style={{
                                    fontSize: 14,
                                    color: tint ?? COLORS.text,
                                    fontWeight: tint ? '600' : undefined,
                                }}
                            >
                                {displayValue}
                            </Text>
                        </ActionChip>
                    </ContextMenu>
                )
            }
            backgroundColor={backgroundColor}
            alignItems={alignItems}
            isLight={isLight}
            borderTop={borderTop}
            borderBottom={borderBottom}
        />
    )
}

function ActionChip({
    children,
    isLight = false,
    tint,
    onPress,
}: { children: React.ReactNode; isLight?: boolean; tint?: string; onPress?: () => void }) {
    return (
        <TouchableOpacity
            style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                borderRadius: 16,
                paddingHorizontal: 12,
                paddingVertical: 8,
                backgroundColor: tint
                    ? withAlpha(tint, 0.14)
                    : isLight
                      ? COLORS.hr
                      : COLORS.bgLevel2,
                borderWidth: 0.8,
                borderColor: withAlpha(tint ?? COLORS.info, tint ? 0.35 : 0.1),
            }}
            onPress={onPress}
        >
            {children}
        </TouchableOpacity>
    )
}
