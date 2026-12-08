import { Redirect, useLocalSearchParams } from 'expo-router';

import { useAuthSession } from '@/context/AuthSessionContext';
import { UiCategory } from '@/data/nambaKadaiUiData';
import { HomeScreenView } from '@/screens/HomeScreenView';

const CATEGORY_TARGETS: UiCategory['target'][] = [
  'bestseller',
  'rice',
  'dairy',
  'masala',
  'vegfruits',
];

function isCategoryTarget(value: string): value is UiCategory['target'] {
  return CATEGORY_TARGETS.some((target) => target === value);
}

export default function HomeRoute() {
  const params = useLocalSearchParams<{
    loginSuccess?: string;
    section?: UiCategory['target'];
  }>();
  const { session, isReady, loadError } = useAuthSession();

  if (!isReady || loadError) return <Redirect href="/" />;
  if (!session) return <Redirect href="/welcome" />;

  const initialSection =
    typeof params.section === 'string' && isCategoryTarget(params.section)
      ? params.section
      : undefined;

  return (
    <HomeScreenView
      lang={session.lang}
      initialSection={initialSection}
      showLoginSuccessToast={params.loginSuccess === '1'}
    />
  );
}
