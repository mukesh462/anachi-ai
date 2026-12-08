import { useRouter } from 'expo-router';

import { WelcomeScreenView } from '@/screens/WelcomeScreenView';

export default function WelcomeRoute() {
  const router = useRouter();
  return <WelcomeScreenView onGetStarted={() => router.push('/login')} />;
}
