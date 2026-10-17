import * as Notifications from 'expo-notifications'
import { router, useFocusEffect, useGlobalSearchParams } from 'expo-router'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Platform } from 'react-native'
import {
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withTiming,
} from 'react-native-reanimated'

export function useSearchParams<T extends Record<string, string>>() {
    //! `useLocalSearchParams` only works on the initial render (when going to /home)
    //! so we have to update this manually using GlobalSearchParams
    //! if we use GlobalSearchParams directly, it will clear the params mid way through the navigation
    //! (when going from vector/home to vector/records or from records to [recordId] to another page for example, it shows the loading state while the navigation is still happening
    //! or worse, it removes the param making it undefined until you navigate back, making the screen load every time you go back)
    const globalSearchParams = useGlobalSearchParams<T>()

    const [_searchParams, _setSearchParams] = useState<T>({} as unknown as T)

    useFocusEffect(
        useCallback(() => {
            if (globalSearchParams === undefined) return
            // console.log('useSearchParams [mount]', globalSearchParams)
            _setSearchParams(globalSearchParams)
        }, [globalSearchParams])
    )

    return _searchParams
}

export function useNotificationHandler() {
    const notificationTapListener = useRef<Notifications.EventSubscription | null>(null)

    useEffect(() => {
        Notifications.setNotificationHandler({
            handleNotification: async () => ({
                shouldPlaySound: Platform.OS === 'android',
                shouldSetBadge: false,
                shouldShowBanner: true,
                shouldShowList: true,
            }),
        })

        notificationTapListener.current = Notifications.addNotificationResponseReceivedListener(
            (response) => {
                router.replace('/home')
            }
        )
        return () => {
            if (notificationTapListener.current) {
                notificationTapListener.current.remove()
            }
        }
    }, [])
}

export function useFlashlistProps(placeholder?: React.ReactNode) {
    const isAndroid = useMemo(() => Platform.OS === 'android', [])

    if (isAndroid) {
        return {
            overrideProps: undefined,
        }
    }

    return {
        overrideProps: placeholder
            ? {
                  contentContainerStyle: {
                      flex: 1,
                  },
              }
            : undefined,
    }
}

const HOME_EMPTY_LABEL_DELAY_MS = 1000
const HOME_EMPTY_LABEL_AVAILABLE_AT = Date.now() + HOME_EMPTY_LABEL_DELAY_MS
let hasHomeEmptyLabelDelayElapsed = false

export function useElapsedTimeout() {
    const [canShowHomeEmptyLabel, setCanShowHomeEmptyLabel] = useState(
        hasHomeEmptyLabelDelayElapsed || Date.now() >= HOME_EMPTY_LABEL_AVAILABLE_AT
    )

    useEffect(() => {
        if (hasHomeEmptyLabelDelayElapsed) {
            return
        }

        const remainingTime = HOME_EMPTY_LABEL_AVAILABLE_AT - Date.now()
        if (remainingTime <= 0) {
            hasHomeEmptyLabelDelayElapsed = true
            setCanShowHomeEmptyLabel(true)
            return
        }

        const timeoutId = setTimeout(() => {
            hasHomeEmptyLabelDelayElapsed = true
            setCanShowHomeEmptyLabel(true)
        }, remainingTime)

        return () => {
            clearTimeout(timeoutId)
        }
    }, [])

    return canShowHomeEmptyLabel
}

/** Shrinks a card slightly while it's pressed. Spread the handlers on the Pressable(s) inside. */
export function usePressScale() {
    const reduceMotion = useReducedMotion()
    const scale = useSharedValue(1)

    const onPressIn = useCallback(() => {
        if (reduceMotion) return
        scale.value = withTiming(0.96, { duration: 120, easing: Easing.out(Easing.quad) })
    }, [scale, reduceMotion])

    const onPressOut = useCallback(() => {
        scale.value = withTiming(1, { duration: 160, easing: Easing.out(Easing.quad) })
    }, [scale])

    const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

    return { animatedStyle, onPressIn, onPressOut }
}
