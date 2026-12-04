// Expo app settings. This is a .js file (not app.json) so it can read the
// Google Maps key from your .env file instead of putting it in Git.
// Development builds get their own name and package, so they can be
// installed next to the real app from Google Play.
const IS_DEV = process.env.APP_VARIANT === 'development';

module.exports = {
  expo: {
    name: IS_DEV ? 'SafeTag (Dev)' : 'SafeTag',
    slug: 'safetag',
    scheme: 'safetag',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    android: {
      package: IS_DEV ? 'com.safetag.app.dev' : 'com.safetag.app',
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
    },
    ios: {
      supportsTablet: true,
    },
    plugins: [
      'expo-router',
      'expo-secure-store',
      [
        'expo-notifications',
        {
          color: '#1240e0',
        },
      ],
      [
        'react-native-maps',
        {
          // Only needed for your own Android builds (Phase 5).
          // Expo Go already includes a key, so you can leave it empty for now.
          androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY,
        },
      ],
    ],
    extra: {
      eas: {
        // Needed for push notifications. Created by `npx eas-cli@latest init`
        // (see README); put it in .env as EAS_PROJECT_ID.
        projectId: process.env.EAS_PROJECT_ID || undefined,
      },
    },
  },
};
