import type { TranslationKey } from './i18n/messages';
export const incomeCategories = ['Lương', 'Thưởng', 'Khác'];

export interface Source {
  id: string;
  name: string;
  kind: 'bank' | 'cash' | 'credit' | 'ewallet';
  opening: number;
  limit?: number;
  due?: string;
  statement?: number;
}

export interface Entry {
  id: string;
  sourceId: string;
  kind: 'income' | 'expense' | 'payment';
  amount: number;
  category: string;
  note: string;
  date: string;
  cardId?: string;
}

export interface Book {
  sources: Source[];
  entries: Entry[];
  hidden: string[];
  theme: 'light' | 'dark' | 'system';
  privateMode: boolean;
  categories: string[];
  draft: boolean;
}

export function today(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function money(value: number, separator = '.'): string {
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  return `${sign}${Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, separator)} ₫`;
}

export function balance(book: Book, id: string): number {
  const source = book.sources.find((item) => item.id === id);
  if (!source) return 0;
  return book.entries.reduce((total, entry) => {
    if (source.kind === 'credit') {
      if (entry.sourceId === id && entry.kind === 'expense') return total + entry.amount;
      if (entry.cardId === id && entry.kind === 'payment') return total - entry.amount;
      return total;
    }
    if (entry.sourceId !== id) return total;
    if (entry.kind === 'income') return total + entry.amount;
    if (entry.kind === 'expense' || entry.kind === 'payment') return total - entry.amount;
    return total;
  }, source.opening);
}

export function totals(
  book: Book,
  month: string,
): { assets: number; debt: number; net: number; income: number; expense: number } {
  const assets = book.sources
    .filter((source) => source.kind !== 'credit')
    .reduce((sum, source) => sum + balance(book, source.id), 0);
  const debt = book.sources
    .filter((source) => source.kind === 'credit')
    .reduce((sum, source) => sum + balance(book, source.id), 0);
  const flows = book.entries.filter(
    (entry) => entry.date.startsWith(`${month}-`) && entry.kind !== 'payment',
  );
  const income = flows
    .filter((entry) => entry.kind === 'income')
    .reduce((sum, entry) => sum + entry.amount, 0);
  const expense = flows
    .filter((entry) => entry.kind === 'expense')
    .reduce((sum, entry) => sum + entry.amount, 0);
  return { assets, debt, net: assets - debt, income, expense };
}

export function validateEntry(
  book: Book,
  entry: Entry,
): Extract<TranslationKey, `validation.${string}`> | null {
  const source = book.sources.find((item) => item.id === entry.sourceId);
  if (!source) return 'validation.accountMissing';
  if (!Number.isSafeInteger(entry.amount) || entry.amount <= 0) return 'validation.amount';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(entry.date);
  if (!match) return 'validation.date';
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (
    parsed.getFullYear() !== Number(match[1]) ||
    parsed.getMonth() !== Number(match[2]) - 1 ||
    parsed.getDate() !== Number(match[3])
  )
    return 'validation.date';
  if (entry.date > today()) return 'validation.futureDate';
  if (entry.kind === 'income' && source.kind === 'credit') return 'validation.creditIncome';
  if (entry.kind === 'payment') {
    if (source.kind === 'credit') return 'validation.paymentAccount';
    const card = book.sources.find((item) => item.id === entry.cardId && item.kind === 'credit');
    if (!card) return 'validation.cardRequired';
    if (balance(book, source.id) < entry.amount) return 'validation.insufficientPayment';
    if (balance(book, card.id) < entry.amount) return 'validation.overpayment';
  }
  if (
    entry.kind === 'expense' &&
    source.kind !== 'credit' &&
    balance(book, source.id) < entry.amount
  )
    return 'validation.insufficientFunds';
  if (
    entry.kind === 'expense' &&
    source.kind === 'credit' &&
    source.limit !== undefined &&
    balance(book, source.id) + entry.amount > source.limit
  )
    return 'validation.overLimit';
  return null;
}

export function emptyBook(): Book {
  return {
    sources: [],
    entries: [],
    hidden: [],
    theme: 'system',
    privateMode: false,
    categories: ['Ăn uống', 'Mua sắm', 'Di chuyển', 'Nhà ở', 'Sức khỏe', 'Khác'],
    draft: false,
  };
}
