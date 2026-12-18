import { useLanguage } from '@/i18n';
import { createContext, useContext, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { schema } from './archive';
import { emptyBook, type Book } from './ledger';
import Storage from './storage';

export interface Account {
  id: string;
  email: string;
  googleId?: string;
}
const current = 'mew.account';
export function cachedAccount(): Account | null {
  const raw = Storage.getItemSync(current);
  if (!raw) return null;
  const account = JSON.parse(raw) as Account;
  if (account.email && !account.googleId) {
    account.googleId = account.id;
    remember(account);
  }
  return account;
}
export function remember(user: Account | null) {
  if (user) Storage.setItemSync(current, JSON.stringify(user));
  else Storage.removeItemSync(current);
}
const light = {
  bg: '#ffffff',
  ink: '#182e29',
  muted: '#61736c',
  mint: '#08755a',
  tint: '#e6f8ef',
  panel: '#f4f7f5',
  line: '#e1ebe5',
  danger: '#b43e30',
  onMint: '#ffffff',
  purple: '#694aaa',
  lilac: '#f3efff',
  hero: '#b7efd5',
};
const night = {
  bg: '#101c1a',
  ink: '#edf8f3',
  muted: '#acc3ba',
  mint: '#73e4b9',
  tint: '#193930',
  panel: '#1b2c29',
  line: '#30443f',
  danger: '#ffa38e',
  onMint: '#0b3025',
  purple: '#d6bdff',
  lilac: '#302745',
  hero: '#205948',
};
export function usePalette(theme: Book['theme'] = 'system') {
  const system = useColorScheme();
  const dark = (theme === 'system' ? system : theme) === 'dark';
  return { dark, c: dark ? night : light };
}
interface State {
  account: Account;
  book: Book;
  save: (changes: Partial<Book>) => boolean;
  signOut: () => void;
  linkGoogle: () => Promise<void>;
  dark: boolean;
  c: typeof light;
}
const Context = createContext<State | null>(null);
export function useWallet() {
  const value = useContext(Context);
  if (!value) throw new Error('Missing session');
  return value;
}
export function readBook(id: string): Book {
  const raw = Storage.getItemSync(`book.${id}`);
  return raw ? schema.parse(JSON.parse(raw)) : emptyBook();
}
export function Session({
  account,
  initial,
  children,
  signOut,
  linkGoogle,
}: {
  account: Account;
  initial: Book;
  children: ReactNode;
  signOut: () => void;
  linkGoogle: () => Promise<void>;
}) {
  const { t } = useLanguage();
  const [book, setBook] = useState(initial);
  const palette = usePalette(book.theme);
  function save(changes: Partial<Book>) {
    const next = { ...book, ...changes };
    try {
      Storage.setItemSync(`book.${account.id}`, JSON.stringify(next));
      setBook(next);
      return true;
    } catch {
      alert(t('ledger.saveFailed'));
      return false;
    }
  }
  return (
    <Context.Provider value={{ book, account, save, signOut, linkGoogle, ...palette }}>
      {children}
    </Context.Provider>
  );
}
