import { Redirect, useRouter } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AllCategoriesGrid } from '@/components/home/AllCategoriesGrid';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { useResponsive } from '@/utils/responsive';

export default function CategoriesRoute() {
  const router = useRouter();
  const { rs, rf, wp } = useResponsive();
  const { session, isReady, loadError } = useAuthSession();

  if (!isReady || loadError) return <Redirect href="/" />;
  if (!session) return <Redirect href="/welcome" />;

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View
        style={[
          styles.header,
          { paddingHorizontal: wp(5), paddingVertical: rs(16) },
        ]}>
        <Text style={[styles.title, { fontSize: rf(19) }]}>
          {session.lang === 'ta' ? 'அனைத்து பிரிவுகள்' : 'Shop by category'}
        </Text>
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: wp(5),
          paddingTop: rs(18),
          paddingBottom: rs(120),
        }}>
        <AllCategoriesGrid
          lang={session.lang}
          onSelectCategory={(target) =>
            router.navigate({ pathname: '/home', params: { section: target } })
          }
        />
      </ScrollView>
    </SafeAreaView>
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
});
