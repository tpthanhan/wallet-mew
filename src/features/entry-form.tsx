import type { BankDraft } from '@/banking/inbox';
import { useLanguage } from '@/i18n';
import { randomUUID } from 'expo-crypto';
import { router } from 'expo-router';
import { useState } from 'react';
import { type Entry, type Source, incomeCategories, today, validateEntry } from '@/ledger';
import { useWallet } from '@/session';
import { Action, Choices, closePage, Field, Rise, T } from '@/ui';

interface EntryFormProps {
  card?: Source;
  draft?: BankDraft;
  onSaved?: () => void;
}
export function EntryForm({ card, draft, onSaved }: EntryFormProps) {
  const { t, money, categoryLabel } = useLanguage();
  const { book, save, c } = useWallet();
  const [income, setIncome] = useState(draft?.income ?? false);
  const [source, setSource] = useState(
    book.sources.find((s) => s.id === draft?.sourceId)?.name ?? '',
  );
  const [amount, setAmount] = useState(draft?.amount.toString() ?? '');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => today(draft ? new Date(draft.time) : undefined));
  const [error, setError] = useState<ReturnType<typeof validateEntry>>(null);
  const kind = card ? 'payment' : income ? 'income' : 'expense';
  const sources = book.sources.filter((s) => kind === 'expense' || s.kind !== 'credit');
  const selected = sources.find((s) => s.name === source) ?? sources[0];
  const categories = income ? incomeCategories : book.categories;
  function submit() {
    const entry: Entry = {
      id: draft?.id ?? randomUUID(),
      sourceId: selected.id,
      date,
      amount: /^\d{1,14}$/.test(amount) ? Number(amount) : 0,
      note: note.trim(),
      category: card ? 'payment' : category || categories[0],
      kind,
      cardId: card?.id,
    };
    if (draft && book.entries.some((e) => e.id === draft.id)) {
      onSaved?.();
      return;
    }
    const message = validateEntry(book, entry);
    if (message) return setError(message);
    const sources = book.sources.map((s) =>
      s.id === card?.id ? { ...s, statement: Math.max(0, (s.statement ?? 0) - entry.amount) } : s,
    );
    const entries = [entry, ...book.entries].sort((a, b) => b.date.localeCompare(a.date));
    if (save({ entries, sources })) (onSaved ?? closePage)();
  }
  return (
    <>
      {!card && (
        <Choices
          labelFor={t}
          items={['transactions.expense', 'transactions.income']}
          value={income ? 'transactions.income' : 'transactions.expense'}
          onChange={(v) => {
            setIncome(v === 'transactions.income');
            setCategory('');
            setError(null);
          }}
        />
      )}
      {!selected ? (
        <Action title={t('home.addAccount')} onPress={() => router.push('/wallet-new')} />
      ) : (
        <Rise key={kind}>
          <Field
            label={t('transactions.amount')}
            placeholder="0"
            value={amount}
            onChangeText={setAmount}
            maxLength={14}
            keyboardType="number-pad"
          />
          {!!amount && /^\d+$/.test(amount) && (
            <T size={22} bold color={c.mint}>
              {money(Number(amount))}
            </T>
          )}
          <T bold>
            {income
              ? t('transactions.depositTo')
              : card
                ? t('transactions.payFrom')
                : t('tabs.accounts')}
          </T>
          <Choices items={sources.map((s) => s.name)} value={selected.name} onChange={setSource} />
          {!card && (
            <>
              <T bold>{t('transactions.category')}</T>
              <Choices
                items={categories}
                labelFor={categoryLabel}
                value={category || categories[0]}
                onChange={setCategory}
              />
            </>
          )}
          <Field
            label={t('transactions.note')}
            value={note}
            onChangeText={setNote}
            maxLength={240}
          />
          <Field label={t('transactions.date')} value={date} onChangeText={setDate} />
          {!!error && <T color={c.danger}>{t(error)}</T>}
          <Action
            title={card ? t('transactions.recordPayment') : t('transactions.save')}
            onPress={submit}
          />
        </Rise>
      )}
    </>
  );
}
