import { useLanguage } from '@/i18n';
import { router, useLocalSearchParams } from 'expo-router';
import { EntryForm } from '@/features/entry-form';
import { balance } from '@/ledger';
import { useWallet } from '@/session';
import { Page, Panel, Rise, Section, T } from '@/ui';
export default function Credit() {
  const { t, money } = useLanguage();
  const { book, c } = useWallet();
  const { id } = useLocalSearchParams<{ id: string }>();
  const card = book.sources.find((s) => s.id === id && s.kind === 'credit');
  if (!card)
    return (
      <Page title={t('accounts.credit')} back>
        <T>{t('card.notFound')}</T>
      </Page>
    );
  const debt = balance(book, id);
  return (
    <Page title={card.name} back>
      <Rise>
        <Panel color={c.tint}>
          <T>{t('card.debt')}</T>
          <T size={27} bold color={c.danger}>
            {money(debt)}
          </T>
          <T>
            {t('card.limit')} {money(card.limit ?? 0)}
          </T>
          <T>
            {t('card.available')} {money((card.limit ?? 0) - debt)}
          </T>
          <T>
            {t('card.statement')} {money(card.statement ?? 0)}
          </T>
          {!!card.due && (
            <T>
              {t('card.due')} {card.due}
            </T>
          )}
        </Panel>
        <Section
          title={t('card.payment')}
          link={t('card.history')}
          onPress={() => router.push({ pathname: '/history', params: { id } })}
        />
        <T color={c.muted}>{t('card.paymentHint')}</T>
        {debt > 0 ? <EntryForm card={card} /> : <T>{t('card.paid')}</T>}
      </Rise>
    </Page>
  );
}
