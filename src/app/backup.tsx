import { TranslationError } from '@/i18n/messages';
import { useLanguage } from '@/i18n';
import { useState } from 'react';
import { Alert, View } from 'react-native';
import { decrypt, encrypt, recoveryKey } from '@/archive';
import { DriveError, downloadBackup, listBackups, uploadBackup, type Snapshot } from '@/drive';
import { configured, driveToken } from '@/google';
import { useWallet } from '@/session';
import { Action, Field, Page, Panel, Rise, Row, Section, T } from '@/ui';

export default function Backup() {
  const { t, messages, locale } = useLanguage();
  const { book, account, save, signOut, linkGoogle, c } = useWallet();
  const googleId = account.googleId;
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
    if (!googleId) return;
    const payload = await encrypt(googleId, book, key);
    const token = await driveToken(googleId);
    await uploadBackup(token, payload);
    setKey('');
    setSnapshots(undefined);
    Alert.alert(t('backup.complete'), t('backup.saved'));
  }
  async function loadList() {
    if (!googleId) return;
    setKey('');
    setSelected(undefined);
    setSnapshots(await listBackups(await driveToken(googleId)));
  }
  async function restore(snapshot: Snapshot) {
    if (!googleId) return;
    const token = await driveToken(googleId);
    const payload = await downloadBackup(token, snapshot.id);
    const restored = await decrypt(
      googleId,
      payload,
      entered.trim() || (await recoveryKey(googleId)),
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
          <T bold>{account.email || t('backup.localOnly')}</T>
          <T>{t(googleId ? 'backup.offline' : 'backup.googleRequired')}</T>
        </Panel>
        <Section title="Google Drive" />
        {!googleId ? (
          <>
            <T color={c.muted}>{t('backup.description')}</T>
            <Action
              disabled={busy || !configured}
              title={t('backup.connectGoogle')}
              onPress={() => run(linkGoogle)}
            />
            {!configured && <T color={c.danger}>{t('login.setupRequired')}</T>}
          </>
        ) : (
          <>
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
                    setKey(await recoveryKey(googleId));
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
                <Action
                  disabled={busy}
                  title={t('backup.confirmUpload')}
                  onPress={() => run(upload)}
                />
                <Action
                  soft
                  disabled={busy}
                  title={t('backup.hideKey')}
                  onPress={() => setKey('')}
                />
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
              title={t('backup.disconnectGoogle')}
              onPress={() =>
                Alert.alert(t('backup.confirmSignOut'), t('backup.signOutHint'), [
                  { text: t('common.cancel') },
                  { text: t('backup.disconnectGoogle'), onPress: signOut },
                ])
              }
            />
          </>
        )}
      </Rise>
    </Page>
  );
}
