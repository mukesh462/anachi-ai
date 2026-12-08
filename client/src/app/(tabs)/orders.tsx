import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { UI_TRANSLATIONS } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

export default function OrdersRoute() {
  const { rs, rf, wp } = useResponsive();
  const { session } = useAuthSession();
  const t = UI_TRANSLATIONS[session?.lang ?? 'en'];

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={[styles.header, { paddingHorizontal: wp(5), paddingVertical: rs(16) }]}>
        <Text style={[styles.title, { fontSize: rf(19) }]}>
          {t.myOrdersHeader}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: wp(5),
          paddingBottom: rs(120),
          gap: rs(12),
        }}>
        <OrderCard
          title={t.recentOrderTitle}
          description={t.recentOrderDesc}
          deliveredLabel={t.deliveredBadge}
        />
        <OrderCard
          title={t.prevOrderTitle}
          description={t.prevOrderDesc}
          deliveredLabel={t.deliveredBadge}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

function OrderCard({
  title,
  description,
  deliveredLabel,
}: {
  title: string;
  description: string;
  deliveredLabel: string;
}) {
  const { rs, rf } = useResponsive();

  return (
    <View style={[styles.orderCard, { padding: rs(15), borderRadius: rs(18) }]}>
      <Text style={[styles.orderTitle, { fontSize: rf(14) }]}>{title}</Text>
      <Text style={[styles.orderDescription, { fontSize: rf(12) }]}>
        {description}
      </Text>
      <View style={styles.statusPill}>
        <Text style={[styles.statusText, { fontSize: rf(10) }]}>
          {deliveredLabel}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: APP_COLORS.ivory,
  },
  header: {
    backgroundColor: APP_COLORS.deepMaroon,
  },
  title: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.gold,
  },
  orderCard: {
    backgroundColor: APP_COLORS.white,
    borderWidth: 1,
    borderColor: APP_COLORS.goldBorder,
    shadowColor: APP_COLORS.deepMaroon,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  orderTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  orderDescription: {
    ...APP_FONT_STYLES.body,
    color: APP_COLORS.textMuted,
    marginTop: 6,
  },
  statusPill: {
    alignSelf: 'flex-start',
    backgroundColor: APP_COLORS.successBg,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 12,
  },
  statusText: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.successText,
  },
});
