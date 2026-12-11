import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

import { reverseGeocodeOpenStreetMap } from '@/components/address/OpenStreetMapPicker';

const LOCATION_STORAGE_KEY = '@anachi-kadai/last-location';

export interface DetectedLocation {
  lat: number;
  lng: number;
  shortAddress: string;
  fullAddress: string;
  city?: string;
  area?: string;
}

interface LocationContextValue {
  location: DetectedLocation | null;
  permissionStatus: Location.PermissionStatus | null;
  isDetecting: boolean;
  refreshLocation: () => Promise<DetectedLocation | null>;
}

const LocationContext = createContext<LocationContextValue | undefined>(
  undefined
);

function formatShortAddress(parts: Array<string | null | undefined>): string {
  const unique: string[] = [];
  for (const part of parts) {
    const clean = String(part || '').trim();
    if (!clean) continue;
    if (!unique.some((u) => u.toLowerCase() === clean.toLowerCase())) {
      unique.push(clean);
    }
  }
  return unique.slice(0, 2).join(', ');
}

export function LocationProvider({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useState<DetectedLocation | null>(null);
  const [permissionStatus, setPermissionStatus] =
    useState<Location.PermissionStatus | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);

  const resolveCoords = useCallback(
    async (lat: number, lng: number): Promise<DetectedLocation> => {
      try {
        const places = await Location.reverseGeocodeAsync({
          latitude: lat,
          longitude: lng,
        });
        const first = places[0];
        if (first) {
          const area =
            first.district ||
            first.subregion ||
            first.street ||
            first.name ||
            '';
          const city = first.city || first.region || '';
          const shortAddress =
            formatShortAddress([area, city]) || 'Current Location';
          const fullAddress =
            formatShortAddress([
              first.name,
              first.street,
              first.district,
              first.city,
              first.region,
              first.postalCode,
            ]) || shortAddress;

          return { lat, lng, shortAddress, fullAddress, area, city };
        }
      } catch {
        // Fallback to OpenStreetMap reverse geocoding below
      }

      try {
        const osm = await reverseGeocodeOpenStreetMap(lat, lng);
        const shortAddress = osm.title || osm.subtitle || 'Current Location';
        return {
          lat,
          lng,
          shortAddress,
          fullAddress: osm.subtitle || shortAddress,
          area: osm.title,
        };
      } catch {
        return {
          lat,
          lng,
          shortAddress: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          fullAddress: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        };
      }
    },
    []
  );

  const refreshLocation = useCallback(async (): Promise<DetectedLocation | null> => {
    setIsDetecting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setPermissionStatus(status);
      if (status !== Location.PermissionStatus.GRANTED) {
        return null;
      }

      const lastKnown = await Location.getLastKnownPositionAsync();
      if (lastKnown?.coords) {
        const quick = await resolveCoords(
          lastKnown.coords.latitude,
          lastKnown.coords.longitude
        );
        setLocation(quick);
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const resolved = await resolveCoords(
        current.coords.latitude,
        current.coords.longitude
      );
      setLocation(resolved);
      await AsyncStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(resolved));
      return resolved;
    } catch {
      return null;
    } finally {
      setIsDetecting(false);
    }
  }, [resolveCoords]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(LOCATION_STORAGE_KEY);
        if (cached && active) {
          const parsed = JSON.parse(cached) as DetectedLocation;
          if (parsed?.shortAddress) {
            setLocation(parsed);
          }
        }
      } catch {
        // Ignore invalid cache
      }
      if (active) {
        await refreshLocation();
      }
    })();

    return () => {
      active = false;
    };
  }, [refreshLocation]);

  return (
    <LocationContext.Provider
      value={{ location, permissionStatus, isDetecting, refreshLocation }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useUserLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useUserLocation must be used inside LocationProvider');
  }
  return ctx;
}
