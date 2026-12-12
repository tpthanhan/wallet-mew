import { useLanguage } from '@/i18n';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Amounts, SourceItem } from '@/features/finance';
import { useWallet } from '@/session';
import { Action, Page, Rise, Section } from '@/ui';
export default function Sources() {
  const { t } = useLanguage();
  const { book } = useWallet();
  return (
    <Page title={t('tabs.accounts')}>
      <Rise>
        <Amounts />
      </Rise>
      {[false, true].map((card) => {
        const sources = book.sources.filter((s) => (s.kind === 'credit') === card);
        return sources.length ? (
          <Rise key={String(card)} delay={70}>
            <Section title={card ? t('accounts.credit') : t('accounts.wallets')} />
            <View>
              {sources.map((s) => (
                <SourceItem source={s} key={s.id} />
              ))}
            </View>
          </Rise>
        ) : null;
      })}
      <Action title={t('home.addAccount')} onPress={() => router.push('/wallet-new')} />
      <Action soft title={t('accounts.showOnHome')} onPress={() => router.push('/home-sources')} />
    </Page>
  );
}
