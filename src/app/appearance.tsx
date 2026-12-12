import { useLanguage, languages } from '@/i18n';
import { Mew } from '@/features/mew';
import { useWallet } from '@/session';
import { Page, Panel, Rise, Row, Section, T } from '@/ui';
export default function Appearance() {
  const { t, language, selectLanguage } = useLanguage();
  const { book, save, c } = useWallet();
  return (
    <Page back title={t('appearance.title')}>
      <Rise>
        <Panel color={c.tint}>
          <Mew />
          <T bold>Wallet Mew</T>
        </Panel>
        <Section title={t('appearance.language')} />
        {(['vi', 'en'] as const).map((code) => (
          <Row
            key={code}
            icon="language"
            title={languages[code]}
            onPress={() => selectLanguage(code)}
            right={
              <T bold color={c.mint}>
                {language === code ? '✓' : ''}
              </T>
            }
          />
        ))}
        <Section title={t('appearance.title')} />
        {(
          [
            ['system', t('appearance.system')],
            ['light', t('appearance.light')],
            ['dark', t('appearance.dark')],
          ] as const
        ).map(([theme, title]) => (
          <Row
            key={theme}
            title={title}
            icon="theme"
            onPress={() => save({ theme })}
            right={
              <T bold color={c.mint}>
                {book.theme === theme ? '✓' : ''}
              </T>
            }
          />
        ))}
      </Rise>
    </Page>
  );
}
