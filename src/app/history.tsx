import { useLanguage } from '@/i18n';
import { useLocalSearchParams } from 'expo-router';
import { FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EntryItem } from '@/features/finance';
import { useWallet } from '@/session';
import { closePage, Icon, line, T, Tap } from '@/ui';
export default function History() {
  const { t } = useLanguage();
  const { book, c } = useWallet();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const entries = book.entries.filter((e) => !id || e.sourceId === id || e.cardId === id);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg, paddingHorizontal: 18 }}>
      <View style={[line, { paddingVertical: 14 }]}>
        <Tap label={t('common.back')} style={{ padding: 10 }} onPress={closePage}>
          <Icon name="back" color={c.ink} />
        </Tap>
        <T bold size={21}>
          {book.sources.find((s) => s.id === id)?.name ?? t('transactions.history')}
        </T>
      </View>
      <FlatList
        data={entries}
        keyExtractor={(e) => e.id}
        ListEmptyComponent={<T>{t('transactions.empty')}</T>}
        renderItem={({ item, index }) => (
          <>
            {entries[index - 1]?.date !== item.date && <T color={c.muted}>{item.date}</T>}
            <EntryItem entry={item} />
          </>
        )}
      />
    </SafeAreaView>
  );
}
