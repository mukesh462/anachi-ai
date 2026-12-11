import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AudioDataEvent,
  EncodingTypes,
  ExpoPlayAudioStream,
  PlaybackModes,
} from '@mykin-ai/expo-audio-stream';

import { GroceryCatalogItem } from '@/data/groceryCatalog';
import {
  AiPaginationDto,
  AiSessionConfigDto,
  AiUiStateDto,
  annachiAiApi,
  ApiProduct,
  CustomerAddressDto,
} from '@/services/apiClient';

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
  imageUrl?: string;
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
    inputTranscription?: { text?: string };
    outputTranscription?: { text?: string };
    modelTurn?: {
      parts?: Array<{
        text?: string;
        inlineData?: { mimeType?: string; data?: string };
      }>;
    };
  };
  toolCall?: {
    functionCalls?: GeminiFunctionCall[];
  };
}

export const ANNACHI_OPENING_GREETING =
  'வணக்கம், உங்களுக்கு என்ன பொருள் தேவைப்படுது?';

const GEMINI_LIVE_MODEL =
  'models/gemini-2.5-flash-native-audio-preview-12-2025';

const FALLBACK_SYSTEM_INSTRUCTION = `You are the respectful automated voice assistant representing Annachi Kadai (அண்ணாச்சி கடை).
- Always follow the polite "Vaanga/Ponga" (வாங்க / போங்க) Tamil protocol.
- All Tamil words MUST be strictly in Tamil Unicode script (zero Tanglish phonetic reading).
- Keep replies to 1-2 short sentences.
- Greet immediately upon load with: "${ANNACHI_OPENING_GREETING}" and keep the mic open.`;

const FALLBACK_TOOLS = [
  {
    functionDeclarations: [
      {
        name: 'propose_items',
        description: 'Query SQL DB for specific grocery product(s).',
        parameters: {
          type: 'OBJECT',
          properties: {
            query: { type: 'STRING' },
            quantity: { type: 'NUMBER' },
          },
          required: ['query'],
        },
      },
      {
        name: 'list_products',
        description: 'Filter products by brand or query with LIMIT/OFFSET pagination.',
        parameters: {
          type: 'OBJECT',
          properties: {
            brand: { type: 'STRING' },
            query: { type: 'STRING' },
            page: { type: 'NUMBER' },
            limit: { type: 'NUMBER' },
          },
        },
      },
      {
        name: 'confirm_and_add_to_cart',
        description: 'Add product to active SQL cart.',
        parameters: {
          type: 'OBJECT',
          properties: {
            productId: { type: 'NUMBER' },
            quantity: { type: 'NUMBER' },
          },
        },
      },
      {
        name: 'list_addresses',
        description: 'Retrieve saved addresses for current user.',
        parameters: { type: 'OBJECT', properties: {} },
      },
      {
        name: 'add_address',
        description: 'Create new address after all required fields are collected.',
        parameters: {
          type: 'OBJECT',
          properties: {
            buildingName: { type: 'STRING' },
            buildingType: { type: 'STRING' },
            completeAddress: { type: 'STRING' },
            receiverName: { type: 'STRING' },
            receiverPhone: { type: 'STRING' },
          },
          required: [
            'buildingName',
            'buildingType',
            'completeAddress',
            'receiverName',
            'receiverPhone',
          ],
        },
      },
      {
        name: 'place_order',
        description: 'Validate cart, save order in SQL, and return OrderID.',
        parameters: {
          type: 'OBJECT',
          properties: {
            addressId: { type: 'NUMBER' },
          },
          required: ['addressId'],
        },
      },
    ],
  },
];

export function mapApiProductToCatalogItem(p: ApiProduct): GroceryCatalogItem {
  return {
    id: String(p.id),
    nameEn: p.name,
    nameTa: p.name,
    aliases: [p.name, p.brand].filter(Boolean),
    category: p.category,
    price: Math.round(Number(p.price) || 0),
    unit: p.unit,
    imageUrl: (Array.isArray(p.images) && p.images[0]) || p.imageUrl || undefined,
    emoji: '🛒',
  };
}

