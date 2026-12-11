import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TurboModuleRegistry,
  View,
} from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { Crosshair, MapPin } from 'lucide-react-native';

import { APP_COLORS } from '@/constants/appTheme';

export interface GeoPlaceResult {
  id: string;
  title: string;
  subtitle: string;
  lat: number;
  lng: number;
}

const ZEPTO_STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';

interface MapLibreCameraHandle {
  flyTo?: (options: {
    center: [number, number];
    zoom?: number;
    duration?: number;
  }) => void;
  setCamera?: (options: {
    centerCoordinate: [number, number];
    zoomLevel?: number;
    animationDuration?: number;
  }) => void;
}

interface MapLibreModuleShape {
  Map?: React.ComponentType<Record<string, unknown>>;
  MapView?: React.ComponentType<Record<string, unknown>>;
  Camera?: React.ComponentType<
    Record<string, unknown> & { ref?: React.Ref<MapLibreCameraHandle> }
  >;
  default?: MapLibreModuleShape;
}

interface MapRegionChangePayload {
  nativeEvent?: {
    center?: [number, number];
    userInteraction?: boolean;
  };
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    isUserInteraction?: boolean;
  };
}

function getMapLibreModule(): MapLibreModuleShape | null {
  if (Platform.OS === 'web') return null;
  try {
    if (TurboModuleRegistry.get('MLRNCameraModule') == null) {
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('@maplibre/maplibre-react-native') as MapLibreModuleShape;
    return mod?.default ?? mod;
  } catch {
    return null;
  }
}

const LOCAL_CHENNAI_PLACES: GeoPlaceResult[] = [
  {
    id: 'perungudi',
    title: 'Perungudi',
    subtitle: 'Perungudi, Chennai, Tamil Nadu 600096, India',
    lat: 12.9654,
    lng: 80.2461,
  },
  {
    id: 'perumbakkam',
    title: 'Perumbakkam',
    subtitle: 'Perumbakkam, Sholinganallur, Chennai, Tamil Nadu, India',
    lat: 12.9056,
    lng: 80.2007,
  },
  {
    id: 'perambur',
    title: 'Perambur',
    subtitle: 'Perambur, Chennai, Tamil Nadu, India',
    lat: 13.1187,
    lng: 80.2337,
  },
  {
    id: 'perungalathur',
    title: 'Perungalathur',
    subtitle: 'Perungalathur, Chennai, Tamil Nadu, India',
    lat: 12.9048,
    lng: 80.0956,
  },
  {
    id: 'adyar',
    title: 'Adyar',
    subtitle: 'Adyar, Chennai, Tamil Nadu 600020, India',
    lat: 13.0012,
    lng: 80.2565,
  },
  {
    id: 'velachery',
    title: 'Velachery',
    subtitle: 'Velachery, Chennai, Tamil Nadu 600042, India',
    lat: 12.9815,
    lng: 80.218,
  },
  {
    id: 'thiruvanmiyur',
    title: 'Thiruvanmiyur',
    subtitle: 'Thiruvanmiyur, Chennai, Tamil Nadu 600041, India',
    lat: 12.983,
    lng: 80.2594,
  },
];

export async function searchOpenStreetMapPlaces(
  query: string
): Promise<GeoPlaceResult[]> {
  const q = query.trim().toLowerCase();
  const localMatches = q
    ? LOCAL_CHENNAI_PLACES.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q)
      )
    : [];

  if (q.length < 2) return localMatches;

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
        query
      )}&countrycodes=in&limit=5`,
      {
        headers: {
          'User-Agent': 'AnachiKadaiApp/1.0',
        },
      }
    );
    if (!res.ok) return localMatches;
    const data = (await res.json()) as Array<{
      place_id: number;
      display_name: string;
      lat: string;
      lon: string;
    }>;
    const remote: GeoPlaceResult[] = data.map((item) => {
      const parts = item.display_name.split(',');
      return {
        id: String(item.place_id),
        title: parts[0]?.trim() || item.display_name,
        subtitle: item.display_name,
        lat: Number(item.lat),
        lng: Number(item.lon),
      };
    });
    return remote.length > 0 ? remote : localMatches;
  } catch {
    return localMatches;
  }
}

export async function reverseGeocodeOpenStreetMap(
  lat: number,
  lng: number
): Promise<{ title: string; subtitle: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`,
      {
        headers: {
          'User-Agent': 'AnachiKadaiApp/1.0',
        },
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: {
          road?: string;
          suburb?: string;
          city?: string;
          state_district?: string;
        };
      };
      if (data.display_name) {
        const title =
          data.address?.road ||
          data.address?.suburb ||
          data.display_name.split(',')[0] ||
          'Selected Location';
        return { title, subtitle: data.display_name };
      }
    }
  } catch {
    // Offline fallback
  }

  return {
    title: 'Current Location',
    subtitle: `Lat ${lat.toFixed(4)}, Lng ${lng.toFixed(4)} • Chennai, Tamil Nadu`,
  };
}

