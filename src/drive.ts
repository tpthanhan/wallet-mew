import { randomUUID } from 'expo-crypto';
export interface Snapshot {
  id: string;
  createdTime: string;
  size?: string;
}

const API = 'https://www.googleapis.com/drive/v3';
const BACKUP_NAME = 'wallet-mew-v1.json';

function headers(token: string, contentType?: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(contentType ? { 'Content-Type': contentType } : {}),
  };
}

export class DriveError extends Error {
  constructor(readonly status: number) {
    super(`Google Drive (${status})`);
  }
}
async function checked(response: Response): Promise<Response> {
  if (!response.ok) {
    throw new DriveError(response.status);
  }
  return response;
}

export async function listBackups(token: string): Promise<Snapshot[]> {
  const query = new URLSearchParams({
    spaces: 'appDataFolder',
    q: `name='${BACKUP_NAME}' and trashed=false`,
    orderBy: 'createdTime desc',
    pageSize: '10',
    fields: 'files(id,createdTime,size)',
  });
  const response = await checked(await fetch(`${API}/files?${query}`, { headers: headers(token) }));
  const data = (await response.json()) as { files?: Snapshot[] };
  return data.files ?? [];
}

export async function uploadBackup(token: string, payload: string): Promise<void> {
  const boundary = `wallet-mew-${randomUUID()}`;
  const metadata = JSON.stringify({
    name: BACKUP_NAME,
    parents: ['appDataFolder'],
    mimeType: 'application/json',
  });
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}` +
    `\r\n--${boundary}\r\nContent-Type: application/json\r\n\r\n${payload}` +
    `\r\n--${boundary}--`;
  await checked(
    await fetch(`https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id`, {
      method: 'POST',
      headers: headers(token, `multipart/related; boundary=${boundary}`),
      body,
    }),
  );
}

export async function downloadBackup(token: string, id: string): Promise<string> {
  const response = await checked(
    await fetch(`${API}/files/${encodeURIComponent(id)}?alt=media`, {
      headers: headers(token),
    }),
  );
  return response.text();
}
