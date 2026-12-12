import { TranslationError } from './i18n/messages';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { Platform } from 'react-native';

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const scope = 'https://www.googleapis.com/auth/drive.appdata';
export const configured =
  Platform.OS !== 'web' && !!webClientId && (Platform.OS !== 'ios' || !!iosClientId);
if (configured) GoogleSignin.configure({ webClientId, iosClientId });

export async function login() {
  await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  const result = await GoogleSignin.signIn();
  if (result.type === 'success') {
    const { id, email } = result.data.user;
    return { id, email };
  }
}
export async function driveToken(id: string) {
  const result = await GoogleSignin.signInSilently();
  if (result.type !== 'success' || result.data.user.id !== id)
    throw new TranslationError('backup.wrongAccount');
  if (!result.data.scopes.includes(scope)) {
    const consent = await GoogleSignin.addScopes({ scopes: [scope] });
    if (
      consent?.type !== 'success' ||
      consent.data.user.id !== id ||
      !consent.data.scopes.includes(scope)
    )
      throw new TranslationError('backup.permissionRequired');
  }
  const { accessToken } = await GoogleSignin.getTokens();
  if (GoogleSignin.getCurrentUser()?.user.id !== id)
    throw new TranslationError('backup.accountChanged');
  return accessToken;
}
export const logout = () => GoogleSignin.signOut();
