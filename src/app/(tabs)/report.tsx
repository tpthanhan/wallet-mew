import { useLanguage } from '@/i18n';
import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { LinearTransition } from 'react-native-reanimated';
import { Amounts } from '@/features/finance';
import { today, totals } from '@/ledger';
import { useWallet } from '@/session';
import { Choices, line, Page, Panel, Rise, Section, T } from '@/ui';
export default function Report() {
  const { t, money, categoryLabel } = useLanguage();
  const { book, c } = useWallet();
  const current = today().slice(0, 7);
  const [month, setMonth] = useState(current);
  const months = [...new Set([current, ...book.entries.map((e) => e.date.slice(0, 7))])];
  const { income, expense } = totals(book, month);
  const categories = new Map<string, number>();
  for (const e of book.entries) {
    if (e.kind === 'expense' && e.date.startsWith(month))
      categories.set(e.category, (categories.get(e.category) ?? 0) + e.amount);
  }
  return (
    <Page title={t('tabs.reports')}>
      <Section
        title={t('reports.current')}
        link={t('tabs.accounts')}
        onPress={() => router.navigate('/wallets')}
      />
      <Amounts />
      <Choices items={months} value={month} onChange={setMonth} />
      <Rise key={month}>
        <Panel>
          <T>
            {t('reports.income')} {money(income)}
          </T>
          <T bold size={24}>
            {t('reports.spent')} {money(expense)}
          </T>
          <T color={c.mint}>
            {t('reports.net')} {money(income - expense)}
          </T>
        </Panel>
        <Section
          title={t('reports.byCategory')}
          link={t('card.history')}
          onPress={() => router.push('/history')}
        />
        {!expense && <T color={c.muted}>{t('reports.empty')}</T>}
        {[...categories]
          .sort((a, b) => b[1] - a[1])
          .map(([name, value]) => (
            <View key={name} style={{ gap: 8 }}>
              <View style={[line, { justifyContent: 'space-between' }]}>
                <T bold>{categoryLabel(name)}</T>
                <T>
                  {money(value)} · {Math.round((value / expense) * 100)}%
                </T>
              </View>
              <View style={{ backgroundColor: c.tint, borderRadius: 9 }}>
                <Animated.View
                  layout={LinearTransition.duration(350)}
                  style={{
                    backgroundColor: c.mint,
                    borderRadius: 9,
                    height: 9,
                    width: `${(100 * value) / expense}%`,
                  }}
                />
              </View>
            </View>
          ))}
      </Rise>
    </Page>
  );
}
