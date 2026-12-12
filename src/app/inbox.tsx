import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import {
  banks,
  hasInbox,
  openAccessSettings,
  parseMessage,
  useInbox,
  type BankDraft,
} from '@/banking/inbox';
import { EntryForm } from '@/features/entry-form';
import { useLanguage } from '@/i18n';
import { useWallet } from '@/session';
import { Action, Choices, Field, Page, Panel, Row, Section, T } from '@/ui';

export default function BankInbox() {
  const { t, money, locale } = useLanguage();
  const { account, book, c } = useWallet();
  const { granted, routes, drafts, failed, updateRoutes, discard } = useInbox(account.id);
  const [selected, setSelected] = useState<BankDraft>();
  const [text, setText] = useState('');
  const [bank, setBank] = useState('com.VCB');
  const android = Platform.OS === 'android';
  const route = android ? bank : 'sms';
  const accounts = book.sources.filter((s) => s.kind === 'bank');
  function reviewText() {
    const parsed = parseMessage(text);
    setText('');
    if (!parsed) {
      Alert.alert(t('bank.unrecognized'));
      return;
    }
    setSelected({ ...parsed, id: randomUUID(), sourceId: routes[route] ?? accounts[0]?.id ?? '' });
  }
  function remove(id: string) {
    discard(id);
    setSelected(undefined);
  }
  if (selected) {
    return (
      <Page back title={t('bank.review')}>
        <T color={c.muted}>{t('bank.check')}</T>
        <EntryForm key={selected.id} draft={selected} onSaved={() => remove(selected.id)} />
        <Action soft title={t('common.cancel')} onPress={() => setSelected(undefined)} />
      </Page>
    );
  }
  return (
    <Page back title={t('bank.title')}>
      {failed && <T color={c.danger}>{t('bank.failed')}</T>}
      <Section title={`${t('bank.pending')} (${drafts.length})`} />
      {!drafts.length && <T color={c.muted}>{t('bank.empty')}</T>}
      {drafts.length >= 100 && <T color={c.danger}>{t('bank.full')}</T>}
      <View>
        {drafts
          .slice()
          .reverse()
          .map((item) => {
            const saved = book.entries.some((entry) => entry.id === item.id);
            const source = book.sources.find((s) => s.id === item.sourceId);
            return (
              <Row
                key={item.id}
                icon={item.income ? 'income' : 'expense'}
                title={`${item.income ? '+' : '−'}${money(item.amount)}`}
                sub={`${source?.name ?? t('validation.accountMissing')} · ${new Date(item.time).toLocaleString(locale)}`}
                onPress={() =>
                  Alert.alert(saved ? t('bank.saved') : t('bank.review'), money(item.amount), [
                    { text: t('common.cancel'), style: 'cancel' },
                    {
                      text: t('bank.discard'),
                      style: 'destructive',
                      onPress: () => remove(item.id),
                    },
                    ...(!saved
                      ? [{ text: t('bank.review'), onPress: () => setSelected(item) }]
                      : []),
                  ])
                }
              />
            );
          })}
      </View>
      <Panel>
        <T bold>{t(android ? 'bank.listener' : 'bank.shortcuts')}</T>
        <T size={13} color={c.muted}>
          {t(android ? 'bank.androidInfo' : 'bank.iosInfo')}
        </T>
        {!hasInbox ? (
          <T color={c.danger}>{t('bank.rebuild')}</T>
        ) : (
          <>
            {android && (
              <>
                <Action
                  title={t(granted ? 'bank.manage' : 'bank.grant')}
                  soft={granted}
                  onPress={() => {
                    try {
                      openAccessSettings();
                    } catch {
                      Alert.alert(t('bank.failed'));
                    }
                  }}
                />
                <Choices
                  items={Object.keys(banks)}
                  value={bank}
                  labelFor={(id) => `${routes[id] ? '✓ ' : ''}${banks[id]}`}
                  onChange={setBank}
                />
              </>
            )}
            <T bold>
              {android ? banks[bank] : 'SMS'} → {t('tabs.accounts')}
            </T>
            {accounts.length ? (
              <Choices
                items={accounts.map((s) => s.id)}
                value={routes[route] ?? ''}
                labelFor={(id) => accounts.find((s) => s.id === id)?.name ?? ''}
                onChange={(id) => updateRoutes({ ...routes, [route]: id })}
              />
            ) : (
              <Action title={t('home.addAccount')} onPress={() => router.push('/wallet-new')} />
            )}
            {routes[route] && (
              <Action
                soft
                title={t('bank.disable')}
                onPress={() => {
                  const next = { ...routes };
                  delete next[route];
                  updateRoutes(next);
                }}
              />
            )}
          </>
        )}
      </Panel>
      <Section title={t('bank.paste')} />
      <T size={13} color={c.muted}>
        {t('bank.privacy')}
      </T>
      <Field
        label={t('bank.message')}
        placeholder="GD: -125,000 VND"
        value={text}
        onChangeText={setText}
        multiline
        autoCorrect={false}
        maxLength={2048}
      />
      <Action disabled={!text.trim()} title={t('bank.review')} onPress={reviewText} />
    </Page>
  );
}
