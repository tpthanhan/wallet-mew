import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const ios = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
  const plugins = [
    ...(config.plugins ?? []),
    './plugins/withShortAndroidPaths',
    './plugins/withBankIntent',
  ];
  if (ios)
    plugins.push([
      '@react-native-google-signin/google-signin',
      {
        iosUrlScheme: ios.split('.').reverse().join('.'),
      },
    ]);
  return {
    ...config,
    name: config.name ?? 'Wallet Mew',
    slug: config.slug ?? 'wallet-mew',
    android: { ...config.android, package: 'com.tpthanhan.walletmew', allowBackup: false },
    ios: { ...config.ios, bundleIdentifier: 'com.tpthanhan.walletmew' },
    plugins,
  };
};