async function decodeWsPayload(data: unknown): Promise<string | null> {
  if (typeof data === 'string') return data;
  if (data instanceof Blob) {
    return data.text();
  }
  if (data instanceof ArrayBuffer) {
    return new TextDecoder().decode(new Uint8Array(data));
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
  const [backendUiState, setBackendUiState] = useState<AiUiStateDto | null>(null);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddressDto[]>([]);
  const [pagination, setPagination] = useState<AiPaginationDto | null>(null);
  const [activeBrand, setActiveBrand] = useState<string>('');
  const [openingGreeting, setOpeningGreeting] = useState<string>(
    ANNACHI_OPENING_GREETING
  );

  const wsRef = useRef<WebSocket | null>(null);
  const micSubRef = useRef<{ remove: () => void } | null>(null);
  const turnIdRef = useRef<string>(`turn-${Date.now()}`);
  const isSpeakingRef = useRef<boolean>(false);
  const isMountedRef = useRef(true);
  const statusRef = useRef<LiveConnectionStatus>('Disconnected');
  statusRef.current = status;
  const playbackQueueRef = useRef<Promise<void>>(Promise.resolve());
  const sessionConfigRef = useRef<AiSessionConfigDto | null>(null);
  const proposedRef = useRef<ProposedOrCartItem[]>([]);
  proposedRef.current = proposedItems;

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

  const applyBackendUiState = useCallback(
    (uiState: AiUiStateDto | null | undefined) => {
      if (!uiState) return;
      setBackendUiState(uiState);

      if (uiState.product) {
        setOutOfStockInfo(null);
        setProposedItems([
          {
            itemId: String(uiState.product.id),
            name: uiState.product.name,
            nameTa: uiState.product.name,
            quantity: uiState.quantity || 1,
            unit: uiState.product.unit,
            price: Math.round(Number(uiState.product.price) || 0),
            imageUrl:
              (Array.isArray(uiState.product.images) &&
                uiState.product.images[0]) ||
              uiState.product.imageUrl ||
              undefined,
            emoji: '🛒',
          },
        ]);
      }

      if (Array.isArray(uiState.products)) {
        setListedProducts(uiState.products.map(mapApiProductToCatalogItem));
      }
      if (uiState.pagination) {
        setPagination(uiState.pagination);
      }
      if (uiState.brand) {
        setActiveBrand(uiState.brand);
      }

      if (uiState.cart && Array.isArray(uiState.cart.items)) {
        setCartItems(
          uiState.cart.items.map((item) => ({
            itemId: String(item.productId),
            name: item.product?.name || `Item #${item.productId}`,
            nameTa: item.product?.name || `Item #${item.productId}`,
            quantity: item.quantity,
            unit: item.product?.unit || '1 pc',
            price: Math.round(Number(item.product?.price) || 0),
            imageUrl:
              (Array.isArray(item.product?.images) &&
                item.product?.images[0]) ||
              item.product?.imageUrl ||
              undefined,
            emoji: '🛒',
          }))
        );
      }

      if (Array.isArray(uiState.addresses)) {
        setSavedAddresses(uiState.addresses);
        const def =
          uiState.defaultAddress ||
          uiState.addresses.find((a) => a.isDefault) ||
          uiState.addresses[0];
        if (def) {
          setDeliveryAddress({
            name: def.receiverName,
            street: def.completeAddress,
            area: def.areaTitle || def.buildingName || '',
            confirmed: false,
          });
        }
      }

      if (uiState.order) {
        setLastOrder({
          orderId: uiState.order.orderNumber,
          items: (uiState.order.items || []).map((i) => ({
            itemId: String(i.productId),
            name: i.productName,
            nameTa: i.productName,
            quantity: i.quantity,
            unit: i.unit,
            price: Math.round(Number(i.price) || 0),
            emoji: '🛒',
          })),
          totalAmount: Math.round(Number(uiState.order.totalAmount) || 0),
          createdAt: new Date(uiState.order.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
        });
      }
    },
    []
  );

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
          toolResponse: { functionResponses },
        })
      );
    },
    []
  );

  const handleToolCalls = useCallback(
    async (calls: GeminiFunctionCall[]) => {
      const responses: Array<{
        id?: string;
        name: string;
        response: Record<string, unknown>;
      }> = [];

      for (const call of calls) {
        const args = { ...((call.args || {}) as Record<string, unknown>) };

        // If confirming proposed item without explicit productId, attach the current proposed productId
        if (
          call.name === 'confirm_and_add_to_cart' &&
          !args.productId &&
          proposedRef.current[0]
        ) {
          args.productId = Number(proposedRef.current[0].itemId);
          args.quantity = args.quantity || proposedRef.current[0].quantity;
        }

        try {
          const apiRes = await annachiAiApi.runTool(call.name, args);
          if (apiRes.data?.uiState) {
            applyBackendUiState(apiRes.data.uiState);
          }
          responses.push({
            id: call.id,
            name: call.name,
            response: apiRes.success
              ? apiRes.data.result || { ok: true }
              : {
                  error: apiRes.data?.error || 'Tool failed',
                  fallbackReply: apiRes.message,
                },
          });
        } catch {
          responses.push({
            id: call.id,
            name: call.name,
            response: {
              error: 'SQL/Service failure',
              fallbackReply:
                'மன்னிச்சுக்கோங்க, அதை இப்ப பண்ண முடியல. அப்புறம் ட்ரை பண்ணுவோமா?',
            },
          });
        }
      }

      if (responses.length > 0) {
        sendToolResponse(responses);
      }
    },
    [applyBackendUiState, sendToolResponse]
  );

  const startMicrophone = useCallback(async () => {
    const perm = await ExpoPlayAudioStream.requestPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Microphone permission is required for live voice.');
    }

    try {
      await ExpoPlayAudioStream.setSoundConfig({
        sampleRate: 24000 as unknown as 16000,
        playbackMode: PlaybackModes.VOICE_PROCESSING,
      });
    } catch {
      // Continue with default sound config if rejected
    }

    const { subscription } = await ExpoPlayAudioStream.startMicrophone({
      sampleRate: 16000,
      channels: 1,
      encoding: 'pcm_16bit',
      interval: 60,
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
      },
    });

    if (subscription) {
      micSubRef.current = subscription;
    }
  }, []);

  const connect = useCallback(async () => {
    if (statusRef.current !== 'Disconnected') return;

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
      let activeInstruction = FALLBACK_SYSTEM_INSTRUCTION;
      let activeTools: Array<Record<string, unknown>> = FALLBACK_TOOLS;
      let greeting = ANNACHI_OPENING_GREETING;

      try {
        const cfg = await annachiAiApi.getSessionConfig();
        sessionConfigRef.current = cfg;
        activeInstruction = cfg.systemInstruction || FALLBACK_SYSTEM_INSTRUCTION;
        activeTools = [{ functionDeclarations: cfg.tools }];
        greeting = cfg.openingGreeting || ANNACHI_OPENING_GREETING;
        if (isMountedRef.current) {
          setOpeningGreeting(greeting);
        }
      } catch {
        // Use fallback instruction if offline/unauthenticated
      }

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
                thinkingConfig: {
                  thinkingBudget: 0,
                },
                speechConfig: {
                  voiceConfig: {
                    prebuiltVoiceConfig: {
                      voiceName: 'Aoede',
                    },
                  },
                },
              },
              systemInstruction: {
                parts: [{ text: activeInstruction }],
              },
              realtimeInputConfig: {
                automaticActivityDetection: {
                  disabled: false,
                  startOfSpeechSensitivity: 'START_SENSITIVITY_HIGH',
                  endOfSpeechSensitivity: 'END_SENSITIVITY_HIGH',
                  prefixPaddingMs: 100,
                  silenceDurationMs: 450,
                },
              },
              tools: activeTools,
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
              setLastAssistantText(greeting);
            }
            ws.send(
              JSON.stringify({
                clientContent: {
                  turns: [
                    {
                      role: 'user',
                      parts: [
                        {
                          text: `Greet the customer immediately with: "${greeting}"`,
                        },
                      ],
                    },
                  ],
                  turnComplete: true,
                },
              })
            );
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

              const chunkData = part.inlineData.data;
              const chunkTurnId = turnIdRef.current;

              playbackQueueRef.current = playbackQueueRef.current.then(async () => {
                if (!isMountedRef.current || turnIdRef.current !== chunkTurnId) {
                  return;
                }
                try {
                  await ExpoPlayAudioStream.playAudio(
                    chunkData,
                    chunkTurnId,
                    EncodingTypes.PCM_S16LE
                  );
                } catch {
                  // Ignore playback error if interrupted
                }
              });
            }
          }
        }

        if (msg.serverContent?.turnComplete) {
          playbackQueueRef.current = playbackQueueRef.current.then(() => {
            isSpeakingRef.current = false;
            if (isMountedRef.current && statusRef.current !== 'Disconnected') {
              setStatus('Listening');
            }
          });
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
  }, [disconnect, handleToolCalls, startMicrophone, stopMicrophone, stopPlayback]);

  const toggleCall = useCallback(async () => {
    if (statusRef.current === 'Disconnected') {
      await connect();
    } else {
      await disconnect();
    }
  }, [connect, disconnect]);

  const sendTextTurn = useCallback(async (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setLastUserTranscript(clean);

    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          clientContent: {
            turns: [{ role: 'user', parts: [{ text: clean }] }],
            turnComplete: true,
          },
        })
      );
    }
  }, []);

  const updateProposedQuantity = useCallback((itemId: string, delta: number) => {
    setProposedItems((prev) =>
      prev.map((item) =>
        item.itemId === itemId
          ? {
              ...item,
              quantity: Math.max(1, Number((item.quantity + delta).toFixed(2))),
            }
          : item
      )
    );
  }, []);

  const clearOutOfStock = useCallback(() => {
    setOutOfStockInfo(null);
  }, []);

  const clearListedProducts = useCallback(() => {
    setListedProducts([]);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      disconnect();
    };
  }, [disconnect]);

  return {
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
    stopPlayback,
    updateProposedQuantity,
    setDeliveryAddress,
    clearOutOfStock,
    clearListedProducts,
  };
}
