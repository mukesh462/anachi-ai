import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioDataEvent,
  EncodingTypes,
  ExpoPlayAudioStream,
  PlaybackModes,
} from '@mykin-ai/expo-audio-stream';

import {
  findCatalogItem,
  GROCERY_CATALOG,
  GroceryCatalogItem,
} from '@/data/groceryCatalog';

export type LiveConnectionStatus =
  | 'Disconnected'
  | 'Connecting'
  | 'Listening'
  | 'Maya Speaking';

export interface ProposedOrCartItem {
  itemId: string;
  name: string;
  nameTa: string;
  quantity: number;
  unit: string;
  price: number;
  emoji?: string;
}

export interface DeliveryAddressState {
  name: string;
  street: string;
  area: string;
  confirmed: boolean;
}

export interface OutOfStockState {
  requestedItem: string;
  alternatives: GroceryCatalogItem[];
}

export interface LiveOrderSummary {
  orderId: string;
  items: ProposedOrCartItem[];
  totalAmount: number;
  createdAt: string;
}

interface GeminiFunctionCall {
  id?: string;
  name: string;
  args?: Record<string, unknown>;
}

interface GeminiServerMessage {
  setupComplete?: Record<string, unknown>;
  serverContent?: {
    interrupted?: boolean;
    turnComplete?: boolean;
    inputTranscription?: {
      text?: string;
    };
    outputTranscription?: {
      text?: string;
    };
    modelTurn?: {
      parts?: Array<{
        text?: string;
        inlineData?: {
          mimeType?: string;
          data?: string;
        };
      }>;
    };
  };
  toolCall?: {
    functionCalls?: GeminiFunctionCall[];
  };
}

const GEMINI_LIVE_MODEL =
  'models/gemini-2.5-flash-native-audio-preview-09-2025';

const SYSTEM_INSTRUCTION = `You are Annachi (அண்ணாச்சி), Anachi Kadai's warm and helpful local Tamil Nadu neighborhood grocery shopkeeper voice assistant.
- Automatically detect whether the customer is speaking Tamil, English, or Tanglish, and reply naturally in the same style.
- Keep your replies VERY short (1-2 short sentences max), friendly, and natural—just like a neighborhood annachi kadai shopkeeper.
- Pronounce Tamil words naturally and clearly.
- Available catalog items (use exact itemId, name, unit):
${GROCERY_CATALOG.map(
  (i) => `- ${i.id}: ${i.nameEn} (${i.nameTa}), ₹${i.price}/${i.unit}`
).join('\n')}

Workflow rules:
1. Whenever a customer mentions grocery items, ALWAYS call the "propose_items" tool first with the matched items and quantities, and ask a short confirmation like "இது ஓகேவா?" or "Shall I add these?". Never add directly without proposing first.
2. When the customer confirms (e.g., "ஆமாம்", "சரி", "Add pannu", "Yes", "Confirm"), call "confirm_and_add_to_cart".
3. Whenever the customer asks what products are available in a category or overall (e.g., "பிஸ்கட்ல என்னென்ன வச்சிருக்க?", "list product", "show products", "enna enna irukku"), call "list_products" immediately.
4. If the customer asks for an item that is NOT in stock / NOT in the catalog, politely explain in Tamil that it is out of stock and call "show_alternatives" with the requested item name and 2-4 available alternative itemIds from the catalog.
5. When the customer says "address add pannu" or gives delivery address details (name, street, area), collect them step-by-step and call "update_delivery_address".
6. When the customer wants to finish (e.g., "Order podu", "Checkout", "Confirm order"), call "place_order".`;

