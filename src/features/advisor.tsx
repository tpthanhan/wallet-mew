import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { Switch } from 'heroui-native/switch';
import { ask, financialSummary, models, readKey, saveKey, type Provider } from '@/ai/providers';
import { useLanguage } from '@/i18n';
import { useWallet } from '@/session';
import { Action, Choices, Field, Panel, Row, Section, T } from '@/ui';
import Storage from '@/storage';

const providers = Object.keys(models) as Provider[];
const requestTimeout = 45_000;
export function Advisor() {
  const { account } = useWallet();
  const { t } = useLanguage();
  const [provider, setProvider] = useState<Provider>('OpenAI');
  return (
    <>
      <Section title={t('ai.title')} />
      <Choices
        items={providers}
        value={provider}
        onChange={(value) => {
          const next = providers.find((p) => p === value);
          if (next) setProvider(next);
        }}
      />
      <Connection key={provider} provider={provider} owner={account.id} />
    </>
  );
}
function Connection({ provider, owner }: { provider: Provider; owner: string }) {
  const { t, language, money } = useLanguage();
  const { book, c } = useWallet();
  const settingsKey = `mew.model.${owner}.${provider}`;
  const [model, setModel] = useState(() => Storage.getItemSync(settingsKey) ?? models[provider]);
  const [secret, setSecret] = useState('');
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [ids, setIds] = useState<string[]>([]);
  const controller = useRef<AbortController | null>(null);
  const showKeyError = useEffectEvent(() => Alert.alert(t('ai.keyError')));
  useEffect(() => {
    let active = true;
    void readKey(owner, provider)
      .then((value) => {
        if (active) setConnected(!!value);
      })
      .catch(() => {
        if (active) showKeyError();
      });
    return () => {
      active = false;
      controller.current?.abort();
    };
  }, [owner, provider, language]);
  const summary = financialSummary(book, ids);
  const validModel = /^[\w.-]{1,100}$/.test(model) && model !== '.' && model !== '..';
  async function changeKey(remove: boolean) {
    setBusy(true);
    try {
      await saveKey(owner, provider, remove ? '' : secret);
      setSecret('');
      setConnected(!remove);
      setAnswer('');
      setIds([]);
    } catch {
      Alert.alert(t('ai.keyError'));
    } finally {
      setBusy(false);
    }
  }
  async function send() {
    if (controller.current || !summary.accounts.length) return;
    const request = new AbortController();
    controller.current = request;
    const timeout = setTimeout(() => request.abort(), requestTimeout);
    setBusy(true);
    setAnswer('');
    try {
      const key = await readKey(owner, provider);
      if (!key) {
        setConnected(false);
        return;
      }
      Storage.setItemSync(settingsKey, model);
      const result = await ask({
        provider,
        model,
        key,
        question: question.trim(),
        summary,
        language,
        signal: request.signal,
      });
      setAnswer(result || t('ai.failed'));
    } catch {
      setAnswer(t('ai.failed'));
    } finally {
      clearTimeout(timeout);
      controller.current = null;
      setBusy(false);
    }
  }
  return (
    <Panel>
      <T size={13} color={c.muted}>
        {t('ai.info')}
      </T>
      {!connected ? (
        <>
          <Field
            label={`${provider} API key`}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            value={secret}
            onChangeText={setSecret}
          />
          <Action
            title={t('ai.save')}
            disabled={busy || !secret.trim()}
            onPress={() => changeKey(false)}
          />
        </>
      ) : (
        <>
          <Field
            label={t('ai.model')}
            value={model}
            editable={!busy}
            onChangeText={setModel}
            autoCorrect={false}
            autoCapitalize="none"
          />
          <T bold>{t('ai.sources')}</T>
          <View>
            {book.sources.map((source) => {
              const selected = ids.includes(source.id);
              const data = summary.accounts.find(
                (a) =>
                  a.account ===
                  book.sources
                    .filter((s) => ids.includes(s.id))
                    .findIndex((s) => s.id === source.id) +
                    1,
              );
              return (
                <Row
                  key={source.id}
                  title={source.name}
                  icon={source.kind}
                  sub={
                    data
                      ? `#${data.account} · ${'balance' in data ? money(data.balance) : money(data.debt)} · +${money(data.income)} / −${money(data.expense)}`
                      : undefined
                  }
                  right={
                    <Switch
                      isDisabled={busy}
                      accessibilityLabel={source.name}
                      isSelected={selected}
                      onSelectedChange={(on) => {
                        setAnswer('');
                        setIds(on ? [...ids, source.id] : ids.filter((id) => id !== source.id));
                      }}
                    />
                  }
                />
              );
            })}
          </View>
          <T size={13} color={c.muted}>
            {t('ai.privacy')}
          </T>
          <Field
            label={t('ai.question')}
            editable={!busy}
            multiline
            maxLength={1000}
            value={question}
            onChangeText={setQuestion}
            placeholder={t('assistant.question')}
          />
          <Action
            title={busy ? t('backup.busy') : `${t('ai.send')} · ${provider}`}
            disabled={busy || !question.trim() || !summary.accounts.length || !validModel}
            onPress={send}
          />
          {!!answer && <T selectable>{answer}</T>}
          <Action soft disabled={busy} title={t('ai.remove')} onPress={() => changeKey(true)} />
        </>
      )}
    </Panel>
  );
}
