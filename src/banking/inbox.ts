import { requireOptionalNativeModule, type NativeModule } from 'expo';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { AppState } from 'react-native';
import { z } from 'zod';

export const banks: Record<string, string> = {
  'com.VCB': 'Vietcombank',
  'com.mbmobile': 'MB Bank',
  'vn.com.techcombank.bb.app': 'Techcombank',
  'com.vnpay.bidv': 'BIDV',
  'com.vietinbank.ipay': 'VietinBank',
  'com.tpb.mb.gprsandroid': 'TPBank',
};
// Keep captures 1 (sign) and 2 (VND integer) identical in JS, Kotlin and Swift.
const pattern = String.raw`([+-])\s*([0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,3}(?:\.[0-9]{3})+|[0-9]{1,14})\s*(?:vnd|vnđ|₫|đ)(?![a-z0-9])`;
const reject = String.raw`otp|mã xác (?:nhận|thực)|ma xac (?:nhan|thuc)|verification code|one.time|mật khẩu|mat khau|không thành công|thất bại|failed|declined|bị từ chối|pending|đang xử lý`;
const maxText = 2048;
const draft = z.object({
  id: z.string().uuid(),
  amount: z.number().int().positive().max(99_999_999_999_999),
  income: z.boolean(),
  time: z.number().positive(),
  sourceId: z.string(),
});
export type BankDraft = z.infer<typeof draft>;
const snapshot = z.object({
  granted: z.boolean(),
  routes: z.record(z.string(), z.string()),
  drafts: z.array(draft),
});
type Snapshot = z.infer<typeof snapshot>;
const empty: Snapshot = { granted: false, routes: {}, drafts: [] };
interface InboxModule extends NativeModule<{ changed: () => void }> {
  configure(json: string): void;
  settings(): void;
  snapshot(owner: string): string;
  remove(owner: string, id: string): void;
  addListener(eventName: 'changed', listener: () => void): { remove: () => void };
}
const inbox = requireOptionalNativeModule<InboxModule>('MewInbox');
export const hasInbox = !!inbox;
export function disableCapture() {
  inbox?.configure('{}');
}
export function openAccessSettings() {
  inbox?.settings();
}
export function parseMessage(text: string) {
  if (text.length > maxText || new RegExp(reject, 'i').test(text)) return null;
  const matches = [...text.matchAll(new RegExp(pattern, 'gi'))];
  if (matches.length !== 1) return null;
  const amount = Number(matches[0][2].replace(/[.,]/g, ''));
  if (amount < 1 || amount > 99_999_999_999_999) return null;
  return { amount, income: matches[0][1] === '+', time: Date.now() };
}
export function useInbox(owner: string) {
  const [state, setState] = useState<Snapshot>(empty);
  const [failed, setFailed] = useState(false);
  const refresh = useCallback(() => {
    try {
      setState(inbox ? snapshot.parse(JSON.parse(inbox.snapshot(owner))) : empty);
      setFailed(false);
    } catch {
      setState(empty);
      setFailed(true);
    }
  }, [owner]);
  useFocusEffect(
    useCallback(() => {
      refresh();
      const app = AppState.addEventListener('change', (next) => {
        if (next === 'active') refresh();
      });
      const changes = inbox?.addListener('changed', refresh);
      return () => {
        app.remove();
        changes?.remove();
      };
    }, [refresh]),
  );
  function updateRoutes(routes: Record<string, string>) {
    try {
      inbox?.configure(JSON.stringify({ owner, routes, pattern, reject }));
      refresh();
    } catch {
      setFailed(true);
    }
  }
  function discard(id: string) {
    try {
      inbox?.remove(owner, id);
      refresh();
    } catch {
      setFailed(true);
    }
  }
  return { ...state, failed, updateRoutes, discard };
}
