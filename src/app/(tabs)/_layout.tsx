import { useLanguage } from '@/i18n';
import { Tabs, router } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from 'react-native-reanimated';
import { useWallet } from '@/session';
import { Icon } from '@/ui';
const tabs = [
  ['index', 'tabs.overview', 'home'],
  ['wallets', 'tabs.accounts', 'wallet'],
  ['create', 'tabs.add', 'plus'],
  ['report', 'tabs.reports', 'chart'],
  ['assistant', 'tabs.assistant', 'ai'],
  ['inbox', 'bank.title', 'account'],
] as const;
export default function Navigation() {
  const { t } = useLanguage();
  const { c } = useWallet();
  const { bottom } = useSafeAreaInsets();
  const reduced = useReducedMotion();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: reduced ? 'none' : 'fade',
        tabBarActiveTintColor: c.mint,
        tabBarInactiveTintColor: c.muted,
        tabBarLabelStyle: { fontFamily: 'InterBold', fontSize: 10 },
        tabBarStyle: {
          height: 66 + bottom,
          paddingTop: 7,
          backgroundColor: c.bg,
          borderTopColor: c.line,
        },
        tabBarHideOnKeyboard: true,
        sceneStyle: { backgroundColor: c.bg },
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          listeners={
            name === 'create'
              ? {
                  tabPress: (event) => {
                    event.preventDefault();
                    router.push('/add');
                  },
                }
              : undefined
          }
          options={{
            title: t(title),
            tabBarShowLabel: name !== 'create',
            tabBarIcon: ({ focused }) =>
              name === 'create' ? (
                <View
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 27,
                    backgroundColor: c.mint,
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: -19,
                  }}
                >
                  <Icon name="plus" color={c.onMint} size={29} />
                </View>
              ) : (
                <Icon name={icon} color={focused ? c.mint : c.muted} />
              ),
          }}
        />
      ))}
    </Tabs>
  );
}
