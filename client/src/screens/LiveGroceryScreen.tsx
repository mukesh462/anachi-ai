import React, { useCallback, useEffect, useState } from 'react';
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
import { GroceryCatalogItem } from '@/data/groceryCatalog';
import { annachiAiApi } from '@/services/apiClient';
import {
  ANNACHI_OPENING_GREETING,
  useGeminiLive,
} from '@/services/geminiLiveService';
import { useResponsive } from '@/utils/responsive';

export function LiveGroceryScreen() {
  const router = useRouter();
  const { rs, rf } = useResponsive();

  const {
    status,
    error,
    proposedItems,
    cartItems,
    listedProducts,
    outOfStockInfo,
    deliveryAddress,
    lastUserTranscript,
    lastAssistantText,
    cartTotal,
    lastOrder,
    backendUiState,
    savedAddresses,
    pagination,
    activeBrand,
    openingGreeting,
    connect,
    disconnect,
    toggleCall,
    sendTextTurn,
    applyBackendUiState,
    updateProposedQuantity,
    setDeliveryAddress,
    clearOutOfStock,
    clearListedProducts,
  } = useGeminiLive();

  const [displayMode, setDisplayMode] = useState<AiDisplayMode>('welcome');
  const [activeQuery, setActiveQuery] = useState('');
  const [showExitConfirm, setShowExitConfirm] = useState(false);

  const isConnected = status !== 'Disconnected';
  const isListeningUi = status === 'Listening';
  const isSpeakingUi = status === 'Maya Speaking';

  // Auto-connect on screen load so Annachi greets immediately and keeps mic active
  useEffect(() => {
    connect();
  }, [connect]);

  // Sync backend UI state transitions from voice or text tool calls
  useEffect(() => {
    const nextMode = backendUiState?.mode || backendUiState?.displayMode;
    if (nextMode) {
      setDisplayMode(nextMode);
    }
  }, [backendUiState]);

  useEffect(() => {
    if (lastUserTranscript) {
      setActiveQuery(lastUserTranscript);
    }
  }, [lastUserTranscript]);

  // Handle Android hardware back button with "Are you sure?" modal
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setShowExitConfirm(true);
      return true;
    });
    return () => sub.remove();
  }, []);

  const handleExitConfirmed = useCallback(async () => {
    setShowExitConfirm(false);
    await disconnect();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  }, [disconnect, router]);

  const handleStartSpeaking = useCallback(async () => {
    if (status === 'Disconnected') {
      await connect();
    }
    setDisplayMode('listening');
  }, [status, connect]);

  const handleSelectSuggestion = useCallback(
    async (prompt: string) => {
      setActiveQuery(prompt);
      setDisplayMode('listening');
      await sendTextTurn(prompt);
    },
    [sendTextTurn]
  );

  const handleUpdateSingleQty = useCallback(
    (delta: number) => {
      const target = proposedItems[0];
      if (!target) return;
      updateProposedQuantity(target.itemId, delta);
    },
    [proposedItems, updateProposedQuantity]
  );

  const handleConfirmSingleProduct = useCallback(async () => {
    const target = proposedItems[0];
    if (!target) return;
    try {
      const res = await annachiAiApi.runTool('confirm_and_add_to_cart', {
        productId: Number(target.itemId),
        quantity: target.quantity,
      });
      if (res.data?.uiState) {
        applyBackendUiState(res.data.uiState);
      }
      setDisplayMode('summary');
    } catch {
      setDisplayMode('summary');
    }
  }, [proposedItems, applyBackendUiState]);

  const handleAddFromGridOrAlt = useCallback(
    async (item: GroceryCatalogItem, quantity = 1) => {
      try {
        const res = await annachiAiApi.runTool('confirm_and_add_to_cart', {
          productId: Number(item.id),
          quantity,
        });
        if (res.data?.uiState) {
          applyBackendUiState(res.data.uiState);
        }
        clearListedProducts();
        clearOutOfStock();
        setDisplayMode('summary');
      } catch {
        setDisplayMode('summary');
      }
    },
    [applyBackendUiState, clearListedProducts, clearOutOfStock]
  );

  const handleLoadMoreBrandProducts = useCallback(async () => {
    if (!activeBrand || !pagination?.hasNextPage) return;
    try {
      const res = await annachiAiApi.runTool('list_products', {
        brand: activeBrand,
        page: pagination.page + 1,
        limit: pagination.limit,
      });
      if (res.data?.uiState) {
        applyBackendUiState(res.data.uiState);
      }
    } catch {
      // Handled gracefully
    }
  }, [activeBrand, pagination, applyBackendUiState]);

  const handleUpdateCartQty = useCallback(
    async (itemId: string, delta: number) => {
      const existing = cartItems.find((c) => c.itemId === itemId);
      const nextQty = Math.max(0, (existing?.quantity || 0) + delta);
      try {
        const cart = await annachiAiApi.updateCartItem(Number(itemId), nextQty);
        applyBackendUiState({ displayMode: 'cart', cart });
      } catch {
        // Ignore transient update error
      }
    },
    [cartItems, applyBackendUiState]
  );

  const handleProceedToAddress = useCallback(async () => {
    try {
      const res = await annachiAiApi.runTool('list_addresses', {});
      if (res.data?.uiState) {
        applyBackendUiState(res.data.uiState);
      }
    } catch {
      // Fallback to address view
    }
    setDisplayMode('address');
  }, [applyBackendUiState]);

  const handleConfirmAddress = useCallback(() => {
    setDeliveryAddress((prev) => ({ ...prev, confirmed: true }));
    setDisplayMode('summary');
  }, [setDeliveryAddress]);

  const handleConfirmOrder = useCallback(async () => {
    if (cartItems.length === 0) return;
    const defaultAddr =
      savedAddresses.find((a) => a.isDefault) || savedAddresses[0];
    try {
      const res = await annachiAiApi.runTool('place_order', {
        addressId: defaultAddr?.id,
      });
      if (res.data?.uiState) {
        applyBackendUiState(res.data.uiState);
      }
      setDisplayMode('summary');
    } catch {
      // Handled by backend fallback
    }
  }, [cartItems.length, savedAddresses, applyBackendUiState]);

  const handleDoneAfterOrder = useCallback(() => {
    setActiveQuery('');
    setDisplayMode(isConnected ? 'listening' : 'welcome');
  }, [isConnected]);

  const handleToggleBottomVoice = useCallback(async () => {
    await toggleCall();
  }, [toggleCall]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {/* Top Bar: Back Button + Centered Pill Badge */}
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
                backgroundColor: isListeningUi
                  ? '#22C55E'
                  : isSpeakingUi
                    ? '#38BDF8'
                    : '#FACC15',
              },
            ]}
          />
          <Text style={[styles.livePillText, { fontSize: rf(11.5) }]}>
            {status === 'Connecting'
              ? 'CONNECTING...'
              : isSpeakingUi
                ? 'ANNACHI SPEAKING'
                : isListeningUi
                  ? 'ANACHI AI • LIVE'
                  : 'ANACHI AI'}
          </Text>
        </View>

        <View style={{ width: rs(40) }} />
      </View>

      {error && (
        <View style={[styles.errorBanner, { marginHorizontal: rs(18), padding: rs(10), borderRadius: rs(12) }]}>
          <Text style={[styles.errorBannerText, { fontSize: rf(12) }]}>{error}</Text>
        </View>
      )}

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
            isSpeaking={isSpeakingUi}
            showWaveform={isSpeakingUi}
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
            assistantText={lastAssistantText || openingGreeting || ANNACHI_OPENING_GREETING}
            isSpeaking={isSpeakingUi}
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
          <View>
            <CategoryGridView
              userQuery={activeQuery}
              products={listedProducts}
              onAddProduct={handleAddFromGridOrAlt}
            />
            {pagination?.hasNextPage && (
              <Pressable
                style={[
                  styles.showMoreBtn,
                  { marginTop: rs(12), paddingVertical: rs(12), borderRadius: rs(14) },
                ]}
                onPress={handleLoadMoreBrandProducts}>
                <Text style={[styles.showMoreBtnText, { fontSize: rf(13.5) }]}>
                  இன்னும் வேற காட்டு • Show More ({pagination.page}/{pagination.totalPages})
                </Text>
              </Pressable>
            )}
          </View>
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
            onProceedToAddress={handleProceedToAddress}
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

      {/* Bottom Voice / Quick Cart Bar */}
      {displayMode !== 'welcome' && (
        <View style={[styles.bottomBar, { paddingHorizontal: rs(16), paddingVertical: rs(12), gap: rs(10) }]}>
          <Pressable
            style={[
              styles.voiceActionBtn,
              isConnected ? styles.voiceStopBtn : styles.voiceStartBtn,
              { flex: 1, paddingVertical: rs(12), borderRadius: rs(999) },
            ]}
            onPress={handleToggleBottomVoice}>
            {isConnected ? (
              <PhoneOff size={rs(17)} color="#FFFDF7" />
            ) : (
              <Mic size={rs(17)} color="#4A0404" />
            )}
            <Text
              style={[
                styles.voiceActionText,
                { color: isConnected ? '#FFFDF7' : '#4A0404', fontSize: rf(13.5) },
              ]}>
              {isConnected ? 'நிறுத்து • Stop' : 'பேசுங்கள் • Speak'}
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
  errorBanner: {
    backgroundColor: 'rgba(220, 38, 38, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.5)',
    marginBottom: 8,
  },
  errorBannerText: {
    color: '#FECACA',
    fontWeight: '700',
    textAlign: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  showMoreBtn: {
    backgroundColor: 'rgba(250, 204, 21, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.45)',
    alignItems: 'center',
  },
  showMoreBtnText: {
    color: '#FACC15',
    fontWeight: '800',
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
