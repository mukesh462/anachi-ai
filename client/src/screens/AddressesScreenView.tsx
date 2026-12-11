import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Home,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react-native';

import {
  GeoPlaceResult,
  OpenStreetMapPicker,
  reverseGeocodeOpenStreetMap,
  searchOpenStreetMapPlaces,
} from '@/components/address/OpenStreetMapPicker';
import { FullPageLoader } from '@/components/ui/FullPageLoader';
import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { useAuthSession } from '@/context/AuthSessionContext';
import { useUserLocation } from '@/context/LocationContext';
import { AppLang } from '@/data/nambaKadaiUiData';
import { customerApi, CustomerAddressDto } from '@/services/apiClient';
import { useResponsive } from '@/utils/responsive';

function mapDtoToAddressItem(dto: CustomerAddressDto): SavedAddressItem {
  return {
    id: String(dto.id),
    labelType: dto.labelType,
    customLabel: dto.customLabel ?? undefined,
    buildingType: dto.buildingType,
    completeAddress: dto.completeAddress,
    buildingName: dto.buildingName ?? '',
    landmark: dto.landmark ?? '',
    areaTitle: dto.areaTitle ?? '',
    areaSubtitle: dto.areaSubtitle ?? '',
    receiverName: dto.receiverName,
    receiverPhone: dto.receiverPhone,
    distanceKm: '1.2 km',
    lat: dto.lat ?? 12.9654,
    lng: dto.lng ?? 80.2461,
  };
}

export interface SavedAddressItem {
  id: string;
  labelType: 'Home' | 'Work' | 'Others';
  customLabel?: string;
  buildingType: string;
  completeAddress: string;
  buildingName: string;
  landmark: string;
  areaTitle: string;
  areaSubtitle: string;
  receiverName: string;
  receiverPhone: string;
  distanceKm: string;
  lat: number;
  lng: number;
}

type AddressFlowMode = 'list' | 'map' | 'search' | 'details';

const BUILDING_TYPES = [
  'Society',
  'Independent house',
  'Standalone',
  'Office',
  'Hotel',
  'Others',
];

interface AddressesScreenViewProps {
  lang?: AppLang;
  userName?: string;
  phone?: string;
  onBack: () => void;
}

