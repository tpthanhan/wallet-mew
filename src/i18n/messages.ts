import { vi } from './vi';
import { en } from './en';

export const translations = { vi, en };
type Messages = typeof vi;
export type TranslationKey = {
  [K in keyof Messages]: Messages[K] extends string ? K : never;
}[keyof Messages];
export class TranslationError extends Error {
  constructor(readonly key: TranslationKey) {
    super(key);
  }
}

// Existing ledgers and Drive backups store category names, not translated labels.
export const categoryKeys = new Map<string, Extract<TranslationKey, `category.${string}`>>([
  ['Ăn uống', 'category.food'],
  ['Mua sắm', 'category.shopping'],
  ['Di chuyển', 'category.transport'],
  ['Nhà ở', 'category.housing'],
  ['Sức khỏe', 'category.health'],
  ['Khác', 'category.other'],
  ['Lương', 'category.salary'],
  ['Thưởng', 'category.bonus'],
]);
