import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  CheckCircle2,
  MapPin,
  Mic,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react-native';

import { ImageWithSkeleton } from '@/components/ui/ImageWithSkeleton';
import { GroceryCatalogItem } from '@/data/groceryCatalog';
import {
  DeliveryAddressState,
  LiveOrderSummary,
  OutOfStockState,
  ProposedOrCartItem,
} from '@/services/geminiLiveService';
import { useResponsive } from '@/utils/responsive';

export type AiDisplayMode =
  | 'welcome'
  | 'listening'
  | 'single_product'
  | 'category_grid'
  | 'alternatives'
  | 'cart'
  | 'address'
  | 'summary';

const SUGGESTION_PILLS = [
  'ஆச்சி சிக்கன் மசாலா 100g இருக்கா?',
  'பிஸ்கட்ல என்னென்ன வச்சிருக்க?',
  'பட்டர் பிஸ்கட் இருக்கா?',
];

function UserQueryBubble({ text }: { text: string }) {
  const { rs, rf } = useResponsive();
  if (!text) return null;
  return (
    <View style={[styles.userBubble, { borderRadius: rs(16), padding: rs(12) }]}>
      <Text style={[styles.userBubbleText, { fontSize: rf(13.5) }]}>
        “{text}”
      </Text>
    </View>
  );
}

function AnnachiBubble({ text }: { text: string }) {
  const { rs, rf } = useResponsive();
  return (
    <View
      style={[
        styles.annachiBubble,
        { borderRadius: rs(16), paddingHorizontal: rs(14), paddingVertical: rs(10) },
      ]}>
      <Text style={[styles.annachiBubbleText, { fontSize: rf(13.5) }]}>
        {text}
      </Text>
    </View>
  );
}

