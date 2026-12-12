import { useLanguage } from '@/i18n';
import { router } from 'expo-router';
import { View } from 'react-native';
import { balance, today, totals, type Source, type Entry } from '@/ledger';
import { useWallet } from '@/session';
import { line, Panel, Row, T } from '@/ui';
export const kinds = {
  bank: 'accounts.bank',
  cash: 'accounts.cash',
  credit: 'accounts.credit',
  ewallet: 'accounts.ewallet',
} as const;
export function Amounts() {
  const { t, money } = useLanguage();
  const { book, c } = useWallet();
  const data = totals(book, today().slice(0, 7));
  return (
    <Panel color={c.tint}>
      {(
        [
          [t('accounts.assets'), data.assets, c.ink],
          [t('home.cardDebt'), data.debt, c.danger],
          [t('home.netBalance'), data.net, c.mint],
        ] as const
      ).map(([name, value, color]) => (
        <View key={name} style={[line, { justifyContent: 'space-between' }]}>
          <T>{name}</T>
          <T bold color={color}>
            {money(value)}
          </T>
        </View>
      ))}
    </Panel>
  );
}
export function openSource(s: Source) {
  router.push({ pathname: s.kind === 'credit' ? '/card' : '/history', params: { id: s.id } });
}
export function SourceItem({ source: s }: { source: Source }) {
  const { t, money } = useLanguage();
  const { book, c } = useWallet();
  const card = s.kind === 'credit';
  return (
    <Row
      title={s.name}
      sub={card ? t('home.cardDebt') : t(kinds[s.kind])}
      negative={card}
      icon={s.kind}
      onPress={() => openSource(s)}
      right={
        <T size={14} bold color={card ? c.danger : c.ink}>
          {money(balance(book, s.id))}
        </T>
      }
    />
  );
}
export function EntryItem({ entry: e, mask = false }: { entry: Entry; mask?: boolean }) {
  const { categoryLabel, messages, money, language } = useLanguage();
  const { book, c } = useWallet();
  const category =
    e.kind === 'payment'
      ? messages['transactions.paymentTo'](book.sources.find((s) => s.id === e.cardId)?.name ?? '')
      : categoryLabel(e.category);
  const income = e.kind === 'income';
  return (
    <Row
      icon={e.kind}
      negative={!income}
      title={e.note || category}
      sub={`${language === 'en' ? e.date.slice(5).replace('-', '/') : e.date.slice(5).split('-').reverse().join('/')} · ${book.sources.find((s) => s.id === e.sourceId)?.name} · ${category}`}
      right={
        <T bold size={14} color={income ? c.mint : c.ink}>
          {mask ? '••••••' : `${income ? '+' : '−'}${money(e.amount)}`}
        </T>
      }
    />
  );
}