interface OpenStreetMapPickerProps {
  lat: number;
  lng: number;
  areaLabel?: string;
  onChangeCoords: (nextLat: number, nextLng: number) => void;
  onRecenter: () => void;
}

function getTouchDistance(
  touches: readonly { pageX: number; pageY: number }[]
): number {
  const [a, b] = touches;
  const dx = a.pageX - b.pageX;
  const dy = a.pageY - b.pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

function FallbackVectorMap({
  lat,
  lng,
  areaLabel,
  onChangeCoords,
  onRecenter,
}: Required<OpenStreetMapPickerProps>) {
  const panAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const panOffsetRef = useRef({ x: 0, y: 0 });
  const scaleRef = useRef(1);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const coordsRef = useRef({ lat, lng, onChangeCoords });
  coordsRef.current = { lat, lng, onChangeCoords };

  useEffect(() => {
    panOffsetRef.current = { x: 0, y: 0 };
    scaleRef.current = 1;
    Animated.parallel([
      Animated.spring(panAnim, { toValue: { x: 0, y: 0 }, useNativeDriver: true }),
      Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
    ]).start();
  }, [areaLabel, panAnim, scaleAnim]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          const touches = evt.nativeEvent.touches;
          if (touches && touches.length >= 2) {
            pinchStartDistRef.current = getTouchDistance(touches);
            pinchStartScaleRef.current = scaleRef.current;
          } else {
            pinchStartDistRef.current = null;
          }
        },
        onPanResponderMove: (evt, gesture) => {
          const touches = evt.nativeEvent.touches;
          if (touches && touches.length >= 2) {
            const dist = getTouchDistance(touches);
            if (pinchStartDistRef.current && pinchStartDistRef.current > 0) {
              const nextScale = Math.max(
                0.75,
                Math.min(2.4, pinchStartScaleRef.current * (dist / pinchStartDistRef.current))
              );
              scaleRef.current = nextScale;
              scaleAnim.setValue(nextScale);
            }
            return;
          }
          panAnim.setValue({
            x: Math.max(-380, Math.min(380, panOffsetRef.current.x + gesture.dx)),
            y: Math.max(-380, Math.min(380, panOffsetRef.current.y + gesture.dy)),
          });
        },
        onPanResponderRelease: (_, gesture) => {
          pinchStartDistRef.current = null;
          panOffsetRef.current = {
            x: Math.max(-380, Math.min(380, panOffsetRef.current.x + gesture.dx)),
            y: Math.max(-380, Math.min(380, panOffsetRef.current.y + gesture.dy)),
          };
          if (Math.abs(gesture.dx) > 4 || Math.abs(gesture.dy) > 4) {
            const { lat: curLat, lng: curLng, onChangeCoords: emit } = coordsRef.current;
            const zoomFactor = 1 / scaleRef.current;
            emit(
              Number((curLat + (gesture.dy / 256) * 0.0045 * zoomFactor).toFixed(5)),
              Number((curLng - (gesture.dx / 256) * 0.0045 * zoomFactor).toFixed(5))
            );
          }
        },
      }),
    [panAnim, scaleAnim]
  );

  return (
    <View style={styles.mapContainer}>
      <View style={styles.panSurface} {...panResponder.panHandlers}>
        <Animated.View
          style={[
            styles.svgCanvas,
            {
              transform: [
                { translateX: panAnim.x },
                { translateY: panAnim.y },
                { scale: scaleAnim },
              ],
            },
          ]}>
          <Svg width={1400} height={1400} viewBox="0 0 1400 1400">
            <Rect x="0" y="0" width="1400" height="1400" fill="#EDF1F7" />
            <Rect x="120" y="140" width="220" height="160" rx="14" fill="#E2E8F0" />
            <Rect x="410" y="150" width="200" height="150" rx="14" fill="#DCFCE7" />
            <Rect x="680" y="130" width="240" height="170" rx="14" fill="#E2E8F0" />
            <Rect x="130" y="380" width="210" height="180" rx="14" fill="#E2E8F0" />
            <Rect x="420" y="390" width="220" height="170" rx="14" fill="#FEF9E7" />
            <Rect x="710" y="380" width="210" height="180" rx="14" fill="#DCFCE7" />
            <Rect x="120" y="640" width="220" height="190" rx="14" fill="#FEF9E7" />
            <Rect x="420" y="630" width="210" height="200" rx="14" fill="#E2E8F0" />
            <Rect x="700" y="640" width="230" height="180" rx="14" fill="#E2E8F0" />
            <Line x1="0" y1="340" x2="1400" y2="340" stroke="#FFFFFF" strokeWidth="18" />
            <Line x1="0" y1="600" x2="1400" y2="600" stroke="#FFFFFF" strokeWidth="18" />
            <Line x1="0" y1="865" x2="1400" y2="865" stroke="#FFFFFF" strokeWidth="18" />
            <Line x1="375" y1="0" x2="375" y2="1400" stroke="#FFFFFF" strokeWidth="18" />
            <Line x1="655" y1="0" x2="655" y2="1400" stroke="#FFFFFF" strokeWidth="18" />
            <Path d="M 280 1400 L 980 0" stroke="#FFFFFF" strokeWidth="30" fill="none" />
            <Path d="M 280 1400 L 980 0" stroke="#FDE68A" strokeWidth="7" fill="none" />
            <Circle
              cx="700"
              cy="700"
              r="42"
              fill="rgba(107, 18, 24, 0.08)"
              stroke="rgba(107, 18, 24, 0.22)"
              strokeWidth="1.5"
            />
            <SvgText x="700" y="672" textAnchor="middle" fill="#4A0404" fontSize="17" fontWeight="800">
              {areaLabel}
            </SvgText>
          </Svg>
        </Animated.View>
      </View>

      <View pointerEvents="none" style={styles.pinOverlay}>
        <View style={styles.tooltip}>
          <Text style={styles.tooltipTitle}>Order will be delivered here</Text>
          <Text style={styles.tooltipSub}>Place the pin to your exact location</Text>
        </View>
        <View style={styles.tooltipArrow} />
        <View style={styles.pinCircle}>
          <MapPin size={22} color="#FACC15" fill={APP_COLORS.deepMaroon} />
        </View>
        <View style={styles.pinShadow} />
      </View>

      <Pressable
        style={styles.recenterBtn}
        onPress={() => {
          panOffsetRef.current = { x: 0, y: 0 };
          scaleRef.current = 1;
          Animated.parallel([
            Animated.spring(panAnim, { toValue: { x: 0, y: 0 }, useNativeDriver: true }),
            Animated.spring(scaleAnim, { toValue: 1, useNativeDriver: true }),
          ]).start();
          onRecenter();
        }}>
        <Crosshair size={20} color={APP_COLORS.deepMaroon} />
      </Pressable>
    </View>
  );
}

