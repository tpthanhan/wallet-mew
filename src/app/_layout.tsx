import { disableCapture } from '@/banking/inbox';
import { useLanguage, LanguageProvider, languages } from '@/i18n';
import '@/global.css';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { HeroUINativeProvider } from 'heroui-native/provider';
import { useEffect, useEffectEvent, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Uniwind } from 'uniwind';
import { Mew } from '@/features/mew';
import { configured, login, logout } from '@/google';
import type { Book } from '@/ledger';
import {
  type Account,
  cachedAccount,
  readBook,
  remember,
  Session,
  usePalette,
  useWallet,
} from '@/session';
import { Action } from '@/ui';

void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 300 });
function Navigation() {
  const { dark, book, c } = useWallet();
  useEffect(() => {
    Uniwind.setTheme(book.theme);
  }, [book.theme]);
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="add"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
    </ThemeProvider>
  );
}
interface Profile {
  account: Account;
  initial: Book;
}
function Gate() {
  const { t, language, selectLanguage } = useLanguage();
  const { c } = usePalette();
  const [profile, setProfile] = useState<Profile | null>(null);
  const showReadError = useEffectEvent(() => {
    Alert.alert(t('login.readFailed'), t('login.dataSafe'));
  });
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const account = cachedAccount();
        if (account) setProfile({ account, initial: readBook(account.id) });
      } catch {
        showReadError();
      } finally {
        setBusy(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);
  async function connect() {
    setBusy(true);
    try {
      const account = await login();
      if (account) {
        const initial = readBook(account.id);
        remember(account);
        setProfile({ account, initial });
      }
    } catch {
      Alert.alert(t('login.failed'), t('login.checkConfig'));
    } finally {
      setBusy(false);
    }
  }
  function signOut() {
    try {
      disableCapture();
      remember(null);
      setProfile(null);
      Uniwind.setTheme('system');
      void logout().catch(() => Alert.alert(t('login.locked'), t('login.googleSignOutFailed')));
    } catch {
      Alert.alert(t('login.signOutFailed'));
    }
  }
  if (profile)
    return (
      <Session key={profile.account.id} {...profile} signOut={signOut}>
        <Navigation />
      </Session>
    );
  return (
    <ScrollView
      style={{ backgroundColor: c.bg }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 26 }}
    >
      <Animated.View
        entering={FadeInDown.duration(420)}
        style={{ gap: 20, width: '100%', maxWidth: 450, alignSelf: 'center' }}
      >
        <View
          style={{
            backgroundColor: c.hero,
            borderRadius: 38,
            alignItems: 'center',
            paddingVertical: 36,
          }}
        >
          <Mew size={164} />
        </View>
        <Text style={{ fontFamily: 'InterBold', fontSize: 32, color: c.ink, letterSpacing: -1.4 }}>
          Wallet Mew
        </Text>
        <Text style={{ fontFamily: 'Inter', fontSize: 16, lineHeight: 25, color: c.muted }}>
          {t('login.intro')}
        </Text>
        <Action
          title={busy ? t('login.connecting') : t('login.continue')}
          disabled={busy || !configured}
          onPress={connect}
        />
        <Action
          soft
          disabled={busy}
          title={languages[language === 'vi' ? 'en' : 'vi']}
          onPress={() => selectLanguage(language === 'vi' ? 'en' : 'vi')}
        />
        {!configured && (
          <Text style={{ fontFamily: 'Inter', color: c.danger }}>{t('login.setupRequired')}</Text>
        )}
      </Animated.View>
    </ScrollView>
  );
}
export default function Layout() {
  const [ready, error] = useFonts({
    Inter: require('../../assets/fonts/Inter/static/Inter_18pt-Regular.ttf'),
    InterBold: require('../../assets/fonts/Inter/static/Inter_18pt-Bold.ttf'),
  });
  useEffect(() => {
    if (ready || error) void SplashScreen.hideAsync();
  }, [ready, error]);
  if (error) throw error;
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <LanguageProvider>
          <Gate />
        </LanguageProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}
