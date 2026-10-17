module.exports = (api) => {
    api.cache(true)
    return {
        presets: ['babel-preset-expo'],
        plugins: [
            [
                'react-native-boost/plugin',
                {
                    optimizations: {
                        view: false,
                    },
                },
            ],
            'hot-updater/babel-plugin',
        ],
        env: {
            production: {
                // keep logs (and Sentry's console breadcrumbs) out of release builds
                plugins: [['transform-remove-console', { exclude: ['error', 'warn'] }]],
            },
        },
    }
}
