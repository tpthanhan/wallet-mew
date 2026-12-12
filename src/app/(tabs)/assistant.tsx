import { Advisor } from '@/features/advisor';
import { useLanguage } from '@/i18n';
import { router } from 'expo-router';
import { Mew } from '@/features/mew';
import { today, totals } from '@/ledger';
import { useWallet } from '@/session';
import { Action, Page, Panel, Rise, Row, T } from '@/ui';
export default function Assistant() {
  const { t, money } = useLanguage();
  const { book, c } = useWallet();
  const data = totals(book, today().slice(0, 7));
  return (
    <Page title={t('assistant.title')}>
      <Rise>
        <Panel color={c.tint}>
          <Mew />
          <T size={19} bold>
            {t('assistant.question')}
          </T>
          <T>
            {book.entries.length
              ? `${t('assistant.spent')} ${money(data.expense)}. ${data.expense > data.income ? t('assistant.overBudget') : t('assistant.remaining')} ${money(Math.abs(data.income - data.expense))}.`
              : t('assistant.empty')}
          </T>
          <T color={c.muted}>{t('assistant.offline')}</T>
        </Panel>
        <Action title={t('assistant.reports')} onPress={() => router.navigate('/report')} />
        <Advisor />
        <Row icon="drive" title={t('assistant.account')} onPress={() => router.push('/backup')} />
        <Row
          icon="theme"
          title={t('appearance.title')}
          onPress={() => router.push('/appearance')}
        />
      </Rise>
    </Page>
  );
}