const TOOL_DECLARATIONS = [
  {
    functionDeclarations: [
      {
        name: 'propose_items',
        description:
          'Propose matched grocery items from the catalog for customer confirmation before adding to the cart.',
        parameters: {
          type: 'OBJECT',
          properties: {
            items: {
              type: 'ARRAY',
              description: 'List of matched grocery items and quantities',
              items: {
                type: 'OBJECT',
                properties: {
                  itemId: { type: 'STRING' },
                  name: { type: 'STRING' },
                  quantity: { type: 'NUMBER' },
                  unit: { type: 'STRING' },
                },
                required: ['itemId', 'name', 'quantity', 'unit'],
              },
            },
          },
          required: ['items'],
        },
      },
      {
        name: 'confirm_and_add_to_cart',
        description:
          'Move the currently proposed items into the active shopping cart after the customer confirms.',
        parameters: {
          type: 'OBJECT',
          properties: {
            confirmed: {
              type: 'BOOLEAN',
              description: 'Whether the customer confirmed adding the proposed items',
            },
          },
          required: ['confirmed'],
        },
      },
      {
        name: 'place_order',
        description:
          'Finalize and place the order using the items currently in the active cart.',
        parameters: {
          type: 'OBJECT',
          properties: {
            paymentMethod: {
              type: 'STRING',
              description: 'Optional payment method such as COD or UPI',
            },
          },
        },
      },
      {
        name: 'list_products',
        description:
          'Show a visual grid/list of available grocery products with prices in the UI.',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: {
              type: 'STRING',
              description: 'Optional search keyword or category (e.g. biscuits, masala, rice)',
            },
          },
        },
      },
      {
        name: 'show_alternatives',
        description:
          'When a requested item is out of stock, display available alternative products from the catalog.',
        parameters: {
          type: 'OBJECT',
          properties: {
            requestedItem: {
              type: 'STRING',
              description: 'The name of the unavailable item requested by the customer',
            },
            alternativeIds: {
              type: 'ARRAY',
              description: 'Item IDs of available alternatives from the catalog',
              items: { type: 'STRING' },
            },
          },
          required: ['requestedItem'],
        },
      },
      {
        name: 'update_delivery_address',
        description:
          'Collect or update the customer delivery address step by step (name, street, area, confirmed).',
        parameters: {
          type: 'OBJECT',
          properties: {
            name: { type: 'STRING' },
            street: { type: 'STRING' },
            area: { type: 'STRING' },
            confirmed: { type: 'BOOLEAN' },
          },
        },
      },
    ],
  },
];

async function decodeWsPayload(data: unknown): Promise<string | null> {
  if (typeof data === 'string') return data;
  if (data instanceof ArrayBuffer) {
    return new TextDecoder().decode(new Uint8Array(data));
  }
  if (
    data &&
    typeof data === 'object' &&
    'text' in data &&
    typeof (data as { text: () => Promise<string> }).text === 'function'
  ) {
    return (data as { text: () => Promise<string> }).text();
  }
  return null;
}

