import { useRouter } from 'expo-router';

import { LoginScreenView } from '@/screens/LoginScreenView';

export default function LoginRoute() {
  const router = useRouter();
  return (
    <LoginScreenView
      onNext={(phone, lang) =>
        router.push({ pathname: '/otp', params: { phone, lang } })
      }
    />
  );
}
