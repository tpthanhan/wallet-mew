import { useLanguage } from '@/i18n';
import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { z } from 'zod';
import { kinds } from '@/features/finance';
import { type Source } from '@/ledger';
import { useWallet } from '@/session';
import { Action, Choices, closePage, Field, Page, Rise, T } from '@/ui';
export default function NewWallet() {
  const { t } = useLanguage();
  const { book, c, save } = useWallet();
  const [name, setName] = useState('');
  const [type, setType] = useState<string>(kinds.bank);
  const [opening, setOpening] = useState('');
  const [limit, setLimit] = useState('');
  const [due, setDue] = useState('');
  const [statement, setStatement] = useState('');
  const [error, setError] = useState('');
  const kind =
    (Object.keys(kinds) as Source['kind'][]).find((key) => kinds[key] === type) ?? 'bank';
  const credit = kind === 'credit';
  function create() {
    if (
      !name.trim() ||
      book.sources.some((s) => s.name.toLowerCase() === name.trim().toLowerCase())
    )
      return setError(t('accounts.duplicate'));
    if (![opening, ...(credit ? [statement, limit] : [])].every((v) => /^\d{0,14}$/.test(v)))
      return setError(t('accounts.invalidAmount'));
    if (
      credit &&
      (!Number(limit) || Number(opening) > Number(limit) || Number(statement) > Number(opening))
    )
      return setError(t('accounts.invalidCredit'));
    if (credit && due && !z.iso.date().safeParse(due).success)
      return setError(t('accounts.invalidDue'));
    const source: Source = {
      name: name.trim(),
      kind,
      id: randomUUID(),
      opening: Number(opening),
      ...(credit
        ? { limit: Number(limit), statement: Number(statement), due: due || undefined }
        : {}),
    };
    if (save({ sources: [...book.sources, source] })) closePage();
  }
  return (
    <Page title={t('accounts.create')} back>
      <Choices
        items={Object.values(kinds)}
        labelFor={t}
        value={type}
        onChange={(v) => {
          setType(v);
          setOpening('');
          setError('');
        }}
      />
      <Field
        label={t('accounts.name')}
        placeholder={credit ? 'Visa ••4821' : 'Vietcombank'}
        maxLength={45}
        value={name}
        onChangeText={setName}
      />
      <Rise key={type}>
        <Field
          label={credit ? t('accounts.debt') : t('accounts.opening')}
          value={opening}
          placeholder="0"
          keyboardType="number-pad"
          onChangeText={setOpening}
        />
        {credit && (
          <>
            <Field
              label={t('accounts.limit')}
              value={limit}
              keyboardType="number-pad"
              onChangeText={setLimit}
            />
            <Field
              label={t('accounts.statement')}
              value={statement}
              placeholder="0"
              keyboardType="number-pad"
              onChangeText={setStatement}
            />
            <Field
              label={t('accounts.due')}
              placeholder="YYYY-MM-DD"
              value={due}
              onChangeText={setDue}
            />
            <T color={c.muted}>{t('accounts.securityHint')}</T>
          </>
        )}
      </Rise>
      {!!error && <T color={c.danger}>{error}</T>}
      <Action title={t('accounts.create')} onPress={create} />
    </Page>
  );
}
