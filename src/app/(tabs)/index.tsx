import { useInbox } from '@/banking/inbox';
import { useLanguage } from '@/i18n';
import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Mew } from '@/features/mew';
import { EntryItem, openSource } from '@/features/finance';
import { balance, today, totals } from '@/ledger';
import { useWallet } from '@/session';
import { Action, Icon, line, Page, Panel, Rise, Section, T, Tap } from '@/ui';

export default function Home() {
  const { t, money } = useLanguage();
  const { account, book, c, save } = useWallet();
  const { drafts } = useInbox(account.id);
  const data = totals(book, today().slice(0, 7));
  const visible = book.sources.filter((s) => !book.hidden.includes(s.id));
  const show = (n: number) => (book.privateMode ? '••••••' : money(n));
  return (
    <Page
      title={
        <View style={[line, { gap: 3 }]}>
          <Mew size={40} />
          <T bold size={21}>
            Wallet Mew
          </T>
        </View>
      }
      action={
        <View style={line}>
          {(['theme', 'account'] as const).map((icon) => (
            <Tap
              key={icon}
              label={icon === 'theme' ? t('appearance.title') : t('home.accountAndBackup')}
              style={{ backgroundColor: c.panel, padding: 10, borderRadius: 24 }}
              onPress={() => router.push(icon === 'theme' ? '/appearance' : '/backup')}
            >
              <Icon name={icon} color={c.ink} />
            </Tap>
          ))}
        </View>
      }
    >
      <Rise>
        <Panel color={c.hero}>
          <View style={{ position: 'absolute', right: -12, top: 1 }}>
            <Mew size={97} />
          </View>
          <Tap
            label={t('home.toggleBalance')}
            onPress={() => save({ privateMode: !book.privateMode })}
            style={line}
          >
            <T size={14}>{t('home.netBalance')}</T>
            <Icon name={book.privateMode ? 'lock' : 'eye'} color={c.ink} size={17} />
          </Tap>
          <View style={{ paddingRight: 70 }}>
            <T size={27} bold>
              {show(data.net)}
            </T>
          </View>
          <Tap onPress={() => router.navigate('/wallets')}>
            <T size={13}>
              {t('home.cardDebt')} {show(data.debt)} ›
            </T>
          </Tap>
          <Tap
            onPress={() => router.navigate('/report')}
            style={{ ...line, backgroundColor: c.bg, borderRadius: 17, padding: 13 }}
          >
            {(
              [
                ['income', t('home.income')],
                ['expense', t('home.spending')],
              ] as const
            ).map(([kind, label]) => (
              <View key={kind} style={{ flex: 1, gap: 4 }}>
                <View style={[line, { gap: 3 }]}>
                  <Icon name={kind} size={15} color={kind === 'income' ? c.mint : c.danger} />
                  <T size={12} color={c.muted}>
                    {label}
                  </T>
                </View>
                <T bold size={14}>
                  {show(data[kind])}
                </T>
              </View>
            ))}
          </Tap>
        </Panel>
      </Rise>
      <Action
        soft
        title={`${t('bank.title')} · ${drafts.length}`}
        onPress={() => router.push('/inbox')}
      />
      <Rise delay={70}>
        <Section
          title={t('tabs.accounts')}
          link={t('home.settings')}
          onPress={() => router.push('/home-sources')}
        />
        {visible.length ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 12 }}
          >
            {visible.map((s) => (
              <Tap
                key={s.id}
                style={{
                  width: 174,
                  padding: 15,
                  gap: 8,
                  borderWidth: 1,
                  borderRadius: 20,
                  borderColor: c.line,
                  backgroundColor: c.panel,
                }}
                onPress={() => openSource(s)}
              >
                <View style={line}>
                  <Icon name={s.kind} color={c.mint} />
                  <T bold size={14}>
                    {s.name}
                  </T>
                </View>
                <T size={12} color={c.muted}>
                  {s.kind === 'credit' ? t('home.cardDebt') : t('home.balance')}
                </T>
                <T bold size={17} color={s.kind === 'credit' ? c.danger : c.ink}>
                  {show(balance(book, s.id))}
                </T>
              </Tap>
            ))}
            <Tap
              style={{ padding: 22, justifyContent: 'center', minHeight: 100 }}
              onPress={() => router.push('/wallet-new')}
            >
              <T bold color={c.mint}>
                {t('home.addAccount')}
              </T>
            </Tap>
          </ScrollView>
        ) : book.sources.length ? (
          <Action
            soft
            title={t('home.chooseAccounts')}
            onPress={() => router.push('/home-sources')}
          />
        ) : (
          <>
            <Action title={t('home.firstAccount')} onPress={() => router.push('/wallet-new')} />
            <Action soft title={t('home.restore')} onPress={() => router.push('/backup')} />
          </>
        )}
      </Rise>
      <Rise delay={125}>
        <Section
          title={t('home.recent')}
          link={t('home.viewAll')}
          onPress={() => router.push('/history')}
        />
        <View>
          {book.entries.length ? (
            book.entries
              .slice(0, 5)
              .map((e) => <EntryItem key={e.id} entry={e} mask={book.privateMode} />)
          ) : (
            <T color={c.muted}>{t('home.empty')}</T>
          )}
        </View>
      </Rise>
    </Page>
  );
}
