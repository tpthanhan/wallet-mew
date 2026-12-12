import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';
import { balance, today, type Book } from '@/ledger';

export const models = {
  OpenAI: 'gpt-4.1-mini',
  Google: 'gemini-2.5-flash',
  Anthropic: 'claude-sonnet-4-6',
};
export type Provider = keyof typeof models;
const keyName = (id: string, provider: Provider) => `mew.ai.${id}.${provider}`;
export const readKey = (id: string, provider: Provider) =>
  SecureStore.getItemAsync(keyName(id, provider));
export const saveKey = (id: string, provider: Provider, key: string) =>
  key.trim()
    ? SecureStore.setItemAsync(keyName(id, provider), key.trim(), {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      })
    : SecureStore.deleteItemAsync(keyName(id, provider));

export function financialSummary(book: Book, ids: string[]) {
  const month = today().slice(0, 7);
  const accounts = book.sources
    .filter((source) => ids.includes(source.id))
    .map((source, index) => {
      let income = 0,
        expense = 0;
      for (const entry of book.entries) {
        if (entry.sourceId !== source.id || !entry.date.startsWith(month)) continue;
        if (entry.kind === 'income') income += entry.amount;
        if (entry.kind === 'expense') expense += entry.amount;
      }
      const value = balance(book, source.id);
      return {
        account: index + 1,
        kind: source.kind,
        income,
        expense,
        ...(source.kind === 'credit' ? { debt: value } : { balance: value }),
      };
    });
  return { month, currency: 'VND', accounts };
}
const responseSchema = z.object({
  output: z.array(
    z.object({
      content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
    }),
  ),
});
const geminiSchema = z.object({
  candidates: z.array(
    z.object({ content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }) }),
  ),
});
const anthropicSchema = z.object({
  content: z.array(z.object({ type: z.string(), text: z.string().optional() })),
});

interface RequestOptions {
  provider: Provider;
  model: string;
  key: string;
  question: string;
  summary: ReturnType<typeof financialSummary>;
  language: 'vi' | 'en';
  signal: AbortSignal;
}
export async function ask({
  provider,
  model,
  key,
  question,
  summary,
  language,
  signal,
}: RequestOptions) {
  const instructions = `You are Wallet Mew, a read-only budgeting assistant. Answer briefly in ${language === 'vi' ? 'Vietnamese' : 'English'}. Only use the selected account totals. Income and expenses are for the specified month, balances and debt are current. Never claim to have made changes. Never request credentials. Acknowledge missing data.`;
  const input = `${JSON.stringify(summary)}\n${question}`;
  async function post(
    url: string,
    headers: Record<string, string>,
    body: unknown,
  ): Promise<unknown> {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  }
  switch (provider) {
    case 'OpenAI': {
      const data = await post(
        'https://api.openai.com/v1/responses',
        { Authorization: `Bearer ${key}` },
        { model, instructions, input, store: false, max_output_tokens: 1200 },
      );
      return responseSchema
        .parse(data)
        .output.flatMap((item) => item.content ?? [])
        .filter((p) => p.type === 'output_text')
        .map((p) => p.text)
        .join('\n')
        .trim();
    }
    case 'Google': {
      const data = await post(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        { 'x-goog-api-key': key },
        {
          system_instruction: { parts: [{ text: instructions }] },
          contents: [{ role: 'user', parts: [{ text: input }] }],
          generationConfig: { maxOutputTokens: 1800 },
        },
      );
      return geminiSchema
        .parse(data)
        .candidates[0]?.content.parts.map((p) => p.text)
        .join('\n')
        .trim();
    }
    case 'Anthropic': {
      const data = await post(
        'https://api.anthropic.com/v1/messages',
        { 'x-api-key': key, 'anthropic-version': '2023-06-01' },
        {
          model,
          system: instructions,
          messages: [{ role: 'user', content: input }],
          max_tokens: 1200,
        },
      );
      return anthropicSchema
        .parse(data)
        .content.filter((p) => p.type === 'text')
        .map((p) => p.text)
        .join('\n')
        .trim();
    }
  }
}