function moveCamera(
  camera: MapLibreCameraHandle | null,
  lng: number,
  lat: number
) {
  if (!camera) return;
  if (typeof camera.flyTo === 'function') {
    camera.flyTo({
      center: [lng, lat],
      zoom: 16.5,
      duration: 500,
    });
  } else if (typeof camera.setCamera === 'function') {
    camera.setCamera({
      centerCoordinate: [lng, lat],
      zoomLevel: 16.5,
      animationDuration: 500,
    });
  }
}

export function OpenStreetMapPicker({
  lat,
  lng,
  areaLabel = 'Current Location',
  onChangeCoords,
  onRecenter,
}: OpenStreetMapPickerProps) {
  const mapLibre = getMapLibreModule();
  const cameraRef = useRef<MapLibreCameraHandle>(null);
  const lastProgrammaticRef = useRef({ lat, lng });

  useEffect(() => {
    if (!mapLibre) return;
    const movedSignificantly =
      Math.abs(lastProgrammaticRef.current.lat - lat) > 0.0001 ||
      Math.abs(lastProgrammaticRef.current.lng - lng) > 0.0001;
    if (!movedSignificantly) return;

    lastProgrammaticRef.current = { lat, lng };
    moveCamera(cameraRef.current, lng, lat);
  }, [lat, lng, mapLibre]);

  const MapComponent = mapLibre?.MapView || mapLibre?.Map;
  const CameraComponent = mapLibre?.Camera;

  if (!MapComponent || !CameraComponent) {
    return (
      <FallbackVectorMap
        lat={lat}
        lng={lng}
        areaLabel={areaLabel}
        onChangeCoords={onChangeCoords}
        onRecenter={onRecenter}
      />
    );
  }

  const handleRegionDidChange = (event: MapRegionChangePayload) => {
    // Support both MapLibre v11 (nativeEvent.center / userInteraction) and v10 (geometry.coordinates / properties.isUserInteraction)
    const center =
      event?.nativeEvent?.center ?? event?.geometry?.coordinates;
    const isUserInteraction =
      event?.nativeEvent?.userInteraction ??
      event?.properties?.isUserInteraction ??
      false;

    if (!isUserInteraction || !center || center.length < 2) return;
    const [nextLng, nextLat] = center;
    lastProgrammaticRef.current = { lat: nextLat, lng: nextLng };
    onChangeCoords(
      Number(nextLat.toFixed(5)),
      Number(nextLng.toFixed(5))
    );
  };

  return (
    <View style={styles.mapContainer}>
      <MapComponent
        style={styles.mapView}
        mapStyle={ZEPTO_STYLE_URL}
        styleURL={ZEPTO_STYLE_URL}
        dragPan
        touchZoom
        logo={false}
        logoEnabled={false}
        attribution
        attributionEnabled
        onRegionDidChange={handleRegionDidChange}>
        <CameraComponent
          ref={cameraRef}
          defaultSettings={{
            centerCoordinate: [lng, lat],
            zoomLevel: 16.5,
          }}
          initialViewState={{
            center: [lng, lat],
            zoom: 16.5,
          }}
        />
      </MapComponent>

      {/* Center Delivery Pin & Tooltip */}
      <View pointerEvents="none" style={styles.pinOverlay}>
        <View style={styles.tooltip}>
          <Text style={styles.tooltipTitle}>Order will be delivered here</Text>
          <Text style={styles.tooltipSub}>
            Place the pin to your exact location
          </Text>
        </View>
        <View style={styles.tooltipArrow} />
        <View style={styles.pinCircle}>
          <MapPin size={22} color="#FACC15" fill={APP_COLORS.deepMaroon} />
        </View>
        <View style={styles.pinShadow} />
      </View>

      {/* Single Recenter Target Button */}
      <Pressable
        style={styles.recenterBtn}
        onPress={() => {
          moveCamera(cameraRef.current, 80.2461, 12.9654);
          onRecenter();
        }}
        accessibilityLabel="Recenter map">
        <Crosshair size={20} color={APP_COLORS.deepMaroon} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    flex: 1,
    backgroundColor: '#EDF1F7',
    overflow: 'hidden',
    position: 'relative',
  },
  mapView: {
    flex: 1,
  },
  panSurface: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgCanvas: {
    width: 1400,
    height: 1400,
  },
  pinOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 34,
  },
  tooltip: {
    backgroundColor: '#4A0404',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  tooltipTitle: {
    color: '#FFFDF7',
    fontSize: 12.5,
    fontWeight: '800',
  },
  tooltipSub: {
    color: '#FEF3C7',
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 1,
  },
  tooltipArrow: {
    width: 0,
    height: 0,
    borderLeftWidth: 7,
    borderRightWidth: 7,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#4A0404',
    marginBottom: 4,
  },
  pinCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FACC15',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  pinShadow: {
    width: 16,
    height: 6,
    borderRadius: 8,
    backgroundColor: 'rgba(107, 18, 24, 0.25)',
    marginTop: 2,
  },
  recenterBtn: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(107, 18, 24, 0.15)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
});
