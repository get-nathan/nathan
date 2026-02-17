import { fetchUser } from '@/api/queries/general'
import { fetchProject, fetchProjects } from '@/api/queries/project'
import Text from '@/components/base/Text'
import { MfaCancelledError, loginWithMfaPrompt } from '@/lib/auth'
import { invalidateCurrentConnection, queryClient } from '@/lib/query'
import { useStore } from '@/store/default'
import { usePersistedStore } from '@/store/persisted'
import { COLORS } from '@/theme/colors'
import { Ionicons } from '@expo/vector-icons'
import { useMutation } from '@tanstack/react-query'
import { router, useNavigation } from 'expo-router'
import { usePlacement } from 'expo-superwall'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Alert, Button, Image, Platform, TextInput, TouchableOpacity, View } from 'react-native'
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller'
import Animated, { FadeInDown, FadeOutUp, Layout } from 'react-native-reanimated'

// remove trailing slashes from url
const sanitizeUrl = (url: string) => {
    return url.replace(/\/+$/, '')
}

const CLOUD_DOMAIN_FRAGMENT = '.app.n8n.cloud'

const isCloudInstanceUrl = (url: string) => {
    return sanitizeUrl(url).toLowerCase().includes(CLOUD_DOMAIN_FRAGMENT)
}

