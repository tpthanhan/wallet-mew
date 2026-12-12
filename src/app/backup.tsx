import { TranslationError } from '@/i18n/messages';
import { useLanguage } from '@/i18n';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { decrypt, encrypt, recoveryKey } from '@/archive';
import { DriveError, downloadBackup, listBackups, uploadBackup, type Snapshot } from '@/drive';
import { driveToken } from '@/google';
import { useWallet } from '@/session';
import { Action, Field, Page, Panel, Rise, Row, Section, T } from '@/ui';

export default function Backup() {
  const { t, messages, locale } = useLanguage();
  const { book, account, save, signOut, c } = useWallet();
  const [busy, setBusy] = useState(false);
  const [key, setKey] = useState('');
  const [entered, setEntered] = useState('');
  const [snapshots, setSnapshots] = useState<Snapshot[]>();
  const [selected, setSelected] = useState<Snapshot>();
  async function run(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      Alert.alert(
        t('backup.failed'),
        error instanceof DriveError
          ? `${error.message}. ${t('backup.retry')}`
          : error instanceof TranslationError
            ? t(error.key)
            : error instanceof Error
              ? error.message
              : t('backup.retry'),
      );
    } finally {
      setBusy(false);
    }
  }
  async function upload() {
    const payload = await encrypt(account.id, book, key);
    const token = await driveToken(account.id);
    await uploadBackup(token, payload);
    setKey('');
    setSnapshots(undefined);
    Alert.alert(t('backup.complete'), t('backup.saved'));
  }
  async function loadList() {
    setKey('');
    setSelected(undefined);
    setSnapshots(await listBackups(await driveToken(account.id)));
  }
  async function restore(snapshot: Snapshot) {
    const token = await driveToken(account.id);
    const payload = await downloadBackup(token, snapshot.id);
    const restored = await decrypt(
      account.id,
      payload,
      entered.trim() || (await recoveryKey(account.id)),
    );
    Alert.alert(
      t('backup.replace'),
      messages['backup.restoreWarning'](restored.sources.length, restored.entries.length),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('backup.restore'),
          style: 'destructive',
          onPress: () => {
            if (save(restored)) {
              setSelected(undefined);
              setEntered('');
              Alert.alert(t('backup.restored'));
            }
          },
        },
      ],
    );
  }
  return (
    <Page back title={t('backup.account')}>
      <Rise>
        <Panel color={c.tint}>
          <T bold>{account.email}</T>
          <T>{t('backup.offline')}</T>
        </Panel>
        <Section title="Google Drive" />
        <T color={c.muted}>{t('backup.description')}</T>
        {busy && (
          <T bold color={c.mint}>
            {t('backup.busy')}
          </T>
        )}
        {!key ? (
          <Action
            disabled={busy}
            title={t('backup.upload')}
            onPress={() =>
              run(async () => {
                setSelected(undefined);
                setKey(await recoveryKey(account.id));
              })
            }
          />
        ) : (
          <Panel>
            <T bold>{t('backup.deviceKey')}</T>
            <T color={c.danger}>{t('backup.keyHint')}</T>
            <T selectable size={14}>
              {key}
            </T>
            <Action disabled={busy} title={t('backup.confirmUpload')} onPress={() => run(upload)} />
            <Action soft disabled={busy} title={t('backup.hideKey')} onPress={() => setKey('')} />
          </Panel>
        )}
        <Action soft disabled={busy} title={t('backup.list')} onPress={() => run(loadList)} />
        {snapshots && (
          <View>
            {!snapshots.length && <T>{t('backup.empty')}</T>}
            {snapshots.map((snapshot) => (
              <Row
                key={snapshot.id}
                title={new Date(snapshot.createdTime).toLocaleString(locale)}
                icon="drive"
                onPress={() => {
                  if (!busy) {
                    setSelected(snapshot);
                    setKey('');
                  }
                }}
              />
            ))}
          </View>
        )}
        {selected && (
          <Panel>
            <T bold>{new Date(selected.createdTime).toLocaleString(locale)}</T>
            <Field
              label={t('backup.key')}
              autoCapitalize="none"
              autoCorrect={false}
              value={entered}
              placeholder={t('backup.sameDevice')}
              secureTextEntry
              onChangeText={setEntered}
            />
            <Action
              title={t('backup.verify')}
              disabled={busy}
              onPress={() => run(() => restore(selected))}
            />
          </Panel>
        )}
        <Action
          soft
          disabled={busy}
          title={t('backup.signOut')}
          onPress={() =>
            Alert.alert(t('backup.confirmSignOut'), t('backup.signOutHint'), [
              { text: t('common.cancel') },
              { text: t('backup.signOut'), onPress: signOut },
            ])
          }
        />
      </Rise>
    </Page>
  );
}