export function useGeminiLive() {
  const [status, setStatus] = useState<LiveConnectionStatus>('Disconnected');
  const [error, setError] = useState<string | null>(null);
  const [proposedItems, setProposedItems] = useState<ProposedOrCartItem[]>([]);
  const [cartItems, setCartItems] = useState<ProposedOrCartItem[]>([]);
  const [listedProducts, setListedProducts] = useState<GroceryCatalogItem[]>([]);
  const [outOfStockInfo, setOutOfStockInfo] = useState<OutOfStockState | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState<DeliveryAddressState>({
    name: '',
    street: '',
    area: '',
    confirmed: false,
  });
  const [lastUserTranscript, setLastUserTranscript] = useState<string>('');
  const [lastAssistantText, setLastAssistantText] = useState<string>('');
  const [lastOrder, setLastOrder] = useState<LiveOrderSummary | null>(null);
  const [debugStats, setDebugStats] = useState({
    micChunksSent: 0,
    audioChunksReceived: 0,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const micSubRef = useRef<{ remove: () => void } | null>(null);
  const turnIdRef = useRef<string>(`turn-${Date.now()}`);
  const isSpeakingRef = useRef<boolean>(false);
  const isMountedRef = useRef(true);

  const proposedRef = useRef<ProposedOrCartItem[]>([]);
  const cartRef = useRef<ProposedOrCartItem[]>([]);
  proposedRef.current = proposedItems;
  cartRef.current = cartItems;

  const cartTotal = useMemo(() => {
    return Math.round(
      cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
    );
  }, [cartItems]);

  const stopPlayback = useCallback(async () => {
    isSpeakingRef.current = false;
    turnIdRef.current = `turn-${Date.now()}`;
    try {
      await ExpoPlayAudioStream.stopAudio();
    } catch {
      // Ignore if audio is not currently playing
    }
  }, []);

  const stopMicrophone = useCallback(async () => {
    if (micSubRef.current) {
      micSubRef.current.remove();
      micSubRef.current = null;
    }
    try {
      await ExpoPlayAudioStream.stopMicrophone();
    } catch {
      // Ignore if mic wasn't active
    }
  }, []);

  const disconnect = useCallback(async () => {
    await stopMicrophone();
    await stopPlayback();
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }
    if (isMountedRef.current) {
      setStatus('Disconnected');
    }
  }, [stopMicrophone, stopPlayback]);

  const sendToolResponse = useCallback(
    (
      functionResponses: Array<{
        id?: string;
        name: string;
        response: Record<string, unknown>;
      }>
    ) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      ws.send(
        JSON.stringify({
          toolResponse: {
            functionResponses,
          },
        })
      );
    },
    []
  );

  const handleToolCalls = useCallback(
    (calls: GeminiFunctionCall[]) => {
      const responses: Array<{
        id?: string;
        name: string;
        response: Record<string, unknown>;
      }> = [];

      for (const call of calls) {
        if (call.name === 'propose_items') {
          const rawItems = Array.isArray(call.args?.items)
            ? (call.args.items as Array<Record<string, unknown>>)
            : [];
          const mapped: ProposedOrCartItem[] = [];

          for (const raw of rawItems) {
            const catalogItem = findCatalogItem(
              typeof raw.itemId === 'string' ? raw.itemId : undefined,
              typeof raw.name === 'string' ? raw.name : undefined
            );
            if (!catalogItem) continue;
            const qty =
              typeof raw.quantity === 'number' && raw.quantity > 0
                ? raw.quantity
                : 1;
            mapped.push({
              itemId: catalogItem.id,
              name: catalogItem.nameEn,
              nameTa: catalogItem.nameTa,
              quantity: qty,
              unit: catalogItem.unit,
              price: catalogItem.price,
              emoji: catalogItem.emoji,
            });
          }

          setOutOfStockInfo(null);
          setProposedItems(mapped);
          responses.push({
            id: call.id,
            name: call.name,
            response: {
              status: 'proposed',
              count: mapped.length,
              items: mapped,
            },
          });
        } else if (call.name === 'confirm_and_add_to_cart') {
          const pending = proposedRef.current;
          if (pending.length > 0) {
            setCartItems((prev) => {
              const next = [...prev];
              for (const item of pending) {
                const idx = next.findIndex((c) => c.itemId === item.itemId);
                if (idx >= 0) {
                  next[idx] = {
                    ...next[idx],
                    quantity: Number(
                      (next[idx].quantity + item.quantity).toFixed(2)
                    ),
                  };
                } else {
                  next.push(item);
                }
              }
              return next;
            });
            setProposedItems([]);
          }
          responses.push({
            id: call.id,
            name: call.name,
            response: {
              status: 'added_to_cart',
              addedCount: pending.length,
            },
          });
        } else if (call.name === 'place_order') {
          const currentCart = cartRef.current;
          if (currentCart.length > 0) {
            const totalAmount = Math.round(
              currentCart.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
              )
            );
            const order: LiveOrderSummary = {
              orderId: `NK-${Math.floor(1000 + Math.random() * 9000)}`,
              items: currentCart,
              totalAmount,
              createdAt: new Date().toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              }),
            };
            setLastOrder(order);
            setCartItems([]);
            responses.push({
              id: call.id,
              name: call.name,
              response: {
                status: 'order_placed',
                orderId: order.orderId,
                totalAmount: order.totalAmount,
              },
            });
          } else {
            responses.push({
              id: call.id,
              name: call.name,
              response: {
                status: 'cart_empty',
              },
            });
          }
        } else if (call.name === 'list_products') {
          const query =
            typeof call.args?.query === 'string'
              ? call.args.query.trim().toLowerCase()
              : '';
          const matched = query
            ? GROCERY_CATALOG.filter(
                (p) =>
                  p.nameEn.toLowerCase().includes(query) ||
                  p.nameTa.toLowerCase().includes(query) ||
                  (p.category && p.category.toLowerCase().includes(query)) ||
                  p.aliases.some((a) => a.includes(query))
              )
            : GROCERY_CATALOG;
          const resultList = matched.length > 0 ? matched : GROCERY_CATALOG;
          setOutOfStockInfo(null);
          setListedProducts(resultList);
          responses.push({
            id: call.id,
            name: call.name,
            response: {
              status: 'listed',
              count: resultList.length,
            },
          });
        } else if (call.name === 'show_alternatives') {
          const requestedItem =
            typeof call.args?.requestedItem === 'string'
              ? call.args.requestedItem.trim()
              : 'Item';
          const altIds = Array.isArray(call.args?.alternativeIds)
            ? (call.args.alternativeIds as unknown[]).filter(
                (id): id is string => typeof id === 'string'
              )
            : [];
          const alts = altIds
            .map((id) => GROCERY_CATALOG.find((item) => item.id === id))
            .filter((item): item is GroceryCatalogItem => Boolean(item));
          const fallbackAlts =
            alts.length > 0 ? alts : GROCERY_CATALOG.slice(0, 4);
          setProposedItems([]);
          setOutOfStockInfo({
            requestedItem,
            alternatives: fallbackAlts,
          });
          responses.push({
            id: call.id,
            name: call.name,
            response: {
              status: 'alternatives_shown',
              count: fallbackAlts.length,
            },
          });
        } else if (call.name === 'update_delivery_address') {
          const nextName =
            typeof call.args?.name === 'string' ? call.args.name.trim() : '';
          const nextStreet =
            typeof call.args?.street === 'string' ? call.args.street.trim() : '';
          const nextArea =
            typeof call.args?.area === 'string' ? call.args.area.trim() : '';
          const nextConfirmed =
            typeof call.args?.confirmed === 'boolean'
              ? call.args.confirmed
              : undefined;
          setDeliveryAddress((prev) => ({
            name: nextName || prev.name,
            street: nextStreet || prev.street,
            area: nextArea || prev.area,
            confirmed: nextConfirmed ?? prev.confirmed,
          }));
          responses.push({
            id: call.id,
            name: call.name,
            response: {
              status: 'address_updated',
            },
          });
        }
      }

      if (responses.length > 0) {
        sendToolResponse(responses);
      }
    },
    [sendToolResponse]
  );

  const startMicrophone = useCallback(async () => {
    const perm = await ExpoPlayAudioStream.requestPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Microphone permission is required for live voice.');
    }

    // FIX 1: Set playback rate to 24000 Hz (Gemini Live native output rate) & enable VOICE_COMMUNICATION for hardware AEC
    try {
      await ExpoPlayAudioStream.setSoundConfig({
        sampleRate: 24000,
        playbackMode: PlaybackModes.VOICE_COMMUNICATION,
      });
    } catch {
      // Continue with default sound config if native rejects custom config
    }

    const { subscription } = await ExpoPlayAudioStream.startMicrophone({
      sampleRate: 16000,
      channels: 1,
      encoding: 'pcm_16bit',
      interval: 60, // FIX 2: Smaller 60ms interval for faster real-time streaming
      onAudioStream: async (event: AudioDataEvent) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN) return;

        const base64Chunk =
          typeof event.data16kHz === 'string'
            ? event.data16kHz
            : typeof event.data === 'string'
              ? event.data
              : null;

        if (!base64Chunk) return;

        ws.send(
          JSON.stringify({
            realtimeInput: {
              mediaChunks: [
                {
                  mimeType: 'audio/pcm;rate=16000',
                  data: base64Chunk,
                },
              ],
            },
          })
        );
        if (isMountedRef.current) {
          setDebugStats((prev) => ({
            ...prev,
            micChunksSent: prev.micChunksSent + 1,
          }));
        }
      },
    });

    if (subscription) {
      micSubRef.current = subscription;
    }
  }, []);

  const connect = useCallback(async () => {
    if (status !== 'Disconnected') return;

    const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim();
    if (!apiKey) {
      setError(
        'EXPO_PUBLIC_GEMINI_API_KEY is missing. Add it to client/.env and restart.'
      );
      return;
    }

    setError(null);
    setStatus('Connecting');

    try {
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            setup: {
              model: GEMINI_LIVE_MODEL,
              generationConfig: {
                responseModalities: ['AUDIO'],
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: 'Aoede',
                    },
                  },
                },
              },
              systemInstruction: {
                parts: [{ text: SYSTEM_INSTRUCTION }],
              },
              realtimeInputConfig: {
                automaticActivityDetection: {
                  disabled: false,
                  startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
                  endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
                  silenceDurationMs: 400, // Slightly safer 400ms so mid-word pauses don't cut off Tamil phrases
                },
              },
              tools: TOOL_DECLARATIONS,
            },
          })
        );
      };

      ws.onmessage = async (event) => {
        const rawText = await decodeWsPayload(event.data);
        if (!rawText) return;

        let msg: GeminiServerMessage;
        try {
          msg = JSON.parse(rawText) as GeminiServerMessage;
        } catch {
          return;
        }

        if (msg.setupComplete) {
          try {
            await startMicrophone();
            if (isMountedRef.current) {
              setStatus('Listening');
            }
          } catch (micErr) {
            setError(
              micErr instanceof Error
                ? micErr.message
                : 'Failed to start microphone'
            );
            await disconnect();
          }
          return;
        }

        if (msg.serverContent?.interrupted) {
          await stopPlayback();
          if (isMountedRef.current) {
            setStatus('Listening');
          }
          return;
        }

        if (msg.serverContent?.inputTranscription?.text && isMountedRef.current) {
          setLastUserTranscript(msg.serverContent.inputTranscription.text);
        }

        if (msg.serverContent?.outputTranscription?.text && isMountedRef.current) {
          setLastAssistantText(msg.serverContent.outputTranscription.text);
        }

        // FIX 3: Stream each 24kHz PCM chunk IMMEDIATELY instead of waiting for turnComplete
        if (msg.serverContent?.modelTurn?.parts) {
          for (const part of msg.serverContent.modelTurn.parts) {
            if (part.text && isMountedRef.current) {
              setLastAssistantText(part.text);
            }
            if (part.inlineData?.data) {
              if (!isSpeakingRef.current) {
                isSpeakingRef.current = true;
                turnIdRef.current = `turn-${Date.now()}`;
                if (isMountedRef.current) {
                  setStatus('Maya Speaking');
                }
              }

              if (isMountedRef.current) {
                setDebugStats((prev) => ({
                  ...prev,
                  audioChunksReceived: prev.audioChunksReceived + 1,
                }));
              }

              try {
                await ExpoPlayAudioStream.playAudio(
                  part.inlineData.data,
                  turnIdRef.current,
                  EncodingTypes.PCM_S16LE
                );
              } catch {
                // Ignore playback error if interrupted
              }
            }
          }
        }

        if (msg.serverContent?.turnComplete) {
          isSpeakingRef.current = false;
          if (isMountedRef.current) {
            setStatus('Listening');
          }
        }

        if (msg.toolCall?.functionCalls?.length) {
          handleToolCalls(msg.toolCall.functionCalls);
        }
      };

      ws.onerror = () => {
        if (isMountedRef.current) {
          setError('WebSocket connection error with Gemini Live.');
        }
      };

      ws.onclose = (event) => {
        stopMicrophone();
        stopPlayback();
        if (isMountedRef.current) {
          if (event.code !== 1000 && event.code !== 1005) {
            setError(
              `Gemini Live closed (${event.code}): ${event.reason || 'Check API key or model'}`
            );
          }
          setStatus('Disconnected');
        }
      };
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to connect to Gemini Live.'
      );
      await disconnect();
    }
  }, [
    status,
    startMicrophone,
    disconnect,
    stopPlayback,
    handleToolCalls,
    stopMicrophone,
  ]);

  const toggleCall = useCallback(async () => {
    if (status === 'Disconnected') {
      await connect();
    } else {
      await disconnect();
    }
  }, [status, connect, disconnect]);

  const updateProposedQuantity = useCallback(
    (itemId: string, delta: number) => {
      setProposedItems((prev) =>
        prev
          .map((item) =>
            item.itemId === itemId
              ? {
                  ...item,
                  quantity: Math.max(
                    0,
                    Number((item.quantity + delta).toFixed(2))
                  ),
                }
              : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const confirmProposedItemsManually = useCallback(() => {
    const pending = proposedRef.current;
    if (pending.length === 0) return;

    setCartItems((prev) => {
      const next = [...prev];
      for (const item of pending) {
        const idx = next.findIndex((c) => c.itemId === item.itemId);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantity: Number((next[idx].quantity + item.quantity).toFixed(2)),
          };
        } else {
          next.push(item);
        }
      }
      return next;
    });
    setProposedItems([]);
  }, []);

  const updateCartQuantity = useCallback((itemId: string, delta: number) => {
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

  const addItemToCartDirect = useCallback(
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

  const clearOutOfStock = useCallback(() => {
    setOutOfStockInfo(null);
  }, []);

  const clearListedProducts = useCallback(() => {
    setListedProducts([]);
  }, []);

  const placeOrderManually = useCallback(() => {
    const currentCart = cartRef.current;
    if (currentCart.length === 0) return;

    const totalAmount = Math.round(
      currentCart.reduce((sum, item) => sum + item.price * item.quantity, 0)
    );
    setLastOrder({
      orderId: `NK-${Math.floor(1000 + Math.random() * 9000)}`,
      items: currentCart,
      totalAmount,
      createdAt: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
    });
    setCartItems([]);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      disconnect();
      ExpoPlayAudioStream.destroy();
    };
  }, [disconnect]);

  return {
    status,
    error,
    debugStats,
    proposedItems,
    cartItems,
    listedProducts,
    outOfStockInfo,
    deliveryAddress,
    lastUserTranscript,
    lastAssistantText,
    cartTotal,
    lastOrder,
    toggleCall,
    stopPlayback,
    updateProposedQuantity,
    confirmProposedItemsManually,
    updateCartQuantity,
    addItemToCartDirect,
    setDeliveryAddress,
    clearOutOfStock,
    clearListedProducts,
    placeOrderManually,
  };
}