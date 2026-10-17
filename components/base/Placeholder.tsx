import ActivityIndicator from '@/components/base/ActivityIndicator'
import Text from '@/components/base/Text'
import { COLORS } from '@/theme/colors'
import { HeaderHeightContext } from '@react-navigation/elements'
import { type ReactNode, useContext, useEffect, useState } from 'react'
import { Image, Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

export default function buildPlaceholder({
    isLoading,
    isError,
    hasData,
    emptyLabel,
    errorLabel,
    inList = false,
}: {
    isLoading: boolean
    isError: boolean
    hasData: boolean | undefined
    emptyLabel: string | React.ReactNode
    errorLabel: string | React.ReactNode
    // set when used as a list's ListEmptyComponent
    inList?: boolean
}) {
    if (isLoading) {
        return (
            <PlaceholderRoot inList={inList}>
                <LoadingIndicatorWithHint />
            </PlaceholderRoot>
        )
    }
    if (isError) {
        return (
            <PlaceholderRoot inList={inList}>
                <Text
                    style={{
                        fontSize: 16,
                        color: COLORS.dangerLighter,
                        fontWeight: 500,
                        textAlign: 'center',
                        maxWidth: 320,
                    }}
                    numberOfLines={10}
                >
                    {typeof errorLabel === 'string' ? <Text>{errorLabel}</Text> : errorLabel}
                </Text>
            </PlaceholderRoot>
        )
    }
    if (!hasData) {
        return (
            <PlaceholderRoot inList={inList}>
                <Image
                    source={require('@/assets/splash-icon.png')}
                    style={{ width: 88, height: 88, marginBottom: 12 }}
                    resizeMode="contain"
                    accessibilityIgnoresInvertColors={true}
                />
                <Text
                    style={{
                        fontSize: 16,
                        color: COLORS.text,
                        fontWeight: 500,
                        textAlign: 'center',
                        maxWidth: 320,
                    }}
                    numberOfLines={10}
                >
                    {typeof emptyLabel === 'string' ? <Text>{emptyLabel}</Text> : emptyLabel}
                </Text>
            </PlaceholderRoot>
        )
    }
    return undefined
}

// "Failed to fetch credentials (Network request failed)", or just the prefix without a message
export function buildErrorLabel(prefix: string, message?: string) {
    return message ? `${prefix} (${message})` : prefix
}

function LoadingIndicatorWithHint() {
    const [shouldShowHint, setShouldShowHint] = useState(false)

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            setShouldShowHint(true)
        }, 4000)
        return () => {
            clearTimeout(timeoutId)
        }
    }, [])

    return (
        <>
            <ActivityIndicator />
            {shouldShowHint ? (
                <Text
                    style={{
                        fontSize: 16,
                        color: COLORS.text,
                        fontWeight: 500,
                        textAlign: 'center',
                        maxWidth: 320,
                        marginTop: 16,
                    }}
                >
                    This could take a while...
                </Text>
            ) : null}
        </>
    )
}

function PlaceholderRoot({ children, inList }: { children: ReactNode; inList: boolean }) {
    const headerHeight = useContext(HeaderHeightContext) ?? 0
    // inside tabs this includes the tab bar
    const insets = useSafeAreaInsets()

    if (Platform.OS === 'android') {
        return (
            <View
                style={{
                    height: '100%',
                    justifyContent: 'center',
                    alignItems: 'center',
                    paddingBottom: 150,
                    paddingTop: 100,
                }}
            >
                {children}
            </View>
        )
    }

    // Center in the part of the screen that isn't covered by the (translucent) header and tab
    // bar. On its own the placeholder fills the screen under the header; in a list it starts
    // below the header but is still a full screen tall.
    return (
        <View
            style={{
                height: '100%',
                justifyContent: 'center',
                alignItems: 'center',
                paddingTop: inList ? 0 : headerHeight,
                paddingBottom: inList ? headerHeight + insets.bottom : insets.bottom,
            }}
        >
            {children}
        </View>
    )
}