/* 1. Welcome & Idle State */
export function WelcomeIdleView({
  onStartSpeaking,
  onSelectSuggestion,
}: {
  onStartSpeaking: () => void;
  onSelectSuggestion: (prompt: string) => void;
}) {
  const { rs, rf } = useResponsive();

  return (
    <View style={styles.centeredSection}>
      <Text style={[styles.greetingTa, { fontSize: rf(20), lineHeight: rf(29) }]}>
        “நான் தான் உங்க அண்ணாச்சி!{'\n'}என்ன வேணும் உங்களுக்கு சொல்லுங்க...”
      </Text>
      <Text style={[styles.greetingEn, { fontSize: rf(12.5), marginTop: rs(6) }]}>
        I am your Annachi! Tell me what you need...
      </Text>

      <Pressable
        style={({ pressed }) => [
          styles.primaryYellowBtn,
          {
            marginTop: rs(22),
            paddingVertical: rs(14),
            paddingHorizontal: rs(28),
            borderRadius: rs(999),
          },
          pressed && styles.pressedBtn,
        ]}
        onPress={onStartSpeaking}>
        <Mic size={rs(20)} color="#4A0404" />
        <Text style={[styles.primaryYellowBtnText, { fontSize: rf(15.5) }]}>
          பேசத் தொடங்குங்கள் • Start Speaking
        </Text>
      </Pressable>

      <Text style={[styles.trySayingLabel, { fontSize: rf(11.5), marginTop: rs(22) }]}>
        இப்படிச் சொல்லிப் பாருங்கள்:
      </Text>

      <View style={[styles.pillsColumn, { marginTop: rs(10), gap: rs(8) }]}>
        {SUGGESTION_PILLS.map((pill) => (
          <Pressable
            key={pill}
            style={({ pressed }) => [
              styles.suggestionPill,
              {
                paddingHorizontal: rs(14),
                paddingVertical: rs(9),
                borderRadius: rs(999),
              },
              pressed && styles.pressedPill,
            ]}
            onPress={() => onSelectSuggestion(pill)}>
            <Sparkles size={rs(13)} color="#FACC15" />
            <Text style={[styles.suggestionPillText, { fontSize: rf(12.5) }]}>
              “{pill}”
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

/* 2. Active Voice Listening State */
export function ListeningVoiceView({
  transcript,
  assistantText,
  isSpeaking,
  onSimulateQuery,
}: {
  transcript: string;
  assistantText: string;
  isSpeaking: boolean;
  onSimulateQuery?: (prompt: string) => void;
}) {
  const { rs, rf } = useResponsive();

  return (
    <View style={[styles.listeningContainer, { gap: rs(14) }]}>
      <Pressable
        style={[
          styles.transcriptCard,
          { borderRadius: rs(18), padding: rs(16) },
        ]}
        onPress={() =>
          onSimulateQuery?.(transcript || 'ஆச்சி சிக்கன் மசாலா 100g இருக்கா?')
        }>
        <Text style={[styles.transcriptStatus, { fontSize: rf(11.5) }]}>
          {isSpeaking
            ? 'அண்ணாச்சி பேசுகிறார்... • Annachi Speaking'
            : 'கேட்டுக்கொண்டிருக்கிறேன்... • Listening'}
        </Text>
        <Text style={[styles.transcriptText, { fontSize: rf(16), marginTop: rs(8) }]}>
          {transcript
            ? `“${transcript}”`
            : '“ஆச்சி சிக்கன் மசாலா 100g இருக்கா?”'}
        </Text>
      </Pressable>

      {Boolean(assistantText) && <AnnachiBubble text={assistantText} />}
    </View>
  );
}

/* 3. Single Product Confirmation View */
export function SingleProductConfirmView({
  userQuery,
  item,
  onUpdateQty,
  onConfirm,
}: {
  userQuery: string;
  item: ProposedOrCartItem;
  onUpdateQty: (delta: number) => void;
  onConfirm: () => void;
}) {
  const { rs, rf } = useResponsive();

  return (
    <View style={{ gap: rs(12) }}>
      <UserQueryBubble text={userQuery || `${item.nameTa} ${item.unit} இருக்கா?`} />

      <View style={[styles.creamCard, { borderRadius: rs(20), padding: rs(16) }]}>
        <View style={[styles.productHeroBox, { borderRadius: rs(14), height: rs(116) }]}>
          {item.imageUrl ? (
            <ImageWithSkeleton
              uri={item.imageUrl}
              style={{ width: rs(96), height: rs(96), borderRadius: rs(12) }}
              contentFit="contain"
              fallbackEmoji={item.emoji || '🛒'}
              emojiSize={rf(46)}
            />
          ) : (
            <Text style={{ fontSize: rf(50) }}>{item.emoji || '🛒'}</Text>
          )}
          <View style={styles.stockBadge}>
            <Text style={[styles.stockBadgeText, { fontSize: rf(10.5) }]}>
              In Stock • கையிருப்பில் உள்ளது
            </Text>
          </View>
        </View>

        <View style={{ marginTop: rs(12) }}>
          <Text style={[styles.cardTitleTa, { fontSize: rf(17) }]}>
            {item.nameTa}
          </Text>
          <Text style={[styles.cardSubtitleEn, { fontSize: rf(13) }]}>
            {item.name} ({item.unit})
          </Text>
        </View>

        <View style={[styles.priceAndStepperRow, { marginTop: rs(14) }]}>
          <Text style={[styles.priceHighlight, { fontSize: rf(22) }]}>
            ₹{Math.round(item.price * item.quantity)}
          </Text>

          <View style={styles.stepperGroup}>
            <Pressable
              style={[styles.stepperBtn, { width: rs(32), height: rs(32) }]}
              onPress={() => onUpdateQty(-1)}>
              <Minus size={rs(15)} color="#4A0404" />
            </Pressable>
            <Text style={[styles.stepperValue, { fontSize: rf(14) }]}>
              {item.quantity}
            </Text>
            <Pressable
              style={[styles.stepperBtn, { width: rs(32), height: rs(32) }]}
              onPress={() => onUpdateQty(1)}>
              <Plus size={rs(15)} color="#4A0404" />
            </Pressable>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.cardYellowBtn,
            { marginTop: rs(14), paddingVertical: rs(12), borderRadius: rs(12) },
            pressed && styles.pressedBtn,
          ]}
          onPress={onConfirm}>
          <CheckCircle2 size={rs(18)} color="#4A0404" />
          <Text style={[styles.cardYellowBtnText, { fontSize: rf(14.5) }]}>
            கூடையில் சேர் • Add to Cart
          </Text>
        </Pressable>
      </View>

      <AnnachiBubble text="இது ஓகேவா? (Is this okay?)" />
    </View>
  );
}

/* 4. Vertical Product List View */
export function CategoryGridView({
  userQuery,
  products,
  onAddProduct,
}: {
  userQuery: string;
  products: GroceryCatalogItem[];
  onAddProduct: (item: GroceryCatalogItem, quantity?: number) => void;
}) {
  const { rs, rf } = useResponsive();
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  const adjustQty = (id: string, delta: number) => {
    setQuantities((prev) => ({
      ...prev,
      [id]: Math.max(1, (prev[id] || 1) + delta),
    }));
  };

  return (
    <View style={{ gap: rs(12) }}>
      <UserQueryBubble text={userQuery || 'பொருட்கள் காட்டுங்க'} />

      <View style={[styles.creamCard, { borderRadius: rs(18), padding: rs(12), gap: rs(10) }]}>
        {products.map((item) => {
          const qty = quantities[item.id] || 1;
          return (
            <View
              key={item.id}
              style={[
                styles.altRow,
                {
                  paddingVertical: rs(8),
                  paddingHorizontal: rs(6),
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(74, 4, 4, 0.08)',
                },
              ]}>
              <View
                style={[
                  styles.altEmojiBox,
                  { width: rs(52), height: rs(52), borderRadius: rs(12), overflow: 'hidden' },
                ]}>
                {item.imageUrl ? (
                  <ImageWithSkeleton
                    uri={item.imageUrl}
                    style={{ width: '100%', height: '100%', borderRadius: rs(12) }}
                    contentFit="contain"
                    fallbackEmoji={item.emoji || '🛍️'}
                    emojiSize={rf(24)}
                  />
                ) : (
                  <Text style={{ fontSize: rf(24) }}>{item.emoji || '🛍️'}</Text>
                )}
              </View>

              <View style={{ flex: 1 }}>
                <Text numberOfLines={2} style={[styles.altTitle, { fontSize: rf(13.5) }]}>
                  {item.nameEn}
                </Text>
                <Text numberOfLines={1} style={[styles.altMeta, { fontSize: rf(11.5) }]}>
                  {item.unit} • ₹{item.price}
                </Text>
              </View>

              <View style={styles.stepperGroup}>
                <Pressable
                  style={[styles.stepperBtn, { width: rs(26), height: rs(26) }]}
                  onPress={() => adjustQty(item.id, -1)}>
                  <Minus size={rs(13)} color="#4A0404" />
                </Pressable>
                <Text style={[styles.stepperValue, { fontSize: rf(13) }]}>{qty}</Text>
                <Pressable
                  style={[styles.stepperBtn, { width: rs(26), height: rs(26) }]}
                  onPress={() => adjustQty(item.id, 1)}>
                  <Plus size={rs(13)} color="#4A0404" />
                </Pressable>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.smallAddBtn,
                  { paddingHorizontal: rs(10), paddingVertical: rs(7), borderRadius: rs(8) },
                  pressed && styles.pressedBtn,
                ]}
                onPress={() => onAddProduct(item, qty)}>
                <Text style={[styles.smallAddBtnText, { fontSize: rf(11.5) }]}>
                  + சேர்
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/* 5. Out-of-Stock Alternatives List View */
export function AlternativesListView({
  outOfStock,
  onAddAlternative,
}: {
  outOfStock: OutOfStockState;
  onAddAlternative: (item: GroceryCatalogItem) => void;
}) {
  const { rs, rf } = useResponsive();

  return (
    <View style={{ gap: rs(12) }}>
      <AnnachiBubble
        text={`மன்னிக்கவும், ${outOfStock.requestedItem} இப்போது கையிருப்பில் இல்லை. அதற்கு பதிலாக இவை உள்ளன:`}
      />

      <View style={[styles.creamCard, { borderRadius: rs(18), padding: rs(14), gap: rs(10) }]}>
        <Text style={[styles.sectionHeaderLabel, { fontSize: rf(13) }]}>
          மாற்றுப் பொருட்கள் • Available Alternatives
        </Text>

        {outOfStock.alternatives.map((item) => (
          <View key={item.id} style={[styles.altRow, { paddingVertical: rs(8) }]}>
            <View style={[styles.altEmojiBox, { width: rs(44), height: rs(44), borderRadius: rs(10), overflow: 'hidden' }]}>
              {item.imageUrl ? (
                <ImageWithSkeleton
                  uri={item.imageUrl}
                  style={{ width: '100%', height: '100%', borderRadius: rs(10) }}
                  contentFit="contain"
                  fallbackEmoji={item.emoji || '📦'}
                  emojiSize={rf(20)}
                />
              ) : (
                <Text style={{ fontSize: rf(22) }}>{item.emoji || '📦'}</Text>
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.altTitle, { fontSize: rf(13.5) }]}>
                {item.nameEn}
              </Text>
              <Text style={[styles.altMeta, { fontSize: rf(11.5) }]}>
                {item.nameTa} • {item.unit}
              </Text>
            </View>
            <Text style={[styles.altPrice, { fontSize: rf(14) }]}>
              ₹{item.price}
            </Text>
            <Pressable
              style={({ pressed }) => [
                styles.smallAddBtn,
                { paddingHorizontal: rs(10), paddingVertical: rs(6), borderRadius: rs(8) },
                pressed && styles.pressedBtn,
              ]}
              onPress={() => onAddAlternative(item)}>
              <Text style={[styles.smallAddBtnText, { fontSize: rf(11.5) }]}>
                + சேர்
              </Text>
            </Pressable>
          </View>
        ))}
      </View>
    </View>
  );
}

/* 6. Interactive Cart & Quantity Adjustment View */
export function InteractiveCartView({
  cartItems,
  cartTotal,
  onUpdateQty,
  onProceedToAddress,
  onProceedToSummary,
}: {
  cartItems: ProposedOrCartItem[];
  cartTotal: number;
  onUpdateQty: (itemId: string, delta: number) => void;
  onProceedToAddress: () => void;
  onProceedToSummary: () => void;
}) {
  const { rs, rf } = useResponsive();

  return (
    <View style={{ gap: rs(12) }}>
      <AnnachiBubble text="கார்ட்ல ஆட் பண்ணிட்டேன்! (Added to cart)" />

      <View style={[styles.creamCard, { borderRadius: rs(20), padding: rs(16), gap: rs(10) }]}>
        <View style={styles.cartCardHeader}>
          <View style={styles.cartHeaderLeft}>
            <ShoppingBag size={rs(18)} color="#4A0404" />
            <Text style={[styles.sectionHeaderLabel, { fontSize: rf(15) }]}>
              உங்கள் கூடை • Your Cart
            </Text>
          </View>
          <Text style={[styles.priceHighlight, { fontSize: rf(18) }]}>
            ₹{cartTotal}
          </Text>
        </View>

        {cartItems.length === 0 ? (
          <Text style={[styles.emptyCardNote, { fontSize: rf(13) }]}>
            உங்கள் கூடை காலியாக உள்ளது. பொருட்களைச் சேர்க்கவும்.
          </Text>
        ) : (
          <>
            {cartItems.map((item) => (
              <View key={item.itemId} style={[styles.cartRow, { paddingVertical: rs(8) }]}>
                <View style={[styles.altEmojiBox, { width: rs(40), height: rs(40), borderRadius: rs(10), overflow: 'hidden' }]}>
                  {item.imageUrl ? (
                    <ImageWithSkeleton
                      uri={item.imageUrl}
                      style={{ width: '100%', height: '100%', borderRadius: rs(10) }}
                      contentFit="contain"
                      fallbackEmoji={item.emoji || '🛒'}
                      emojiSize={rf(18)}
                    />
                  ) : (
                    <Text style={{ fontSize: rf(20) }}>{item.emoji || '🛒'}</Text>
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.altTitle, { fontSize: rf(13.5) }]}>
                    {item.nameTa}
                  </Text>
                  <Text style={[styles.altMeta, { fontSize: rf(11.5) }]}>
                    {item.name} • ₹{item.price}/{item.unit}
                  </Text>
                </View>
                <View style={styles.stepperGroup}>
                  <Pressable
                    style={[styles.stepperBtn, { width: rs(28), height: rs(28) }]}
                    onPress={() => onUpdateQty(item.itemId, -1)}>
                    <Minus size={rs(13)} color="#4A0404" />
                  </Pressable>
                  <Text style={[styles.stepperValue, { fontSize: rf(13) }]}>
                    {item.quantity}
                  </Text>
                  <Pressable
                    style={[styles.stepperBtn, { width: rs(28), height: rs(28) }]}
                    onPress={() => onUpdateQty(item.itemId, 1)}>
                    <Plus size={rs(13)} color="#4A0404" />
                  </Pressable>
                </View>
              </View>
            ))}

            <View style={[styles.cartActionsRow, { marginTop: rs(6), gap: rs(8) }]}>
              <Pressable
                style={[styles.outlineMaroonBtn, { flex: 1, paddingVertical: rs(11), borderRadius: rs(12) }]}
                onPress={onProceedToAddress}>
                <MapPin size={rs(15)} color="#4A0404" />
                <Text style={[styles.outlineMaroonBtnText, { fontSize: rf(12.5) }]}>
                  அட்ரஸ் சேர்
                </Text>
              </Pressable>

              <Pressable
                style={[styles.cardYellowBtn, { flex: 1.2, paddingVertical: rs(11), borderRadius: rs(12) }]}
                onPress={onProceedToSummary}>
                <Text style={[styles.cardYellowBtnText, { fontSize: rf(13) }]}>
                  சுருக்கம் • Summary
                </Text>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/* 7. Conversational Address Collection View */
export function AddressCollectionView({
  address,
  onChangeAddress,
  onConfirmAddress,
}: {
  address: DeliveryAddressState;
  onChangeAddress: (next: DeliveryAddressState) => void;
  onConfirmAddress: () => void;
}) {
  const { rs, rf } = useResponsive();
  const [draftInput, setDraftInput] = useState('');

  const currentStep = !address.name
    ? 'name'
    : !address.street
      ? 'street'
      : !address.area
        ? 'area'
        : 'confirm';

  const handleSubmitStep = () => {
    const val = draftInput.trim();
    if (!val) return;
    if (currentStep === 'name') {
      onChangeAddress({ ...address, name: val });
    } else if (currentStep === 'street') {
      onChangeAddress({ ...address, street: val });
    } else if (currentStep === 'area') {
      onChangeAddress({ ...address, area: val });
    }
    setDraftInput('');
  };

  return (
    <View style={{ gap: rs(10) }}>
      <UserQueryBubble text="அட்ரஸ் ஆட் பண்ணு" />

      <AnnachiBubble text="சரிங்க! உங்கள் பெயர் என்ன?" />
      {Boolean(address.name) && <UserQueryBubble text={address.name} />}

      {Boolean(address.name) && (
        <AnnachiBubble text="தெரு பெயர் மற்றும் வீட்டு எண் சொல்லுங்க?" />
      )}
      {Boolean(address.street) && <UserQueryBubble text={address.street} />}

      {Boolean(address.street) && (
        <AnnachiBubble text="ஏரியா / பகுதி எது?" />
      )}
      {Boolean(address.area) && <UserQueryBubble text={address.area} />}

      {currentStep !== 'confirm' ? (
        <View style={[styles.addressInputRow, { borderRadius: rs(14), padding: rs(8) }]}>
          <TextInput
            value={draftInput}
            onChangeText={setDraftInput}
            placeholder={
              currentStep === 'name'
                ? 'பெயர் (e.g. Karthik)'
                : currentStep === 'street'
                  ? 'தெரு / வீட்டு எண் (e.g. 12 Gandhi St)'
                  : 'ஏரியா (e.g. Perungudi, Chennai)'
            }
            placeholderTextColor="#9CA3AF"
            style={[styles.addressInput, { fontSize: rf(13.5) }]}
            onSubmitEditing={handleSubmitStep}
          />
          <Pressable
            style={[styles.smallAddBtn, { paddingHorizontal: rs(14), paddingVertical: rs(9), borderRadius: rs(10) }]}
            onPress={handleSubmitStep}>
            <Text style={[styles.smallAddBtnText, { fontSize: rf(12.5) }]}>
              அனுப்பு
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.creamCard, { borderRadius: rs(18), padding: rs(16), gap: rs(8) }]}>
          <Text style={[styles.sectionHeaderLabel, { fontSize: rf(14) }]}>
            இந்த அட்ரஸ் ஓகேவா? • Confirm Address
          </Text>
          <Text style={[styles.altTitle, { fontSize: rf(14) }]}>{address.name}</Text>
          <Text style={[styles.altMeta, { fontSize: rf(13) }]}>
            {address.street}, {address.area}
          </Text>
          <Pressable
            style={[styles.cardYellowBtn, { marginTop: rs(6), paddingVertical: rs(12), borderRadius: rs(12) }]}
            onPress={onConfirmAddress}>
            <CheckCircle2 size={rs(17)} color="#4A0404" />
            <Text style={[styles.cardYellowBtnText, { fontSize: rf(14) }]}>
              சரி, இதுதான் அட்ரஸ் • Confirm
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/* 8. Final Order Summary View (No Shop Logo Header, No Payment Gateway) */
export function OrderSummaryView({
  cartItems,
  cartTotal,
  lastOrder,
  onConfirmOrder,
  onDoneAfterOrder,
}: {
  cartItems: ProposedOrCartItem[];
  cartTotal: number;
  lastOrder: LiveOrderSummary | null;
  onConfirmOrder: () => void;
  onDoneAfterOrder: () => void;
}) {
  const { rs, rf } = useResponsive();

  if (lastOrder && cartItems.length === 0) {
    return (
      <View style={[styles.creamCard, { borderRadius: rs(22), padding: rs(20), gap: rs(12), alignItems: 'center' }]}>
        <CheckCircle2 size={rs(44)} color="#16A34A" />
        <Text style={[styles.summaryTitle, { fontSize: rf(18) }]}>
          ஆர்டர் உறுதிசெய்யப்பட்டது!
        </Text>
        <Text style={[styles.altMeta, { fontSize: rf(13), textAlign: 'center' }]}>
          Order #{lastOrder.orderId} • {lastOrder.items.length} items • ₹{lastOrder.totalAmount}
        </Text>
        <Pressable
          style={[styles.cardYellowBtn, { width: '100%', paddingVertical: rs(13), borderRadius: rs(12), marginTop: rs(4) }]}
          onPress={onDoneAfterOrder}>
          <Text style={[styles.cardYellowBtnText, { fontSize: rf(14.5) }]}>
            முடிந்தது • Done
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={[styles.creamCard, { borderRadius: rs(22), padding: rs(18), gap: rs(12) }]}>
      <Text style={[styles.summaryTitle, { fontSize: rf(18) }]}>
        Summary • சுருக்கம்
      </Text>

      <View style={styles.summaryDivider} />

      {cartItems.map((item) => (
        <View key={item.itemId} style={[styles.summaryRow, { paddingVertical: rs(6) }]}>
          <View style={[styles.altEmojiBox, { width: rs(38), height: rs(38), borderRadius: rs(10), overflow: 'hidden' }]}>
            {item.imageUrl ? (
              <ImageWithSkeleton
                uri={item.imageUrl}
                style={{ width: '100%', height: '100%', borderRadius: rs(10) }}
                contentFit="contain"
                fallbackEmoji={item.emoji || '🛍️'}
                emojiSize={rf(18)}
              />
            ) : (
              <Text style={{ fontSize: rf(19) }}>{item.emoji || '🛍️'}</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.altTitle, { fontSize: rf(13.5) }]}>
              {item.nameTa}
            </Text>
            <Text style={[styles.altMeta, { fontSize: rf(11.5) }]}>
              {item.unit} × {item.quantity} qty
            </Text>
          </View>
          <Text style={[styles.altPrice, { fontSize: rf(14.5) }]}>
            ₹{Math.round(item.price * item.quantity)}
          </Text>
        </View>
      ))}

      <View style={styles.summaryDashedDivider} />

      <View style={styles.totalRow}>
        <Text style={[styles.totalLabel, { fontSize: rf(17) }]}>
          மொத்தம் (Total)
        </Text>
        <Text style={[styles.totalValue, { fontSize: rf(21) }]}>
          ₹{cartTotal}
        </Text>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.cardYellowBtn,
          { paddingVertical: rs(14), borderRadius: rs(14), marginTop: rs(4) },
          pressed && styles.pressedBtn,
        ]}
        onPress={onConfirmOrder}>
        <Text style={[styles.cardYellowBtnText, { fontSize: rf(15) }]}>
          உறுதிப்படுத்துக • Confirm Order
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  centeredSection: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  greetingTa: {
    color: '#FACC15',
    fontWeight: '800',
    textAlign: 'center',
  },
  greetingEn: {
    color: 'rgba(255, 253, 247, 0.78)',
    fontWeight: '600',
    textAlign: 'center',
  },
  primaryYellowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: '#FACC15',
    shadowColor: '#FACC15',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  primaryYellowBtnText: {
    color: '#4A0404',
    fontWeight: '900',
  },
  pressedBtn: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  trySayingLabel: {
    color: 'rgba(255, 253, 247, 0.65)',
    fontWeight: '600',
  },
  pillsColumn: {
    width: '100%',
    alignItems: 'center',
  },
  suggestionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: 'rgba(255, 253, 247, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.35)',
  },
  pressedPill: {
    backgroundColor: 'rgba(250, 204, 21, 0.2)',
  },
  suggestionPillText: {
    color: '#FFFDF7',
    fontWeight: '600',
  },
  listeningContainer: {
    width: '100%',
  },
  transcriptCard: {
    backgroundColor: 'rgba(255, 253, 247, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.4)',
  },
  transcriptStatus: {
    color: '#FACC15',
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  transcriptText: {
    color: '#FFFDF7',
    fontWeight: '700',
    lineHeight: 24,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: 'rgba(255, 253, 247, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 253, 247, 0.22)',
    maxWidth: '90%',
  },
  userBubbleText: {
    color: '#FFFDF7',
    fontWeight: '700',
  },
  annachiBubble: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(250, 204, 21, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(250, 204, 21, 0.45)',
    maxWidth: '92%',
  },
  annachiBubbleText: {
    color: '#FEF3C7',
    fontWeight: '700',
  },
  creamCard: {
    backgroundColor: '#FFFDF7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 6,
  },
  productHeroBox: {
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  stockBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  stockBadgeText: {
    color: '#166534',
    fontWeight: '800',
  },
  cardTitleTa: {
    color: '#4A0404',
    fontWeight: '900',
  },
  cardSubtitleEn: {
    color: '#6B1218',
    opacity: 0.72,
    fontWeight: '600',
    marginTop: 2,
  },
  priceAndStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceHighlight: {
    color: '#4A0404',
    fontWeight: '900',
  },
  stepperGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF3C7',
    borderRadius: 10,
    padding: 4,
  },
  stepperBtn: {
    backgroundColor: '#FACC15',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    color: '#4A0404',
    fontWeight: '800',
    minWidth: 22,
    textAlign: 'center',
  },
  cardYellowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FACC15',
  },
  cardYellowBtnText: {
    color: '#4A0404',
    fontWeight: '900',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  gridCard: {
    width: '48.2%',
    backgroundColor: '#FFFDF7',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.16,
    shadowRadius: 6,
    elevation: 4,
  },
  gridThumb: {
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridTitle: {
    color: '#4A0404',
    fontWeight: '800',
  },
  gridSub: {
    color: '#6B1218',
    opacity: 0.7,
    fontWeight: '600',
    marginTop: 2,
  },
  gridFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  gridPrice: {
    color: '#4A0404',
    fontWeight: '900',
  },
  smallAddBtn: {
    backgroundColor: '#FACC15',
  },
  smallAddBtnText: {
    color: '#4A0404',
    fontWeight: '900',
  },
  sectionHeaderLabel: {
    color: '#4A0404',
    fontWeight: '900',
  },
  altRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(107, 18, 24, 0.1)',
  },
  altEmojiBox: {
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  altTitle: {
    color: '#4A0404',
    fontWeight: '800',
  },
  altMeta: {
    color: '#6B1218',
    opacity: 0.7,
    fontWeight: '600',
    marginTop: 1,
  },
  altPrice: {
    color: '#4A0404',
    fontWeight: '900',
    marginRight: 4,
  },
  cartCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyCardNote: {
    color: '#6B1218',
    opacity: 0.7,
    fontWeight: '600',
    paddingVertical: 12,
  },
  cartRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(107, 18, 24, 0.1)',
  },
  cartActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  outlineMaroonBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1.5,
    borderColor: '#4A0404',
    backgroundColor: '#FEF3C7',
  },
  outlineMaroonBtnText: {
    color: '#4A0404',
    fontWeight: '800',
  },
  addressInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFDF7',
  },
  addressInput: {
    flex: 1,
    color: '#4A0404',
    fontWeight: '600',
    paddingHorizontal: 8,
  },
  summaryTitle: {
    color: '#4A0404',
    fontWeight: '900',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: 'rgba(107, 18, 24, 0.12)',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  summaryDashedDivider: {
    borderBottomWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(107, 18, 24, 0.25)',
    marginVertical: 4,
  },
  totalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    color: '#4A0404',
    fontWeight: '900',
  },
  totalValue: {
    color: '#4A0404',
    fontWeight: '900',
  },
});
