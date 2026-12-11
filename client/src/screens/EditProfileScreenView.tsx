import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft } from 'lucide-react-native';

import { APP_COLORS, APP_FONT_STYLES } from '@/constants/appTheme';
import { AppLang } from '@/data/nambaKadaiUiData';
import { useResponsive } from '@/utils/responsive';

interface EditProfileScreenViewProps {
  lang?: AppLang;
  initialName?: string;
  phone?: string;
  initialEmail?: string;
  onSaveProfile: (name: string, email: string) => void;
  onDeleteAccount: () => void;
  onBack: () => void;
}

export function EditProfileScreenView({
  lang = 'en',
  initialName = 'User',
  phone = '9876543210',
  initialEmail = '',
  onSaveProfile,
  onDeleteAccount,
  onBack,
}: EditProfileScreenViewProps) {
  const { rs, rf, wp } = useResponsive();
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [savedToast, setSavedToast] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onBack();
      return true;
    });
    return () => sub.remove();
  }, [onBack]);

  const formattedPhone = `+91 ${phone.replace(/^\+91\s*/, '')}`;
  const hasChanges =
    name.trim() !== initialName.trim() || email.trim() !== initialEmail.trim();
  const canSubmit =
    name.trim().length > 0 &&
    (email.trim() === '' || email.trim().includes('@')) &&
    hasChanges;

  const handleSubmit = () => {
    if (!canSubmit) return;
    onSaveProfile(name.trim(), email.trim());
    setSavedToast(true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        {/* Top Bar */}
        <View style={[styles.topBar, { paddingHorizontal: wp(4), paddingVertical: rs(12) }]}>
          <Pressable style={styles.backBtn} onPress={onBack} hitSlop={8}>
            <ChevronLeft size={rs(22)} color={APP_COLORS.deepMaroon} />
          </Pressable>
          <Text style={[styles.topTitle, { fontSize: rf(17) }]}>
            {lang === 'ta' ? 'சுயவிவரம்' : 'Profile'}
          </Text>
        </View>

        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: wp(4.5),
            gap: rs(18),
            paddingBottom: rs(32),
          }}>
          {/* Name Input */}
          <View style={styles.fieldWrap}>
            <Text style={[styles.fieldLabel, { fontSize: rf(11.5) }]}>
              Name *
            </Text>
            <TextInput
              value={name}
              onChangeText={(val) => {
                setName(val);
                setSavedToast(false);
              }}
              placeholder="Enter your name"
              placeholderTextColor="#94A3B8"
              style={[
                styles.inputBox,
                { borderRadius: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(13), fontSize: rf(14.5) },
              ]}
            />
          </View>

          {/* Mobile Number (Read-only) */}
          <View style={styles.fieldWrap}>
            <Text style={[styles.fieldLabel, { fontSize: rf(11.5) }]}>
              Mobile Number *
            </Text>
            <View
              style={[
                styles.readOnlyBox,
                { borderRadius: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(13) },
              ]}>
              <Text style={[styles.readOnlyText, { fontSize: rf(14.5) }]}>
                {formattedPhone}
              </Text>
            </View>
          </View>

          {/* Email Address */}
          <View style={styles.fieldWrap}>
            <Text style={[styles.fieldLabel, { fontSize: rf(11.5) }]}>
              Email Address *
            </Text>
            <TextInput
              value={email}
              onChangeText={(val) => {
                setEmail(val);
                setSavedToast(false);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Enter email address"
              placeholderTextColor="#94A3B8"
              style={[
                styles.inputBox,
                { borderRadius: rs(12), paddingHorizontal: rs(14), paddingVertical: rs(13), fontSize: rf(14.5) },
              ]}
            />
            <Text style={[styles.helperText, { fontSize: rf(12), marginTop: rs(6) }]}>
              We promise not to spam you
            </Text>
          </View>

          {savedToast && (
            <View style={[styles.savedPill, { borderRadius: rs(10), padding: rs(10) }]}>
              <Text style={[styles.savedPillText, { fontSize: rf(12.5) }]}>
                {lang === 'ta'
                  ? 'சுயவிவரம் புதுப்பிக்கப்பட்டது!'
                  : 'Profile updated successfully!'}
              </Text>
            </View>
          )}

          {/* Submit Button */}
          <Pressable
            disabled={!canSubmit}
            style={[
              styles.submitBtn,
              canSubmit ? styles.submitBtnActive : styles.submitBtnDisabled,
              { paddingVertical: rs(14), borderRadius: rs(12) },
            ]}
            onPress={handleSubmit}>
            <Text
              style={[
                styles.submitBtnText,
                { color: canSubmit ? '#FFFDF7' : '#94A3B8', fontSize: rf(14.5) },
              ]}>
              Submit
            </Text>
          </Pressable>

          <View style={styles.divider} />

          {/* Delete Account Section */}
          <Pressable
            style={{ gap: rs(6) }}
            onPress={() => setShowDeleteModal(true)}>
            <Text style={[styles.deleteTitle, { fontSize: rf(15.5) }]}>
              Delete Account
            </Text>
            <Text style={[styles.deleteDesc, { fontSize: rf(13) }]}>
              Deleting your account will remove all your orders, wallet amount and any active referral
            </Text>
          </Pressable>
        </ScrollView>

        {/* Delete Account Confirmation Modal */}
        <Modal
          visible={showDeleteModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowDeleteModal(false)}>
          <View style={styles.modalBackdrop}>
            <View style={[styles.modalCard, { borderRadius: rs(20), padding: rs(20), gap: rs(14) }]}>
              <Text style={[styles.modalTitle, { fontSize: rf(17) }]}>
                Delete Account?
              </Text>
              <Text style={[styles.modalSub, { fontSize: rf(13) }]}>
                This will remove your saved profile, orders, and session from this device.
              </Text>
              <View style={[styles.modalActions, { gap: rs(10) }]}>
                <Pressable
                  style={[styles.cancelBtn, { flex: 1, paddingVertical: rs(12), borderRadius: rs(10) }]}
                  onPress={() => setShowDeleteModal(false)}>
                  <Text style={[styles.cancelBtnText, { fontSize: rf(14) }]}>
                    Cancel
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.confirmDelBtn, { flex: 1, paddingVertical: rs(12), borderRadius: rs(10) }]}
                  onPress={() => {
                    setShowDeleteModal(false);
                    onDeleteAccount();
                  }}>
                  <Text style={[styles.confirmDelText, { fontSize: rf(14) }]}>
                    Delete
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

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: APP_COLORS.white,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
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
  fieldWrap: {
    position: 'relative',
  },
  fieldLabel: {
    color: '#64748B',
    fontWeight: '600',
    marginBottom: 6,
  },
  inputBox: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    color: '#0F172A',
    fontWeight: '600',
    backgroundColor: '#FFFFFF',
  },
  readOnlyBox: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F1F5F9',
  },
  readOnlyText: {
    color: '#475569',
    fontWeight: '600',
  },
  helperText: {
    color: '#64748B',
    fontWeight: '500',
  },
  savedPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  savedPillText: {
    color: '#166534',
    fontWeight: '700',
    textAlign: 'center',
  },
  submitBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnActive: {
    backgroundColor: APP_COLORS.deepMaroon,
  },
  submitBtnDisabled: {
    backgroundColor: '#E2E8F0',
  },
  submitBtnText: {
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 4,
  },
  deleteTitle: {
    color: APP_COLORS.error,
    fontWeight: '800',
  },
  deleteDesc: {
    color: '#64748B',
    lineHeight: 19,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    ...APP_FONT_STYLES.heading,
    color: '#0F172A',
    textAlign: 'center',
  },
  modalSub: {
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 19,
  },
  modalActions: {
    flexDirection: 'row',
  },
  cancelBtn: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#475569',
    fontWeight: '800',
  },
  confirmDelBtn: {
    backgroundColor: APP_COLORS.error,
    alignItems: 'center',
  },
  confirmDelText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
