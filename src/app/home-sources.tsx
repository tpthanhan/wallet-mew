import { useLanguage } from '@/i18n';
import { router } from 'expo-router';
import { Switch } from 'heroui-native/switch';
import { View } from 'react-native';
import { kinds } from '@/features/finance';
import { useWallet } from '@/session';
import { Action, closePage, Page, Rise, Row, T } from '@/ui';
export default function Visibility() {
  const { t } = useLanguage();
  const { book, c, save } = useWallet();
  return (
    <Page back title={t('accounts.visibility')}>
      <Rise>
        <T color={c.muted}>{t('accounts.visibilityHint')}</T>
        <View>
          {book.sources.map((s) => (
            <Row
              key={s.id}
              title={s.name}
              sub={t(kinds[s.kind])}
              icon={s.kind}
              right={
                <Switch
                  accessibilityLabel={s.name}
                  isSelected={!book.hidden.includes(s.id)}
                  onSelectedChange={(show) =>
                    save({
                      hidden: show
                        ? book.hidden.filter((id) => id !== s.id)
                        : [...book.hidden, s.id],
                    })
                  }
                />
              }
            />
          ))}
        </View>
        <Action title={t('common.done')} onPress={closePage} />
        <Action soft title={t('home.addAccount')} onPress={() => router.push('/wallet-new')} />
      </Rise>
    </Page>
  );
}
