import { useLanguage } from '@/i18n';
import { EntryForm } from '@/features/entry-form';
import { Page } from '@/ui';
export default function Add() {
  const { t } = useLanguage();
  return (
    <Page title={t('transactions.create')} back>
      <EntryForm />
    </Page>
  );
}
