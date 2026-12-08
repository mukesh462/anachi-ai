import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  Mic,
  PhoneOff,
  ShoppingBag,
} from 'lucide-react-native';

import { AnachiAvatarHeader } from '@/components/ai/AnachiAvatarHeader';
import {
  AddressCollectionView,
  AiDisplayMode,
  AlternativesListView,
  CategoryGridView,
  InteractiveCartView,
  ListeningVoiceView,
  OrderSummaryView,
  SingleProductConfirmView,
  WelcomeIdleView,
} from '@/components/ai/AnachiDynamicViews';
import { GROCERY_CATALOG, GroceryCatalogItem } from '@/data/groceryCatalog';
import {
  DeliveryAddressState,
  LiveOrderSummary,
  OutOfStockState,
  ProposedOrCartItem,
} from '@/services/geminiLiveService';
import { useResponsive } from '@/utils/responsive';

export function LiveGroceryScreen() {
  const router = useRouter();
  const { rs, rf } = useResponsive();

  const [displayMode, setDisplayMode] = useState<AiDisplayMode>('welcome');
  const [isListeningUi, setIsListeningUi] = useState(false);
  const [activeQuery, setActiveQuery] = useState('');
  const [proposedItems, setProposedItems] = useState<ProposedOrCartItem[]>([]);
  const [listedProducts, setListedProducts] = useState<GroceryCatalogItem[]>([]);
  const [outOfStockInfo, setOutOfStockInfo] = useState<OutOfStockState | null>(null);
  const [cartItems, setCartItems] = useState<ProposedOrCartItem[]>([]);
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddressState>({
    name: '',
    street: '',
    area: '',
    confirmed: false,
  });
  const [lastOrder, setLastOrder] = useState<LiveOrderSummary | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const cartTotal = useMemo(
    () =>
      Math.round(
        cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
      ),
    [cartItems]
  );

  // Handle Android hardware back button with "Are you sure?" modal
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setShowExitConfirm(true);
      return true;
    });
    return () => sub.remove();
  }, []);

  const handleExitConfirmed = useCallback(() => {
    setShowExitConfirm(false);
    setIsListeningUi(false);
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [router]);

  const handleStartSpeaking = useCallback(() => {
    setIsListeningUi(true);
    setActiveQuery('ஆச்சி சிக்கன் மசாலா 100g இருக்கா?');
    setDisplayMode('listening');
  }, []);

  const handleSelectSuggestion = useCallback((prompt: string) => {
    setActiveQuery(prompt);
    setIsListeningUi(false);
    setOutOfStockInfo(null);
    setListedProducts([]);
    setProposedItems([]);

    if (prompt.includes('சிக்கன் மசாலா')) {
      const masala = GROCERY_CATALOG.find(
        (i) => i.id === 'aachi-chicken-masala'
      );
      if (masala) {
        setProposedItems([
          {
            itemId: masala.id,
            name: masala.nameEn,
            nameTa: masala.nameTa,
            quantity: 1,
            unit: masala.unit,
            price: masala.price,
            emoji: masala.emoji,
          },
        ]);
        setDisplayMode('single_product');
        return;
      }
    }

    if (prompt.includes('பிஸ்கட்ல')) {
      const biscuits = GROCERY_CATALOG.filter(
        (i) => i.category === 'biscuits'
      );
      setListedProducts(biscuits);
      setDisplayMode('category_grid');
      return;
    }

    // Out-of-stock alternative flow
    const alternatives = GROCERY_CATALOG.filter(
      (i) => i.category === 'biscuits'
    );
    setOutOfStockInfo({
      requestedItem: 'பட்டர் பிஸ்கட் (Butter Biscuit)',
      alternatives,
    });
    setDisplayMode('alternatives');
  }, []);

  const handleUpdateSingleQty = useCallback((delta: number) => {
    setProposedItems((prev) =>
      prev.map((item) => ({
        ...item,
        quantity: Math.max(1, item.quantity + delta),
      }))
    );
  }, []);

  const addCatalogItemToCart = useCallback(
    (item: GroceryCatalogItem, quantity = 1) => {
      setCartItems((prev) => {
        const next = [...prev];
        const idx = next.findIndex((c) => c.itemId === item.id);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantity: Number((next[idx].quantity + quantity).toFixed(2)),
          };
        } else {
          next.push({
            itemId: item.id,
            name: item.nameEn,
            nameTa: item.nameTa,
            quantity,
            unit: item.unit,
            price: item.price,
            emoji: item.emoji,
          });
        }
        return next;
      });
    },
    []
  );

  const handleConfirmSingleProduct = useCallback(() => {
    const target = proposedItems[0];
    if (target) {
      const catalogMatch = GROCERY_CATALOG.find((c) => c.id === target.itemId);
      if (catalogMatch) {
        addCatalogItemToCart(catalogMatch, target.quantity);
      }
      setProposedItems([]);
    }
    setDisplayMode('cart');
  }, [proposedItems, addCatalogItemToCart]);

  const handleAddFromGridOrAlt = useCallback(
    (item: GroceryCatalogItem) => {
      addCatalogItemToCart(item, 1);
      setListedProducts([]);
      setOutOfStockInfo(null);
      setDisplayMode('cart');
    },
    [addCatalogItemToCart]
  );

  const handleUpdateCartQty = useCallback((itemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.itemId === itemId
            ? {
                ...item,
                quantity: Math.max(0, Number((item.quantity + delta).toFixed(2))),
              }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const handleConfirmAddress = useCallback(() => {
    setDeliveryAddress((prev) => ({ ...prev, confirmed: true }));
    setDisplayMode('summary');
  }, []);

  const handleConfirmOrder = useCallback(() => {
    if (cartItems.length === 0) return;
    setLastOrder({
      orderId: `NK-${Math.floor(1000 + Math.random() * 9000)}`,
      items: cartItems,
      totalAmount: cartTotal,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    setCartItems([]);
    setDisplayMode('summary');
  }, [cartItems, cartTotal]);

  const handleDoneAfterOrder = useCallback(() => {
    setLastOrder(null);
    setActiveQuery('');
    setProposedItems([]);
    setListedProducts([]);
    setOutOfStockInfo(null);
    setDeliveryAddress({ name: '', street: '', area: '', confirmed: false });
    setIsListeningUi(false);
    setDisplayMode('welcome');
  }, []);

  const handleToggleBottomVoice = useCallback(() => {
    if (isListeningUi) {
      setIsListeningUi(false);
      setDisplayMode('welcome');
    } else {
      handleStartSpeaking();
    }
  }, [isListeningUi, handleStartSpeaking]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Bar: Back Button + Centered Pill Badge (No New Chat Button) */}
      <View style={[styles.topBar, { paddingHorizontal: rs(16), paddingVertical: rs(10) }]}>
        <Pressable
          style={({ pressed }) => [
            styles.backBtn,
            { width: rs(40), height: rs(40), borderRadius: rs(20) },
            pressed && { opacity: 0.75 },
          ]}
          onPress={() => setShowExitConfirm(true)}
          accessibilityLabel="Go back">
          <ChevronLeft size={rs(22)} color="#FACC15" />
        </Pressable>

        <View
          style={[
            styles.livePill,
            { paddingHorizontal: rs(14), paddingVertical: rs(7), borderRadius: rs(999) },
          ]}>
          <View
            style={[
              styles.liveDot,
              {
                backgroundColor: isListeningUi ? '#22C55E' : '#FACC15',
              },
            ]}
          />
          <Text style={[styles.livePillText, { fontSize: rf(11.5) }]}>
            ANACHI AI • LIVE
          </Text>
        </View>

        <View style={{ width: rs(40) }} />
      </View>

      {/* Main Dynamic Center Display Area */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: rs(18), paddingBottom: rs(24) },
        ]}
        showsVerticalScrollIndicator={false}>
        <View style={{ marginTop: rs(displayMode === 'welcome' ? 14 : 4), marginBottom: rs(16) }}>
          <AnachiAvatarHeader
            compact={displayMode !== 'welcome'}
            isListening={isListeningUi}
            showWaveform={isListeningUi || displayMode === 'listening'}
          />
        </View>

        {displayMode === 'welcome' && (
          <WelcomeIdleView
            onStartSpeaking={handleStartSpeaking}
            onSelectSuggestion={handleSelectSuggestion}
          />
        )}

        {displayMode === 'listening' && (
          <ListeningVoiceView
            transcript={activeQuery}
            assistantText=""
            isSpeaking={false}
            onSimulateQuery={handleSelectSuggestion}
          />
        )}

        {displayMode === 'single_product' && proposedItems[0] && (
          <SingleProductConfirmView
            userQuery={activeQuery}
            item={proposedItems[0]}
            onUpdateQty={handleUpdateSingleQty}
            onConfirm={handleConfirmSingleProduct}
          />
        )}

        {displayMode === 'category_grid' && (
          <CategoryGridView
            userQuery={activeQuery}
            products={listedProducts}
            onAddProduct={handleAddFromGridOrAlt}
          />
        )}

        {displayMode === 'alternatives' && outOfStockInfo && (
          <AlternativesListView
            outOfStock={outOfStockInfo}
            onAddAlternative={handleAddFromGridOrAlt}
          />
        )}

        {displayMode === 'cart' && (
          <InteractiveCartView
            cartItems={cartItems}
            cartTotal={cartTotal}
            onUpdateQty={handleUpdateCartQty}
            onProceedToAddress={() => setDisplayMode('address')}
            onProceedToSummary={() => setDisplayMode('summary')}
          />
        )}

        {displayMode === 'address' && (
          <AddressCollectionView
            address={deliveryAddress}
            onChangeAddress={setDeliveryAddress}
            onConfirmAddress={handleConfirmAddress}
          />
        )}

        {displayMode === 'summary' && (
          <OrderSummaryView
            cartItems={cartItems}
            cartTotal={cartTotal}
            lastOrder={lastOrder}
            onConfirmOrder={handleConfirmOrder}
            onDoneAfterOrder={handleDoneAfterOrder}
          />
        )}
      </ScrollView>

      {/* Bottom Voice / Quick Cart Bar (shown outside idle welcome screen) */}
      {displayMode !== 'welcome' && (
        <View style={[styles.bottomBar, { paddingHorizontal: rs(16), paddingVertical: rs(12), gap: rs(10) }]}>
          <Pressable
            style={[
              styles.voiceActionBtn,
              isListeningUi ? styles.voiceStopBtn : styles.voiceStartBtn,
              { flex: 1, paddingVertical: rs(12), borderRadius: rs(999) },
            ]}
            onPress={handleToggleBottomVoice}>
            {isListeningUi ? (
              <PhoneOff size={rs(17)} color="#FFFDF7" />
            ) : (
              <Mic size={rs(17)} color="#4A0404" />
            )}
            <Text
              style={[
                styles.voiceActionText,
                { color: isListeningUi ? '#FFFDF7' : '#4A0404', fontSize: rf(13.5) },
              ]}>
              {isListeningUi ? 'நிறுத்து • Stop' : 'பேசுங்கள் • Speak'}
            </Text>
          </Pressable>

          {cartItems.length > 0 && displayMode !== 'cart' && (
            <Pressable
              style={[styles.cartPillBtn, { paddingHorizontal: rs(14), paddingVertical: rs(11), borderRadius: rs(999) }]}
              onPress={() => setDisplayMode('cart')}>
              <ShoppingBag size={rs(16)} color="#4A0404" />
              <Text style={[styles.cartPillText, { fontSize: rf(12.5) }]}>
                {cartItems.length} • ₹{cartTotal}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {/* Back Arrow "Are you sure?" Confirmation Modal */}
      <Modal
        visible={showExitConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExitConfirm(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.confirmModalCard, { borderRadius: rs(22), padding: rs(20) }]}>
            <Text style={[styles.confirmModalTitle, { fontSize: rf(17) }]}>
              வெளியேற விரும்புகிறீர்களா?
            </Text>
            <Text style={[styles.confirmModalSub, { fontSize: rf(13.5), marginTop: rs(6) }]}>
              Are you sure you want to leave Anachi AI Live?
            </Text>

            <View style={[styles.confirmModalActions, { marginTop: rs(18), gap: rs(10) }]}>
              <Pressable
                style={[styles.stayBtn, { flex: 1, paddingVertical: rs(12), borderRadius: rs(12) }]}
                onPress={() => setShowExitConfirm(false)}>
                <Text style={[styles.stayBtnText, { fontSize: rf(14) }]}>
                  தொடரவும் • Stay
                </Text>
              </Pressable>

              <Pressable
                style={[styles.exitBtn, { flex: 1, paddingVertical: rs(12), borderRadius: rs(12) }]}
                onPress={handleExitConfirmed}>
                <Text style={[styles.exitBtnText, { fontSize: rf(14) }]}>
                  வெளியேறு • Exit
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#4A0404',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#4A0404',
  },
  backBtn: {
    backgroundColor: 'rgba(255, 253, 247, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#5C0A0A',
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.45)',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  livePillText: {
    color: '#FFFDF7',
    fontWeight: '900',
    letterSpacing: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3B060A',
    borderTopWidth: 1,
    borderTopColor: 'rgba(250, 204, 21, 0.2)',
  },
  voiceActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  voiceStartBtn: {
    backgroundColor: '#FACC15',
  },
  voiceStopBtn: {
    backgroundColor: '#DC2626',
  },
  voiceActionText: {
    fontWeight: '900',
  },
  cartPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFDF7',
  },
  cartPillText: {
    color: '#4A0404',
    fontWeight: '900',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  confirmModalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFDF7',
    borderWidth: 1.5,
    borderColor: '#FACC15',
  },
  confirmModalTitle: {
    color: '#4A0404',
    fontWeight: '900',
    textAlign: 'center',
  },
  confirmModalSub: {
    color: '#6B1218',
    opacity: 0.78,
    fontWeight: '600',
    textAlign: 'center',
  },
  confirmModalActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stayBtn: {
    backgroundColor: '#FACC15',
    alignItems: 'center',
  },
  stayBtnText: {
    color: '#4A0404',
    fontWeight: '900',
  },
  exitBtn: {
    backgroundColor: '#4A0404',
    alignItems: 'center',
  },
  exitBtnText: {
    color: '#FFFDF7',
    fontWeight: '800',
  },
});