export default function LoginScreen() {
    const navigation = useNavigation()
    const { registerPlacement } = usePlacement()

    const connections = usePersistedStore((state) => state.connections)
    const addConnection = usePersistedStore((state) => state.addConnection)
    const switchConnection = usePersistedStore((state) => state.switchConnection)

    const urlFieldRef = useRef<TextInput>(null)

    const urlRef = useRef<string>('')
    const emailRef = useRef<string>('')
    const passwordRef = useRef<string>('')

    const [isModal, setIsModal] = useState(false)
    const [isCloud, setIsCloud] = useState<boolean | undefined>(undefined)

    const SelectionCard = useCallback(
        ({
            title,
            description,
            borderColor,
            backgroundColor,
            onPress,
            delayMs = 0,
        }: {
            title: string
            description: string
            borderColor: string
            backgroundColor: string
            onPress: () => void
            delayMs?: number
        }) => {
            return (
                <Animated.View
                    entering={FadeInDown.delay(delayMs)}
                    exiting={FadeOutUp}
                    layout={Layout.springify().damping(16).stiffness(180)}
                >
                    <TouchableOpacity
                        activeOpacity={0.9}
                        onPress={onPress}
                        style={{
                            backgroundColor,
                            borderRadius: 12,
                            paddingVertical: 16,
                            paddingHorizontal: 16,
                            borderWidth: 1,
                            borderColor,
                            borderStyle: 'solid',
                        }}
                    >
                        <Text
                            style={{
                                color: COLORS.text,
                                fontSize: 17,
                                fontWeight: 700,
                                marginBottom: 4,
                            }}
                        >
                            {title}
                        </Text>
                        <Text
                            full={true}
                            style={{
                                color: COLORS.text,
                                fontSize: 14,
                                fontWeight: 500,
                            }}
                        >
                            {description}
                        </Text>
                    </TouchableOpacity>
                </Animated.View>
            )
        },
        []
    )

    const showCloseButton = useMemo(() => {
        return Platform.OS === 'android' && isModal
    }, [isModal])

    const validateAuth = useCallback(
        async ({ url, email, password }: { url: string; email: string; password: string }) => {
            try {
                console.log('[validateAuth] url', url)
                console.log('[validateAuth] email', email)
                console.log('[validateAuth] password', password)

                const { browserId, n8nAuthValue, userId } = await loginWithMfaPrompt(
                    url,
                    email,
                    password
                )

                // get instance id to build unique userId-instanceId key
                const settingsRes = await fetch(`${url}/rest/settings`, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json, text/plain, */*',
                        'Content-Type': 'application/json',
                        'User-Agent':
                            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
                        'browser-id': browserId,
                    },
                })

                if (!settingsRes.ok) {
                    throw new Error('Invalid credentials')
                }

                const settingsData = await settingsRes.json()
                console.log('[validateAuth] settingsData', JSON.stringify(settingsData, null, 2))

                return {
                    browserId,
                    n8nAuthValue,
                    userId,
                    instanceId: settingsData.data.instanceId,
                }
            } catch (error) {
                console.error('[validateAuth] error', error)

                if (error instanceof MfaCancelledError) {
                    // User cancelled MFA, don't show error
                    return undefined
                }

                throw error
            }
        },
        []
    )

    const loginMutation = useMutation({
        mutationFn: async () => {
            if (isCloud === undefined) {
                // pleasing the compiler
                throw new Error('isCloud is undefined')
            }

            const url = urlRef.current.trim() || ''
            const email = emailRef.current.trim() || ''
            const password = passwordRef.current.trim() || ''

            if (!url) {
                throw new Error('Please enter an URL')
            }

            if (!email || !password) {
                throw new Error('Please enter an email and password')
            }

            const sanitizedUrl = sanitizeUrl(url)
            const urlLooksLikeCloud = isCloudInstanceUrl(sanitizedUrl)

            if (isCloud && !urlLooksLikeCloud) {
                throw new Error('URL_REQUIRES_SELF_HOSTED_MODE')
            }

            if (!isCloud && urlLooksLikeCloud) {
                throw new Error('URL_REQUIRES_CLOUD_MODE')
            }

            console.log('[handleLogin] sanitizedUrl', sanitizedUrl)

            const validatedAuth = await validateAuth({ url: sanitizedUrl, email, password })

            console.log('[handleLogin] validatedAuth', validatedAuth)

            if (!validatedAuth || !validatedAuth.n8nAuthValue || !validatedAuth.browserId) {
                throw new Error('Invalid response from N8N')
            }

            if (!validatedAuth.userId) {
                throw new Error('Could not get user ID')
            }

            if (connections.find((c) => c.id === validatedAuth.userId)) {
                throw new Error('You are already connected to this instance')
            }

            usePersistedStore.setState({
                connections: [],
                currentConnection: null,
            })

            addConnection({
                id: validatedAuth.userId,
                url: sanitizedUrl,
                email,
                password,
                currentProjectId: null,
                isCloud,
            })

            await invalidateCurrentConnection()

            switchConnection({ connectionId: validatedAuth.userId })

            useStore.setState({
                currentClient: {
                    browserId: validatedAuth.browserId,
                    authToken: validatedAuth.n8nAuthValue,
                },
            })

            const projectsRes = await fetchProjects()

            console.log('[handleLogin] projectsRes', JSON.stringify(projectsRes, null, 2))

            await queryClient.prefetchQuery({
                queryKey: ['projects'],
                queryFn: () => projectsRes,
            })

            const firstProject = projectsRes.find((project) => project.type === 'personal')

            if (!firstProject) {
                throw new Error('Could not get first project')
            }

            await queryClient.prefetchQuery({
                queryKey: ['users', validatedAuth.userId],
                queryFn: async () => await fetchUser(),
            })

            await queryClient.prefetchQuery({
                queryKey: ['projects', firstProject.id],
                queryFn: async () => await fetchProject(firstProject.id),
            })

            usePersistedStore.setState((state) => ({
                connections: state.connections.map((connection) => ({
                    ...connection,
                    currentProjectId:
                        connection.id === validatedAuth.userId
                            ? firstProject.id
                            : connection.currentProjectId,
                })),
                currentConnection: {
                    ...state.currentConnection!,
                    currentProjectId: firstProject.id,
                },
            }))

            return { success: true }
        },
        onSuccess: () => {
            if (connections.length === 1) {
                registerPlacement({
                    placement: 'SuccessfulLogin',
                }).catch(() => null)
            }

            router.dismissTo('/')
        },
        onError: (error: Error) => {
            console.error('[handleLogin] error', error)

            if (error.message === 'URL_REQUIRES_SELF_HOSTED_MODE') {
                Alert.alert(
                    'Invalid Cloud URL',
                    `Cloud URLs must contain "${CLOUD_DOMAIN_FRAGMENT}". Switch to Self Hosted for this URL?`,
                    [
                        { text: 'Keep Cloud', style: 'cancel' },
                        { text: 'Switch to Self Hosted', onPress: () => setIsCloud(false) },
                    ]
                )

                return
            }

            if (error.message === 'URL_REQUIRES_CLOUD_MODE') {
                Alert.alert(
                    'Invalid Self Hosted URL',
                    `This URL looks like n8n Cloud because it contains "${CLOUD_DOMAIN_FRAGMENT}". Switch to Cloud?`,
                    [
                        { text: 'Keep Self Hosted', style: 'cancel' },
                        { text: 'Switch to Cloud', onPress: () => setIsCloud(true) },
                    ]
                )

                return
            }

            Alert.alert('Error', error.message || 'Could not connect to N8N')
        },
    })

    const handleLogin = useCallback(() => {
        loginMutation.mutate()
    }, [loginMutation])

    // biome-ignore lint/correctness/useExhaustiveDependencies: <explanation>
    useEffect(() => {
        setIsModal(connections.length > 0)
    }, [])

    useLayoutEffect(() => {
        navigation.setOptions({
            gestureEnabled: isModal,
            // animation: isModal ? undefined : 'none',
        })
    }, [navigation, isModal])

    return (
        <KeyboardAwareScrollView
            bottomOffset={20}
            extraKeyboardSpace={70}
            keyboardShouldPersistTaps="handled"
            style={{
                flex: 1,
                backgroundColor: COLORS.bgApp,
            }}
            contentContainerStyle={{
                flexGrow: 1,
                paddingTop: isModal ? 60 : 120,
                paddingBottom: 280,
            }}
            showsVerticalScrollIndicator={false}
        >
            {showCloseButton && (
                <TouchableOpacity
                    style={{
                        position: 'absolute',
                        top: -50, // to negate the paddingTop
                        right: 30,
                        backgroundColor: '#ffffff28',
                        justifyContent: 'center',
                        alignItems: 'center',
                        borderRadius: 16,
                        height: 32,
                        width: 32,
                    }}
                    onPress={() => router.back()}
                >
                    <Ionicons name="close" size={20} color={COLORS.text} />
                </TouchableOpacity>
            )}

            <View
                style={{
                    flexGrow: 1,
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignSelf: 'center',
                    gap: 48,
                    maxWidth: 320,
                    width: '100%',
                }}
            >
                <View style={{ flexDirection: 'column', alignItems: 'center' }}>
                    <Image
                        source={require('../../assets/icon.png')}
                        style={{
                            width: 250,
                            height: 250,
                            // extra
                            marginBottom: 24,
                            borderRadius: 12,
                        }}
                        resizeMode="contain"
                    />
                    <Text
                        style={{
                            fontSize: 18,
                            fontWeight: 700,
                            textAlign: 'center',
                            color: COLORS.text,
                        }}
                    >
                        {isModal ? 'Add Connection' : 'Welcome to Nathan'}
                    </Text>
                    <Text
                        style={{
                            fontSize: 15,
                            fontWeight: 400,
                            textAlign: 'center',
                            color: COLORS.warningLighter,
                        }}
                    >
                        {isModal
                            ? 'Add the details for a new connection!'
                            : 'Add an account to get started!'}
                    </Text>
                </View>

                {isCloud === undefined ? (
                    <Animated.View
                        key="cards"
                        style={{ flexDirection: 'column', gap: 12 }}
                        layout={Layout.springify().damping(16).stiffness(180)}
                    >
                        <SelectionCard
                            title="Cloud"
                            description="Use n8n Cloud; just sign in to your hosted account"
                            onPress={() => setIsCloud(true)}
                            delayMs={50}
                            borderColor={COLORS.danger}
                            backgroundColor={COLORS.danger
                                .replace('rgb', 'rgba')
                                .replace(')', ', 0.4)')}
                        />
                        <SelectionCard
                            title="Self Hosted"
                            description="Connect to your own n8n instance via URL and credentials"
                            onPress={() => setIsCloud(false)}
                            delayMs={150}
                            borderColor={COLORS.info}
                            backgroundColor={COLORS.info
                                .replace('rgb', 'rgba')
                                .replace(')', ', 0.4)')}
                        />
                    </Animated.View>
                ) : (
                    <Animated.View
                        key="fields"
                        style={{ flexDirection: 'column', gap: 20 }}
                        entering={FadeInDown.delay(75)}
                        layout={Layout.springify().damping(16).stiffness(180)}
                    >
                        <View style={{ flexDirection: 'column', gap: 4 }}>
                            <Text style={{ color: COLORS.text }}>URL</Text>
                            <TextInput
                                ref={urlFieldRef}
                                style={{
                                    height: 48,
                                    paddingHorizontal: 16,
                                    borderRadius: 8,
                                    backgroundColor: COLORS.bgLevel1,
                                    color: COLORS.infoLighter,
                                    fontSize: 16,
                                    borderWidth: 1,
                                    borderColor: COLORS.hr,
                                    borderStyle: 'solid',
                                }}
                                placeholder={
                                    isCloud ? 'https://NAME.app.n8n.cloud' : 'Your N8N Instance URL'
                                }
                                placeholderTextColor={COLORS.textMuted}
                                onChangeText={(text) => {
                                    urlRef.current = text
                                }}
                                returnKeyLabel="Next"
                                returnKeyType="next"
                                autoCapitalize="none"
                                autoComplete="off"
                                autoCorrect={false}
                                keyboardAppearance="dark"
                                importantForAutofill="no"
                            />
                        </View>
                        <View style={{ flexDirection: 'column', gap: 4 }}>
                            <Text style={{ color: COLORS.text }}>Email</Text>
                            <TextInput
                                style={{
                                    height: 48,
                                    paddingHorizontal: 16,
                                    borderRadius: 8,
                                    backgroundColor: COLORS.bgLevel1,
                                    color: COLORS.infoLighter,
                                    fontSize: 16,
                                    borderWidth: 1,
                                    borderColor: COLORS.hr,
                                    borderStyle: 'solid',
                                }}
                                placeholder="Enter an email"
                                placeholderTextColor={COLORS.textMuted}
                                onChangeText={(text) => {
                                    emailRef.current = text
                                }}
                                returnKeyLabel="Next"
                                returnKeyType="next"
                                autoCapitalize="none"
                                autoComplete="off"
                                autoCorrect={false}
                                keyboardAppearance="dark"
                                importantForAutofill="no"
                            />
                        </View>
                        <View style={{ flexDirection: 'column', gap: 4 }}>
                            <Text style={{ color: COLORS.text }}>Password</Text>
                            <TextInput
                                style={{
                                    height: 48,
                                    paddingHorizontal: 16,
                                    borderRadius: 8,
                                    backgroundColor: COLORS.bgLevel1,
                                    color: COLORS.infoLighter,
                                    fontSize: 16,
                                    borderWidth: 1,
                                    borderColor: COLORS.hr,
                                    borderStyle: 'solid',
                                }}
                                placeholder="Enter a password"
                                placeholderTextColor={COLORS.textMuted}
                                onChangeText={(text) => {
                                    passwordRef.current = text
                                }}
                                returnKeyLabel="Connect"
                                returnKeyType="go"
                                onSubmitEditing={handleLogin}
                                autoCapitalize="none"
                                autoComplete="off"
                                autoCorrect={false}
                                keyboardAppearance="dark"
                                importantForAutofill="no"
                                secureTextEntry={true}
                            />
                        </View>
                        <View style={{ marginTop: 10 }}>
                            <Button
                                title={loginMutation.isPending ? 'Connecting...' : 'Connect'}
                                onPress={handleLogin}
                                disabled={loginMutation.isPending}
                                color={Platform.OS === 'ios' ? COLORS.infoLighter : COLORS.info}
                            />
                        </View>
                    </Animated.View>
                )}
            </View>
        </KeyboardAwareScrollView>
    )
}
