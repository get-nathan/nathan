import 'expo-router/entry'
import * as Notifications from 'expo-notifications'
import * as SplashScreen from 'expo-splash-screen'
import { setBackgroundColorAsync } from 'expo-system-ui'
import { Platform, Text, TextInput } from 'react-native'

Text.defaultProps = Text.defaultProps || {}
Text.defaultProps.allowFontScaling = false

TextInput.defaultProps = TextInput.defaultProps || {}
TextInput.defaultProps.autoCapitalize = 'none'
TextInput.defaultProps.autoComplete = 'off'
TextInput.defaultProps.autoCorrect = false

SplashScreen.preventAutoHideAsync()
SplashScreen.setOptions({
    duration: 500,
    fade: true,
})

if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('com.n8n.mobile', {
        name: 'N8N Notifications',
        importance: Notifications.AndroidImportance.MAX,
        bypassDnd: true,
    })
}

try {
    setBackgroundColorAsync('#12181F') // setting it in app.json does not seem to have an effect
        .catch((error) => console.error(error))
} catch (error) {
    console.error(error)
}
