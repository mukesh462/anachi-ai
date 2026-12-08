import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';

import { useAuthSession } from '@/context/AuthSessionContext';
import { AppLang } from '@/data/nambaKadaiUiData';
import { OtpScreenView } from '@/screens/OtpScreenView';

export default function OtpRoute() {
  const router = useRouter();
  const params = useLocalSearchParams<{ phone?: string; lang?: AppLang }>();
  const { saveSession } = useAuthSession();
  const phone = typeof params.phone === 'string' ? params.phone : '';
  const lang: AppLang = params.lang === 'ta' ? 'ta' : 'en';

  if (!phone) return <Redirect href="/login" />;

  return (
    <OtpScreenView
      phone={phone}
      initialLang={lang}
      onBack={() => router.back()}
      onVerified={async () => {
        await saveSession({ phone, lang });
        router.dismissAll();
        router.replace({ pathname: '/home', params: { loginSuccess: '1' } });
      }}
    />
  );
}
