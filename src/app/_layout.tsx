import { useLanguage, LanguageProvider } from '@/i18n';
import '@/global.css';
import { randomUUID } from 'expo-crypto';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { HeroUINativeProvider } from 'heroui-native/provider';
import { useEffect, useEffectEvent, useState } from 'react';
import { Alert } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Uniwind } from 'uniwind';
import { configured, login, logout } from '@/google';
import type { Book } from '@/ledger';
import {
  type Account,
  cachedAccount,
  readBook,
  remember,
  Session,
  useWallet,
} from '@/session';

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
  const { t } = useLanguage();
  const [profile, setProfile] = useState<Profile | null>(null);
  const showReadError = useEffectEvent(() => {
    Alert.alert(t('login.readFailed'), t('login.dataSafe'));
  });
  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const account = cachedAccount() ?? { id: randomUUID(), email: '' };
        remember(account);
        setProfile({ account, initial: readBook(account.id) });
      } catch {
        showReadError();
      }
    });
    return () => {
      active = false;
    };
  }, []);
  async function linkGoogle() {
    if (!configured) throw new Error(t('login.setupRequired'));
    const identity = await login();
    if (!identity || !profile) return;
    const account = { ...profile.account, email: identity.email, googleId: identity.id };
    remember(account);
    setProfile({ ...profile, account });
  }
  function signOut() {
    try {
      if (!profile) return;
      const account = { id: profile.account.id, email: '' };
      remember(account);
      setProfile({ ...profile, account });
      Uniwind.setTheme('system');
      void logout().catch(() => Alert.alert(t('login.locked'), t('login.googleSignOutFailed')));
    } catch {
      Alert.alert(t('login.signOutFailed'));
    }
  }
  if (!profile) return null;
  return (
    <Session key={profile.account.id} {...profile} signOut={signOut} linkGoogle={linkGoogle}>
      <Navigation />
    </Session>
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
