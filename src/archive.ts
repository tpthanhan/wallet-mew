import { TranslationError } from './i18n/messages';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';
import type { Book } from './ledger';

const amount = z.number().int().nonnegative();
const text = z.string().trim().min(1);
const date = z.iso.date();
const source = z.object({
  id: text,
  name: text,
  kind: z.enum(['bank', 'cash', 'credit', 'ewallet']),
  opening: amount,
  limit: amount.optional(),
  statement: amount.optional(),
  due: date.optional(),
});
const entry = z.object({
  id: text,
  kind: z.enum(['income', 'expense', 'payment']),
  sourceId: text,
  amount: amount.positive(),
  category: text,
  date,
  note: z.string(),
  cardId: text.optional(),
});
export const schema = z
  .object({
    sources: z.array(source),
    entries: z.array(entry),
    theme: z.enum(['system', 'dark', 'light']),
    hidden: z.array(text),
    privateMode: z.boolean(),
    categories: z.array(text).min(1),
    draft: z.boolean(),
  })
  .refine((book) => {
    const ids = new Map(book.sources.map((s) => [s.id, s.kind]));
    return (
      ids.size === book.sources.length &&
      new Set(book.entries.map((e) => e.id)).size === book.entries.length &&
      book.entries.every(
        (e) =>
          ids.has(e.sourceId) &&
          (e.kind !== 'payment' ||
            (ids.get(e.cardId ?? '') === 'credit' && ids.get(e.sourceId) !== 'credit')),
      )
    );
  });
const keyName = (id: string) => `mew.drive.${id}`;
export async function recoveryKey(id: string) {
  const saved = await SecureStore.getItemAsync(keyName(id));
  if (saved) return saved;
  const key = await (await AESEncryptionKey.generate()).encoded('hex');
  await SecureStore.setItemAsync(keyName(id), key);
  return key;
}
export async function encrypt(id: string, book: Book, hex: string) {
  const key = await AESEncryptionKey.import(hex, 'hex');
  const data = new TextEncoder().encode(JSON.stringify({ id, book: schema.parse(book) }));
  const sealed = await aesEncryptAsync(data, key);
  return JSON.stringify({ version: 1, data: await sealed.combined('base64') });
}
export async function decrypt(id: string, payload: string, hex: string) {
  try {
    const envelope = z.object({ version: z.literal(1), data: text }).parse(JSON.parse(payload));
    const key = await AESEncryptionKey.import(hex.trim(), 'hex');
    const bytes = await aesDecryptAsync(AESSealedData.fromCombined(envelope.data), key);
    const data = z
      .object({ id: z.literal(id), book: schema })
      .parse(JSON.parse(new TextDecoder().decode(bytes)));
    return data.book;
  } catch {
    throw new TranslationError('backup.invalidBackup');
  }
}
