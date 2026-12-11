import React, { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useAuthSession } from '@/context/AuthSessionContext';
import { CartScreenView } from '@/screens/CartScreenView';
import { HomeScreenView } from '@/screens/HomeScreenView';
import { LoginScreenView } from '@/screens/LoginScreenView';
import { OtpScreenView } from '@/screens/OtpScreenView';
import { SearchScreenView } from '@/screens/SearchScreenView';
import { SplashScreenView } from '@/screens/SplashScreenView';
import { WelcomeScreenView } from '@/screens/WelcomeScreenView';

type Step = 'splash' | 'welcome' | 'login' | 'otp' | 'home' | 'search';

export default function HomeScreen() {
  const router = useRouter();
  const { session, isReady, saveSession, clearSession } = useAuthSession();
  const [step, setStep] = useState<Step>('splash');
  const [phone, setPhone] = useState('9876543210');
  const [lang, setLang] = useState<'en' | 'ta'>('en');
  const [justLoggedIn, setJustLoggedIn] = useState(false);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);

  useEffect(() => {
    if (!isReady || !session) return;
    setPhone(session.phone);
    setLang(session.lang);
    if (step === 'welcome' || step === 'login' || step === 'otp') {
      setStep('home');
    }
  }, [isReady, session, step]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (step === 'search') {
        setStep('home');
        return true;
      }
      if (step === 'otp') {
        setStep('login');
        return true;
      }
      if (step === 'login') {
        setStep('welcome');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [step]);

  const updateCartQty = (productId: string, delta: number) => {
    setCart((prev) => {
      const next = Math.max(0, (prev[productId] || 0) + delta);
      if (next === 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: next };
    });
  };

  if (step === 'splash') {
    return (
      <SplashScreenView
        onFinish={() => {
          if (isReady && session) {
            setPhone(session.phone);
            setLang(session.lang);
            setStep('home');
          } else {
            setStep('welcome');
          }
        }}
      />
    );
  }

  if (step === 'welcome') {
    return <WelcomeScreenView onGetStarted={() => setStep('login')} />;
  }

  if (step === 'login') {
    return (
      <LoginScreenView
        onNext={(mobile, selectedLang) => {
          setPhone(mobile);
          setLang(selectedLang);
          setStep('otp');
        }}
      />
    );
  }

  if (step === 'otp') {
    return (
      <OtpScreenView
        phone={phone}
        initialLang={lang}
        onBack={() => setStep('login')}
        onVerified={async (payload) => {
          await saveSession({
            phone,
            lang: payload?.customer?.preferredLang ?? lang,
            token: payload?.token,
            customer: payload?.customer,
          });
          setJustLoggedIn(true);
          setStep('home');
        }}
      />
    );
  }

  return (
    <View style={styles.root}>
      {step === 'search' ? (
        <SearchScreenView
          lang={lang}
          cart={cart}
          onUpdateQty={updateCartQty}
          onOpenCart={() => setCartOpen(true)}
          onBack={() => {
            setJustLoggedIn(false);
            setStep('home');
          }}
          onAskAnachiAi={() => router.push('/live')}
        />
      ) : (
        <HomeScreenView
          lang={lang}
          userName={session?.customer?.name ?? undefined}
          phone={phone}
          showLoginSuccessToast={justLoggedIn}
          showBottomDock
          cart={cart}
          onUpdateQty={updateCartQty}
          onOpenCart={() => setCartOpen(true)}
          onOpenSearch={() => {
            setJustLoggedIn(false);
            setStep('search');
          }}
          onOpenAnachiAi={() => router.push('/live')}
          onLogout={async () => {
            await clearSession();
            setJustLoggedIn(false);
            setStep('login');
          }}
        />
      )}

      {cartOpen && (
        <View style={styles.cartOverlay}>
          <CartScreenView
            cart={cart}
            lang={lang}
            userName={session?.customer?.name ?? undefined}
            phone={phone}
            onUpdateQty={updateCartQty}
            onClearCart={() => setCart({})}
            onBack={() => setCartOpen(false)}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  cartOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
  },
});