export function AddressesScreenView({
  lang = 'en',
  userName = 'User',
  phone = '',
  onBack,
}: AddressesScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const { session } = useAuthSession();
  const { location } = useUserLocation();
  const formScrollRef = useRef<React.ElementRef<typeof ScrollView>>(null);
  const keyboardVisibleRef = useRef(false);
  const scrollToBottomAfterKeyboardRef = useRef(false);
  const [mode, setMode] = useState<AddressFlowMode>('list');
  const [addresses, setAddresses] = useState<SavedAddressItem[]>([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showListener = Keyboard.addListener('keyboardDidShow', () => {
      keyboardVisibleRef.current = true;
      setKeyboardVisible(true);
      if (scrollToBottomAfterKeyboardRef.current) {
        scrollToBottomAfterKeyboardRef.current = false;
        requestAnimationFrame(() =>
          formScrollRef.current?.scrollToEnd({ animated: true })
        );
      }
    });
    const hideListener = Keyboard.addListener('keyboardDidHide', () => {
      keyboardVisibleRef.current = false;
      scrollToBottomAfterKeyboardRef.current = false;
      setKeyboardVisible(false);
    });
    return () => {
      showListener.remove();
      hideListener.remove();
    };
  }, []);

  const revealReceiverFields = () => {
    if (keyboardVisibleRef.current) {
      formScrollRef.current?.scrollToEnd({ animated: true });
    } else {
      scrollToBottomAfterKeyboardRef.current = true;
    }
  };

  useEffect(() => {
    if (!session?.token) {
      setAddresses([]);
      setLoadingAddresses(false);
      return;
    }
    let active = true;
    setLoadingAddresses(true);
    customerApi
      .listAddresses()
      .then((rows) => {
        if (!active) return;
        setAddresses(rows.map(mapDtoToAddressItem));
      })
      .catch((err) => {
        console.warn('Failed to fetch customer addresses:', err);
      })
      .finally(() => {
        if (active) setLoadingAddresses(false);
      });
    return () => {
      active = false;
    };
  }, [session?.token]);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Map & Search state
  const [pinLat, setPinLat] = useState(location?.lat ?? 13.0827);
  const [pinLng, setPinLng] = useState(location?.lng ?? 80.2707);
  const [areaTitle, setAreaTitle] = useState(
    location?.shortAddress || 'Current Location'
  );
  const [areaSubtitle, setAreaSubtitle] = useState(
    location?.fullAddress || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<GeoPlaceResult[]>([]);

  // Form state
  const [labelType, setLabelType] = useState<'Home' | 'Work' | 'Others'>('Home');
  const [customLabel, setCustomLabel] = useState('');
  const [buildingType, setBuildingType] = useState('Independent house');
  const [completeAddress, setCompleteAddress] = useState('');
  const [buildingName, setBuildingName] = useState('');
  const [landmark, setLandmark] = useState('');
  const [receiverName, setReceiverName] = useState(userName);
  const [receiverPhone, setReceiverPhone] = useState(
    phone.replace(/^\+91\s*/, '')
  );

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (mode === 'search') {
        setMode('map');
        return true;
      }
      if (mode === 'details') {
        setMode(editingId ? 'list' : 'map');
        return true;
      }
      if (mode === 'map') {
        setMode('list');
        return true;
      }
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [mode, editingId, onBack]);

  useEffect(() => {
    if (mode !== 'search') return;
    let active = true;
    const timer = setTimeout(() => {
      void searchOpenStreetMapPlaces(searchQuery).then((res) => {
        if (active) setSearchResults(res);
      });
    }, 220);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, mode]);

  const startAddAddress = () => {
    setEditingId(null);
    setLabelType('Home');
    setCustomLabel('');
    setBuildingType('Independent house');
    setCompleteAddress('');
    setBuildingName('');
    setLandmark('');
    setReceiverName(userName);
    setReceiverPhone(phone.replace(/^\+91\s*/, ''));
    setPinLat(location?.lat ?? 13.0827);
    setPinLng(location?.lng ?? 80.2707);
    setAreaTitle(location?.shortAddress || 'Current Location');
    setAreaSubtitle(location?.fullAddress || '');
    setMode('map');
  };

  const startEditAddress = (item: SavedAddressItem) => {
    setEditingId(item.id);
    setLabelType(item.labelType);
    setCustomLabel(item.customLabel || '');
    setBuildingType(item.buildingType);
    setCompleteAddress(item.completeAddress);
    setBuildingName(item.buildingName);
    setLandmark(item.landmark);
    setReceiverName(item.receiverName);
    setReceiverPhone(item.receiverPhone);
    setPinLat(item.lat);
    setPinLng(item.lng);
    setAreaTitle(item.areaTitle);
    setAreaSubtitle(item.areaSubtitle);
    setMode('details');
  };

  const handleMapCoordsChange = async (nextLat: number, nextLng: number) => {
    setPinLat(nextLat);
    setPinLng(nextLng);
    const info = await reverseGeocodeOpenStreetMap(nextLat, nextLng);
    setAreaTitle(info.title);
    setAreaSubtitle(info.subtitle);
  };

  const handleSelectPlace = (place: GeoPlaceResult) => {
    setPinLat(place.lat);
    setPinLng(place.lng);
    setAreaTitle(place.title);
    setAreaSubtitle(place.subtitle);
    setSearchQuery('');
    setMode('map');
  };

  const handleSaveAddress = async () => {
    if (!completeAddress.trim()) return;
    const payload = {
      labelType,
      customLabel: labelType === 'Others' ? customLabel.trim() || 'Others' : null,
      buildingType,
      completeAddress: completeAddress.trim(),
      buildingName: buildingName.trim() || null,
      landmark: landmark.trim() || null,
      areaTitle: areaTitle || null,
      areaSubtitle: areaSubtitle || null,
      receiverName: receiverName.trim() || userName,
      receiverPhone: receiverPhone.trim() || phone,
      lat: pinLat,
      lng: pinLng,
    };

    if (session?.token) {
      try {
        if (editingId && /^\d+$/.test(editingId)) {
          const updated = await customerApi.updateAddress(Number(editingId), payload);
          setAddresses((prev) =>
            prev.map((a) => (a.id === editingId ? mapDtoToAddressItem(updated) : a))
          );
        } else {
          const created = await customerApi.createAddress(payload);
          setAddresses((prev) => [mapDtoToAddressItem(created), ...prev]);
        }
        setEditingId(null);
        setMode('list');
        return;
      } catch (err) {
        console.warn('Failed to save address to server, falling back locally:', err);
      }
    }

    const nextItem: SavedAddressItem = {
      id: editingId || `addr-${Date.now()}`,
      labelType,
      customLabel: labelType === 'Others' ? customLabel.trim() || 'Others' : undefined,
      buildingType,
      completeAddress: completeAddress.trim(),
      buildingName: buildingName.trim(),
      landmark: landmark.trim(),
      areaTitle,
      areaSubtitle,
      receiverName: receiverName.trim() || userName,
      receiverPhone: receiverPhone.trim() || phone,
      distanceKm: '1.2 km',
      lat: pinLat,
      lng: pinLng,
    };

    if (editingId) {
      setAddresses((prev) =>
        prev.map((a) => (a.id === editingId ? nextItem : a))
      );
    } else {
      setAddresses((prev) => [nextItem, ...prev]);
    }
    setEditingId(null);
    setMode('list');
  };

  /* 1. Saved Addresses List */
  if (mode === 'list') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.container}>
          <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
            <Pressable style={styles.backBtn} onPress={onBack} hitSlop={8}>
              <ChevronLeft size={rs(22)} color={APP_COLORS.deepMaroon} />
            </Pressable>
            <Text style={[styles.topTitle, { fontSize: rf(17) }]}>
              {lang === 'ta' ? 'முகவரிகள்' : 'Addresses'}
            </Text>
          </View>

          <ScrollView
            contentContainerStyle={{ padding: wp(4), gap: rs(16), paddingBottom: rs(28) }}>
            {/* Add New Address Card */}
            <Pressable
              style={[styles.addCard, { borderRadius: rs(14), padding: rs(14) }]}
              onPress={startAddAddress}>
              <Plus size={rs(19)} color={APP_COLORS.deepMaroon} />
              <Text style={[styles.addCardText, { fontSize: rf(14) }]}>
                {lang === 'ta' ? 'புதிய முகவரி சேர்க்க' : 'Add New Address'}
              </Text>
              <ChevronRight size={rs(18)} color="#64748B" />
            </Pressable>

            <Text style={[styles.sectionHeading, { fontSize: rf(15) }]}>
              {lang === 'ta' ? 'சேமிக்கப்பட்ட முகவரிகள்' : 'Saved Addresses'}
            </Text>

            <View style={[styles.savedListCard, { borderRadius: rs(16) }]}>
              {loadingAddresses ? (
                <View style={{ paddingVertical: rs(32) }}>
                  <FullPageLoader
                    message={
                      lang === 'ta'
                        ? 'முகவரிகள் ஏற்றப்படுகின்றன...'
                        : 'Loading saved addresses...'
                    }
                  />
                </View>
              ) : addresses.length === 0 ? (
                <Text style={[styles.emptyAddrText, { padding: rs(20), fontSize: rf(13) }]}>
                  No saved addresses yet. Tap “Add New Address” above.
                </Text>
              ) : (
                addresses.map((item, idx) => {
                  const Icon =
                    item.labelType === 'Home'
                      ? Home
                      : item.labelType === 'Work'
                        ? Briefcase
                        : MapPin;
                  const title =
                    item.labelType === 'Others' && item.customLabel
                      ? item.customLabel
                      : item.labelType;
                  return (
                    <View
                      key={item.id}
                      style={[
                        styles.addrRow,
                        { padding: rs(14) },
                        idx < addresses.length - 1 && styles.addrDivider,
                      ]}>
                      <Icon size={rs(20)} color="#475569" style={{ marginTop: 2 }} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.addrTitle, { fontSize: rf(14) }]}>
                          {title}{' '}
                          <Text style={styles.addrDist}>• {item.distanceKm}</Text>
                        </Text>
                        <Text
                          style={[styles.addrDesc, { fontSize: rf(12), marginTop: 3 }]}
                          numberOfLines={2}>
                          {item.completeAddress}
                        </Text>
                      </View>
                      <Pressable
                        onPress={() => startEditAddress(item)}
                        hitSlop={8}
                        style={styles.actionIconBtn}>
                        <Pencil size={rs(17)} color="#475569" />
                      </Pressable>
                      <Pressable
                        onPress={() => setDeleteTargetId(item.id)}
                        hitSlop={8}
                        style={styles.actionIconBtn}>
                        <Trash2 size={rs(17)} color="#475569" />
                      </Pressable>
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>

          {/* Delete Confirmation Bottom Sheet */}
          <Modal
            visible={deleteTargetId !== null}
            transparent
            animationType="fade"
            onRequestClose={() => setDeleteTargetId(null)}>
            <View style={styles.sheetBackdrop}>
              <View style={[styles.deleteSheet, { borderTopLeftRadius: rs(22), borderTopRightRadius: rs(22), padding: rs(20), gap: rs(18) }]}>
                <Text style={[styles.deleteModalTitle, { fontSize: rf(17) }]}>
                  Are you sure you want to{'\n'}delete this address?
                </Text>
                <View style={[styles.deleteModalActions, { gap: rs(12) }]}>
                  <Pressable
                    style={[styles.confirmDelBtn, { flex: 1, paddingVertical: rs(13), borderRadius: rs(12) }]}
                    onPress={() => {
                      if (deleteTargetId) {
                        const targetId = deleteTargetId;
                        setAddresses((prev) =>
                          prev.filter((a) => a.id !== targetId)
                        );
                        if (session?.token && /^\d+$/.test(targetId)) {
                          void customerApi
                            .deleteAddress(Number(targetId))
                            .catch((err) =>
                              console.warn('Failed to delete address on server:', err)
                            );
                        }
                      }
                      setDeleteTargetId(null);
                    }}>
                    <Text style={[styles.confirmDelText, { fontSize: rf(14.5) }]}>
                      Delete
                    </Text>
                  </Pressable>
                  <Pressable
                    style={[styles.cancelDelBtn, { flex: 1, paddingVertical: rs(13), borderRadius: rs(12) }]}
                    onPress={() => setDeleteTargetId(null)}>
                    <Text style={[styles.cancelDelText, { fontSize: rf(14.5) }]}>
                      Cancel
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </Modal>
        </View>
      </SafeAreaView>
    );
  }

  /* 2. Location Information (OpenStreetMap Pin Picker) */
  if (mode === 'map') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.container}>
          <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
            <Pressable
              style={styles.backBtn}
              onPress={() => setMode('list')}
              hitSlop={8}>
              <ChevronLeft size={rs(22)} color={APP_COLORS.deepMaroon} />
            </Pressable>
            <Text style={[styles.topTitle, { fontSize: rf(17) }]}>
              Location Information
            </Text>
          </View>

          <View style={[styles.mapSearchWrap, { padding: wp(3.5) }]}>
            <Pressable
              style={[styles.searchTriggerBox, { borderRadius: rs(12), paddingHorizontal: rs(12), paddingVertical: rs(11) }]}
              onPress={() => setMode('search')}>
              <Search size={rs(17)} color="#64748B" />
              <Text style={[styles.searchTriggerText, { fontSize: rf(13.5) }]}>
                Search a new address
              </Text>
            </Pressable>
          </View>

          <OpenStreetMapPicker
            lat={pinLat}
            lng={pinLng}
            areaLabel={areaTitle}
            onChangeCoords={handleMapCoordsChange}
            onRecenter={() => handleMapCoordsChange(12.9654, 80.2461)}
          />

          <View style={[styles.mapBottomCard, { padding: rs(16), gap: rs(10) }]}>
            <Text style={[styles.mapAreaTitle, { fontSize: rf(16) }]} numberOfLines={1}>
              {areaTitle}
            </Text>
            <Text style={[styles.mapAreaSub, { fontSize: rf(12.5) }]} numberOfLines={2}>
              {areaSubtitle}
            </Text>
            <Pressable
              style={[styles.primaryRedBtn, { paddingVertical: rs(14), borderRadius: rs(12), marginTop: rs(4) }]}
              onPress={() => setMode('details')}>
              <Text style={[styles.primaryRedBtnText, { fontSize: rf(15) }]}>
                Confirm & Continue
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  /* 3. Your Location Search */
  if (mode === 'search') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.container}>
          <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
            <Pressable
              style={styles.backBtn}
              onPress={() => setMode('map')}
              hitSlop={8}>
              <ChevronLeft size={rs(22)} color={APP_COLORS.deepMaroon} />
            </Pressable>
            <Text style={[styles.topTitle, { fontSize: rf(17) }]}>
              Your Location
            </Text>
          </View>

          <View style={[styles.mapSearchWrap, { padding: wp(4) }]}>
            <View style={[styles.searchInputBox, { borderRadius: rs(12), paddingHorizontal: rs(12), paddingVertical: rs(8) }]}>
              <Search size={rs(17)} color="#64748B" />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search a new address"
                placeholderTextColor="#94A3B8"
                autoFocus
                style={[styles.searchInput, { fontSize: rf(14) }]}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                  <X size={rs(17)} color="#64748B" />
                </Pressable>
              )}
            </View>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: wp(4), gap: rs(12) }}>
            {searchQuery.trim().length === 0 ? (
              <Pressable
                style={[styles.currentLocCard, { borderRadius: rs(14), padding: rs(14) }]}
                onPress={() => {
                  void handleMapCoordsChange(12.9654, 80.2461);
                  setMode('map');
                }}>
                <Crosshair size={rs(19)} color={APP_COLORS.deepMaroon} />
                <Text style={[styles.currentLocText, { fontSize: rf(14) }]}>
                  Use My Current Location
                </Text>
              </Pressable>
            ) : (
              <View style={[styles.resultsCard, { borderRadius: rs(14) }]}>
                {searchResults.map((place, idx) => (
                  <Pressable
                    key={place.id}
                    style={[
                      styles.resultRow,
                      { padding: rs(14) },
                      idx < searchResults.length - 1 && styles.addrDivider,
                    ]}
                    onPress={() => handleSelectPlace(place)}>
                    <MapPin size={rs(18)} color="#64748B" style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.resultTitle, { fontSize: rf(14) }]}>
                        {place.title}
                      </Text>
                      <Text
                        style={[styles.resultSub, { fontSize: rf(12), marginTop: 2 }]}
                        numberOfLines={2}>
                        {place.subtitle}
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    );
  }

  /* 4. Add / Edit Address Details */
  const canSave = completeAddress.trim().length > 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
          <Pressable
            style={styles.backBtn}
            onPress={() => setMode(editingId ? 'list' : 'map')}
            hitSlop={8}>
            <ChevronLeft size={rs(22)} color={APP_COLORS.deepMaroon} />
          </Pressable>
          <Text style={[styles.topTitle, { fontSize: rf(17) }]}>
            {editingId ? 'Edit Address Details' : 'Add Address Details'}
          </Text>
        </View>

        <ScrollView
          ref={formScrollRef}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: wp(4),
            gap: rs(14),
            paddingBottom: rs(keyboardVisible ? 80 : 28),
          }}>
          {/* Selected Area Mini Card */}
          <View style={[styles.previewCard, { borderRadius: rs(14), padding: rs(12) }]}>
            <View style={[styles.miniMapBox, { width: rs(54), height: rs(54), borderRadius: rs(10) }]}>
              <MapPin size={rs(22)} color={APP_COLORS.deepMaroon} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.previewTitle, { fontSize: rf(14) }]} numberOfLines={1}>
                {areaTitle}
              </Text>
              <Text style={[styles.previewSub, { fontSize: rf(11.5) }]} numberOfLines={2}>
                {areaSubtitle}
              </Text>
            </View>
            <Pressable
              style={[styles.editPinBtn, { paddingHorizontal: rs(12), paddingVertical: rs(7), borderRadius: rs(8) }]}
              onPress={() => setMode('map')}>
              <Text style={[styles.editPinText, { fontSize: rf(12) }]}>Edit</Text>
            </Pressable>
          </View>

          {/* Save Address As */}
          <View style={[styles.formCard, { borderRadius: rs(14), padding: rs(14), gap: rs(12) }]}>
            <Text style={[styles.formSectionLabel, { fontSize: rf(13.5) }]}>
              Save Address as
            </Text>
            <View style={[styles.chipsRow, { gap: rs(8) }]}>
              {(['Home', 'Work', 'Others'] as const).map((type) => {
                const selected = labelType === type;
                return (
                  <Pressable
                    key={type}
                    style={[
                      styles.chipBtn,
                      selected && styles.chipBtnSelected,
                      { paddingHorizontal: rs(12), paddingVertical: rs(8), borderRadius: rs(10) },
                    ]}
                    onPress={() => setLabelType(type)}>
                    <Text
                      style={[
                        styles.chipBtnText,
                        selected && styles.chipBtnTextSelected,
                        { fontSize: rf(12.5) },
                      ]}>
                      {type}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.formDivider} />

            <Text style={[styles.formSectionLabel, { fontSize: rf(13.5) }]}>
              Type of Building
            </Text>
            <View style={[styles.chipsWrap, { gap: rs(8) }]}>
              {BUILDING_TYPES.map((bType) => {
                const selected = buildingType === bType;
                return (
                  <Pressable
                    key={bType}
                    style={[
                      styles.chipBtn,
                      selected && styles.chipBtnSelected,
                      { paddingHorizontal: rs(10), paddingVertical: rs(7), borderRadius: rs(10) },
                    ]}
                    onPress={() => setBuildingType(bType)}>
                    <Building2
                      size={rs(13)}
                      color={selected ? APP_COLORS.deepMaroon : '#64748B'}
                    />
                    <Text
                      style={[
                        styles.chipBtnText,
                        selected && styles.chipBtnTextSelected,
                        { fontSize: rf(12) },
                      ]}>
                      {bType}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Address Inputs */}
          <View style={[styles.formCard, { borderRadius: rs(14), padding: rs(14), gap: rs(10) }]}>
            <TextInput
              value={completeAddress}
              onChangeText={setCompleteAddress}
              placeholder="Complete Address *"
              placeholderTextColor="#94A3B8"
              style={[styles.formInput, { borderRadius: rs(10), padding: rs(12), fontSize: rf(13.5) }]}
            />
            <TextInput
              value={buildingName}
              onChangeText={setBuildingName}
              placeholder="Building name"
              placeholderTextColor="#94A3B8"
              style={[styles.formInput, { borderRadius: rs(10), padding: rs(12), fontSize: rf(13.5) }]}
            />
            <TextInput
              value={landmark}
              onChangeText={setLandmark}
              placeholder="Landmark"
              placeholderTextColor="#94A3B8"
              style={[styles.formInput, { borderRadius: rs(10), padding: rs(12), fontSize: rf(13.5) }]}
            />
            {labelType === 'Others' && (
              <TextInput
                value={customLabel}
                onChangeText={setCustomLabel}
                placeholder="Save as (e.g. Friend's house)"
                placeholderTextColor="#94A3B8"
                style={[styles.formInput, { borderRadius: rs(10), padding: rs(12), fontSize: rf(13.5) }]}
              />
            )}
          </View>

          {/* Receiver Details */}
          <View style={[styles.formCard, { borderRadius: rs(14), padding: rs(14), gap: rs(10) }]}>
            <Text style={[styles.miniLabel, { fontSize: rf(11.5) }]}>
              Receiver Name
            </Text>
            <TextInput
              value={receiverName}
              onChangeText={setReceiverName}
              onFocus={revealReceiverFields}
              placeholder="Receiver Name"
              placeholderTextColor="#94A3B8"
              style={[styles.formInput, { borderRadius: rs(10), padding: rs(12), fontSize: rf(13.5) }]}
            />
            <Text style={[styles.miniLabel, { fontSize: rf(11.5) }]}>
              Receiver Number
            </Text>
            <View style={[styles.phoneRow, { borderRadius: rs(10), paddingHorizontal: rs(12) }]}>
              <Text style={[styles.phonePrefix, { fontSize: rf(13.5) }]}>+91</Text>
              <TextInput
                value={receiverPhone}
                onChangeText={setReceiverPhone}
                onFocus={revealReceiverFields}
                keyboardType="phone-pad"
                maxLength={10}
                placeholder="Mobile Number"
                placeholderTextColor="#94A3B8"
                style={[styles.phoneInput, { paddingVertical: rs(12), fontSize: rf(13.5) }]}
              />
            </View>
          </View>
        </ScrollView>

        {!keyboardVisible && (
          <View style={[styles.saveBar, { padding: wp(4) }]}>
            <Pressable
              disabled={!canSave}
              style={[
                styles.saveBtn,
                canSave ? styles.saveBtnActive : styles.saveBtnDisabled,
                { paddingVertical: rs(14), borderRadius: rs(12) },
              ]}
              onPress={handleSaveAddress}>
              <Text
                style={[
                  styles.saveBtnText,
                  { color: canSave ? '#FFFFFF' : '#94A3B8', fontSize: rf(15) },
                ]}>
                Save Address
              </Text>
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.white,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    padding: 4,
  },
  topTitle: {
    ...APP_FONT_STYLES.heading,
    color: APP_COLORS.deepMaroon,
  },
  addCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  addCardText: {
    flex: 1,
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  sectionHeading: {
    ...APP_FONT_STYLES.heading,
    color: '#0F172A',
  },
  savedListCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyAddrText: {
    color: '#64748B',
    textAlign: 'center',
  },
  addrRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  addrDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  addrTitle: {
    color: '#0F172A',
    fontWeight: '800',
  },
  addrDist: {
    color: '#64748B',
    fontWeight: '600',
  },
  addrDesc: {
    color: '#64748B',
    lineHeight: 17,
  },
  actionIconBtn: {
    padding: 4,
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.48)',
    justifyContent: 'flex-end',
  },
  deleteSheet: {
    backgroundColor: '#FFFFFF',
  },
  deleteModalTitle: {
    ...APP_FONT_STYLES.heading,
    color: '#0F172A',
    textAlign: 'center',
    lineHeight: 24,
  },
  deleteModalActions: {
    flexDirection: 'row',
  },
  confirmDelBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
  },
  confirmDelText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  cancelDelBtn: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  cancelDelText: {
    color: '#64748B',
    fontWeight: '800',
  },
  mapSearchWrap: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchTriggerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  searchTriggerText: {
    color: '#64748B',
    fontWeight: '600',
  },
  mapBottomCard: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  mapAreaTitle: {
    ...APP_FONT_STYLES.heading,
    color: '#0F172A',
  },
  mapAreaSub: {
    color: '#475569',
    lineHeight: 18,
  },
  primaryRedBtn: {
    backgroundColor: APP_COLORS.deepMaroon,
    alignItems: 'center',
  },
  primaryRedBtnText: {
    color: '#FFFDF7',
    fontWeight: '800',
  },
  searchInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  searchInput: {
    flex: 1,
    color: '#0F172A',
    fontWeight: '600',
    paddingVertical: 2,
  },
  currentLocCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  currentLocText: {
    color: APP_COLORS.deepMaroon,
    fontWeight: '800',
  },
  resultsCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  resultTitle: {
    color: '#0F172A',
    fontWeight: '800',
  },
  resultSub: {
    color: '#64748B',
    lineHeight: 17,
  },
  previewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  miniMapBox: {
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTitle: {
    color: '#0F172A',
    fontWeight: '800',
  },
  previewSub: {
    color: '#64748B',
    marginTop: 2,
  },
  editPinBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  editPinText: {
    color: '#0F172A',
    fontWeight: '700',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formSectionLabel: {
    color: '#0F172A',
    fontWeight: '800',
  },
  chipsRow: {
    flexDirection: 'row',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  chipBtnSelected: {
    borderColor: APP_COLORS.deepMaroon,
    backgroundColor: '#FEF3C7',
  },
  chipBtnText: {
    color: '#475569',
    fontWeight: '700',
  },
  chipBtnTextSelected: {
    color: APP_COLORS.deepMaroon,
  },
  formDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    color: '#0F172A',
    fontWeight: '600',
  },
  miniLabel: {
    color: '#64748B',
    fontWeight: '600',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  phonePrefix: {
    color: '#0F172A',
    fontWeight: '700',
  },
  phoneInput: {
    flex: 1,
    color: '#0F172A',
    fontWeight: '600',
  },
  saveBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  saveBtn: {
    alignItems: 'center',
  },
  saveBtnActive: {
    backgroundColor: APP_COLORS.deepMaroon,
  },
  saveBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  saveBtnText: {
    fontWeight: '800',
  },
});
