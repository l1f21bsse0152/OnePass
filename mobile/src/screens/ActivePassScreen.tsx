import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Animated,
  Easing,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { MaterialCommunityIcons } from '../components/ModernIcon';

import ScreenTexture from '../components/ScreenTexture';
import tileDepth from '../theme/tileDepth';
import { useTheme } from '../context/ThemeContext';
import {
  confirmFacilityAccess,
  scanFacility,
  type AccessMethod,
  type AccessPreview,
} from '../services/onepass';
import type { MainTabParamList } from '../navigation/MainTabParamList';

type ActivePassNavigation = BottomTabNavigationProp<
  MainTabParamList,
  'Scan'
>;

export default function ActivePassScreen() {
  const navigation = useNavigation<ActivePassNavigation>();
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const c = theme.colors;
  const [permission, requestPermission] = useCameraPermissions();
  const isFocused = useIsFocused();
  const [token, setToken] = useState('');
  const [previewToken, setPreviewToken] = useState('');
  const [permissionRequested, setPermissionRequested] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [showManualToken, setShowManualToken] = useState(false);
  const [preview, setPreview] = useState<AccessPreview | null>(null);
  const [accessMethod, setAccessMethod] =
    useState<AccessMethod>('wallet_points');
  const [selectedPassId, setSelectedPassId] = useState<string | null>(null);
  const [selectedPackageId, setSelectedPackageId] = useState<string | null>(
    null
  );
  const [hours, setHours] = useState(1);
  const [scanning, setScanning] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scanLineProgress = useRef(new Animated.Value(0)).current;
  const hasHandledBarcode = useRef(false);
  const confirmationKey = useRef<{ selection: string; key: string } | null>(
    null
  );

  const selectedPass = preview?.accessOptions.onePass.find(
    (option) => option.subscriptionId === selectedPassId
  );
  const selectedPackage = preview?.accessOptions.facilityPackages.find(
    (option) => option.subscriptionId === selectedPackageId
  );
  const maxHours =
    accessMethod === 'wallet_points'
      ? preview?.accessOptions.walletPoints.maxHours ?? 0
      : accessMethod === 'onepass_pass'
        ? selectedPass?.maxHours ?? 0
        : selectedPackage?.maxHours ?? 0;
  const canConfirm =
    Boolean(preview?.canAccess) &&
    hours >= 1 &&
    hours <= maxHours &&
    hours <= 24;
  const pointsPerHour =
    preview?.accessOptions.walletPoints.pointsPerHour ??
    preview?.facility.pointsPerHour ??
    0;
  const estimatedPointsUsed =
    accessMethod === 'facility_package' ? 0 : pointsPerHour * hours;
  const pointsChargeDescription =
    accessMethod === 'facility_package'
      ? `${hours} package hour${hours === 1 ? '' : 's'} will be used. No points are charged.`
      : `Deducted from ${
          accessMethod === 'onepass_pass'
            ? selectedPass?.plan.name ?? 'your OnePass Pass'
            : 'your wallet'
        }.`;

  const requestCameraAccess = useCallback(async () => {
    try {
      await requestPermission();
    } catch (permissionError) {
      setError(
        permissionError instanceof Error
          ? permissionError.message
          : 'Unable to request camera permission.'
      );
    }
  }, [requestPermission]);

  useEffect(() => {
    if (!permission || permission.granted || permissionRequested) return;
    setPermissionRequested(true);
    void requestCameraAccess();
  }, [permission, permissionRequested, requestCameraAccess]);

  useEffect(() => {
    if (!permission?.granted || !isFocused || !cameraEnabled || preview) {
      scanLineProgress.stopAnimation();
      scanLineProgress.setValue(0);
      return undefined;
    }

    const scanLine = Animated.loop(
      Animated.sequence([
        Animated.timing(scanLineProgress, {
          toValue: 1,
          duration: 1500,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(scanLineProgress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ])
    );
    scanLine.start();
    return () => scanLine.stop();
  }, [
    cameraEnabled,
    isFocused,
    permission?.granted,
    preview,
    scanLineProgress,
  ]);

  const scanLineTranslateY = scanLineProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 224],
  });

  const scanToken = async (rawToken: string) => {
    setError(null);
    setPreview(null);
    setPreviewToken('');
    const qrToken = rawToken.trim();
    if (qrToken.length < 20 || qrToken.length > 256) {
      setError('Enter or paste a valid facility QR token.');
      return false;
    }

    try {
      setScanning(true);
      setToken(qrToken);
      const result = await scanFacility(qrToken);
      const availablePass = result.accessOptions.onePass.find(
        (option) => option.maxHours > 0
      );
      const availablePackage = result.accessOptions.facilityPackages.find(
        (option) => option.maxHours > 0
      );
      setPreview(result);
      setPreviewToken(qrToken);
      setHours(1);
      setSelectedPassId(availablePass?.subscriptionId ?? null);
      setSelectedPackageId(availablePackage?.subscriptionId ?? null);
      setAccessMethod(
        result.accessOptions.walletPoints.maxHours > 0
          ? 'wallet_points'
          : availablePass
            ? 'onepass_pass'
            : 'facility_package'
      );
      return true;
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to validate this facility QR token.'
      );
      return false;
    } finally {
      setScanning(false);
    }
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (hasHandledBarcode.current || scanning || confirming) return;
    hasHandledBarcode.current = true;
    setCameraEnabled(false);
    void scanToken(data).then((valid) => {
      if (!valid) {
        hasHandledBarcode.current = false;
        setCameraEnabled(true);
      }
    });
  };

  const handleManualScan = () => {
    hasHandledBarcode.current = true;
    setCameraEnabled(false);
    void scanToken(token).then((valid) => {
      if (!valid) {
        hasHandledBarcode.current = false;
        setCameraEnabled(true);
      }
    });
  };

  const handleScanAgain = () => {
    if (confirming) return;
    setToken('');
    setShowManualToken(false);
    setPreviewToken('');
    setPreview(null);
    setAccessMethod('wallet_points');
    setSelectedPassId(null);
    setSelectedPackageId(null);
    setHours(1);
    setError(null);
    hasHandledBarcode.current = false;
    setCameraEnabled(true);
  };

  const openCameraSettings = async () => {
    try {
      await Linking.openSettings();
    } catch (settingsError) {
      Alert.alert(
        'Unable to open settings',
        settingsError instanceof Error
          ? settingsError.message
          : 'Please enable camera access in your device settings.'
      );
    }
  };

  const handleConfirm = async () => {
    if (!preview || !previewToken || !canConfirm) return;

    const selection = [
      previewToken,
      accessMethod,
      hours,
      selectedPassId ?? '',
      selectedPackageId ?? '',
    ].join('|');
    const existingConfirmation = confirmationKey.current;
    const idempotencyKey =
      existingConfirmation?.selection === selection
        ? existingConfirmation.key
        : `facility-access-${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}`;
    confirmationKey.current = { selection, key: idempotencyKey };

    try {
      setConfirming(true);
      await confirmFacilityAccess(previewToken, {
        accessMethod,
        hours,
        idempotencyKey,
        ...(accessMethod === 'onepass_pass'
          ? { onePassSubscriptionId: selectedPassId ?? undefined }
          : {}),
        ...(accessMethod === 'facility_package'
          ? { facilityPackageSubscriptionId: selectedPackageId ?? undefined }
          : {}),
      });
      confirmationKey.current = null;
      setToken('');
      setShowManualToken(false);
      setPreviewToken('');
      setPreview(null);
      setAccessMethod('wallet_points');
      setSelectedPassId(null);
      setSelectedPackageId(null);
      setHours(1);
      hasHandledBarcode.current = false;
      setCameraEnabled(true);
      navigation.navigate('Home');
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to confirm facility access.'
      );
    } finally {
      setConfirming(false);
    }
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#000000' },
    fullCamera: {
      flex: 1,
      width: '100%',
      height: '100%',
      backgroundColor: '#000000',
    },
    fullCameraOverlay: {
      ...StyleSheet.absoluteFill,
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingTop: 16,
      paddingBottom: 16,
    },
    scannerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 12,
    },
    scannerBrand: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      flex: 1,
    },
    scannerBrandIcon: {
      width: 44,
      height: 44,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.brandMarkBackground,
      borderWidth: 1,
      borderColor: c.border,
    },
    scannerEyebrow: {
      color: 'rgba(255,255,255,0.72)',
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1.5,
    },
    scannerTitle: {
      color: '#FFFFFF',
      fontSize: 18,
      fontWeight: '800',
      marginTop: 2,
    },
    cameraReadyBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 16,
      backgroundColor: 'rgba(8,24,39,0.64)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.18)',
    },
    cameraReadyDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: '#78E0B0',
    },
    cameraReadyText: {
      color: '#FFFFFF',
      fontSize: 9,
      fontWeight: '800',
      letterSpacing: 0.7,
    },
    scanStage: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fullScannerFrame: {
      width: 260,
      height: 260,
      borderRadius: 24,
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.88)',
      backgroundColor: 'rgba(255,255,255,0.035)',
      shadowColor: '#000000',
      shadowOpacity: 0.18,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 5 },
      elevation: 5,
      overflow: 'hidden',
    },
    scanLine: {
      position: 'absolute',
      top: 16,
      left: 18,
      right: 18,
      height: 2,
      borderRadius: 1,
      backgroundColor: '#8FE4B8',
      shadowColor: '#8FE4B8',
      shadowOpacity: 0.9,
      shadowRadius: 8,
      elevation: 3,
    },
    scanLoading: {
      alignItems: 'center',
      gap: 12,
      padding: 22,
      borderRadius: 20,
      backgroundColor: 'rgba(8,24,39,0.76)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.2)',
    },
    scanLoadingText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '700',
    },
    scanGuideCard: {
      padding: 15,
      borderRadius: 20,
      backgroundColor: 'rgba(8,24,39,0.78)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.18)',
    },
    scanGuideHeading: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '800',
    },
    scanGuideText: {
      color: 'rgba(255,255,255,0.74)',
      fontSize: 12,
      lineHeight: 18,
      marginTop: 4,
    },
    scanGuideHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
    },
    scanGuideIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(143,228,184,0.17)',
    },
    scanFeedback: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 11,
      marginBottom: 12,
      borderRadius: 13,
      backgroundColor: 'rgba(8,24,39,0.82)',
    },
    scanFeedbackText: {
      flex: 1,
      color: '#FFFFFF',
      fontSize: 12,
      lineHeight: 17,
    },
    guideDivider: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: 'rgba(255,255,255,0.18)',
      marginTop: 13,
      marginBottom: 11,
    },
    manualEntryButton: {
      minHeight: 40,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 12,
      backgroundColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.2)',
    },
    manualEntryButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '700',
    },
    manualEntryForm: {
      gap: 9,
    },
    manualTokenInput: {
      minHeight: 46,
      color: '#FFFFFF',
      backgroundColor: 'rgba(255,255,255,0.1)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 10,
      fontSize: 13,
    },
    permissionIcon: {
      width: 64,
      height: 64,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.12)',
      marginBottom: 18,
    },
    permissionTitle: {
      color: '#FFFFFF',
      fontSize: 21,
      fontWeight: '800',
      textAlign: 'center',
      marginBottom: 8,
    },
    fullPermissionPanel: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
      backgroundColor: '#000000',
    },
    content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 34 },
    pageHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 13,
      marginBottom: 18,
    },
    pageHeaderIcon: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: c.primaryAction,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.28)',
      alignItems: 'center',
      justifyContent: 'center',
      ...tileDepth,
    },
    title: { color: c.text, fontSize: 25, fontWeight: '800' },
    subtitle: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      marginTop: 4,
    },
    card: {
      backgroundColor: c.surface,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: c.border,
      padding: 20,
      marginBottom: 20,
      shadowColor: '#0F172A',
      shadowOpacity: 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 5 },
      elevation: 3,
      ...tileDepth,
    },
    cardTitle: { color: c.text, fontSize: 19, fontWeight: '800' },
    instruction: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 21,
      marginTop: 8,
      marginBottom: 16,
    },
    input: {
      minHeight: 52,
      color: c.text,
      backgroundColor: c.surfaceSecondary,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 15,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 12,
    },
    cameraContainer: {
      height: 320,
      overflow: 'hidden',
      borderRadius: 20,
      backgroundColor: c.primaryDark,
      marginBottom: 14,
      shadowColor: '#0F172A',
      shadowOpacity: 0.16,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    camera: { flex: 1 },
    cameraOverlay: {
      ...StyleSheet.absoluteFill,
      padding: 13,
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    cameraGuidance: {
      width: '100%',
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      padding: 10,
      borderRadius: 13,
      backgroundColor: c.surface,
    },
    cameraGuidanceText: {
      flex: 1,
      color: c.text,
      fontSize: 11,
      lineHeight: 16,
    },
    scannerCenter: {
      flex: 1,
      justifyContent: 'center',
    },
    scannerFrame: {
      width: 220,
      height: 220,
      borderWidth: 2,
      borderColor: 'rgba(255,255,255,0.9)',
      borderRadius: 20,
      backgroundColor: 'rgba(0,0,0,0.08)',
    },
    scannerHint: {
      color: '#FFFFFF',
      backgroundColor: 'rgba(0,0,0,0.55)',
      borderRadius: 16,
      paddingHorizontal: 12,
      paddingVertical: 7,
      fontSize: 11,
      fontWeight: '700',
    },
    cameraStatus: {
      position: 'absolute',
      right: 13,
      bottom: 13,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 14,
      backgroundColor: 'rgba(26,50,74,0.86)',
    },
    cameraStatusText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '700',
    },
    permissionPanel: {
      height: 320,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
      borderRadius: 20,
      backgroundColor: c.surfaceSecondary,
      marginBottom: 14,
      shadowColor: '#0F172A',
      shadowOpacity: 0.05,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
    },
    permissionText: {
      color: c.textSecondary,
      textAlign: 'center',
      lineHeight: 21,
      marginBottom: 16,
    },
    manualToggle: {
      alignSelf: 'center',
      paddingVertical: 10,
    },
    manualToggleText: {
      color: c.primaryDark,
      fontWeight: '700',
    },
    primaryButton: {
      minHeight: 50,
      borderRadius: 12,
      backgroundColor: c.primaryAction,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 16,
      shadowColor: c.primaryDark,
      shadowOpacity: 0.18,
      shadowRadius: 9,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    primaryButtonDisabled: { opacity: 0.5 },
    primaryButtonText: {
      color: c.onPrimaryAction,
      fontWeight: '800',
      fontSize: 15,
    },
    secondaryButton: {
      minHeight: 48,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 16,
      marginTop: 10,
    },
    secondaryButtonText: {
      color: c.primaryDark,
      fontWeight: '800',
      fontSize: 15,
    },
    facilityName: {
      color: c.text,
      fontSize: 18,
      fontWeight: '800',
      marginTop: 4,
    },
    detail: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 21,
      marginTop: 6,
    },
    price: {
      color: c.primaryDark,
      fontSize: 22,
      fontWeight: '800',
      marginTop: 12,
      marginBottom: 14,
    },
    error: {
      color: c.danger,
      backgroundColor: c.danger + '18',
      borderRadius: 10,
      padding: 12,
      marginBottom: 14,
      lineHeight: 20,
    },
    success: {
      color: c.success,
      backgroundColor: c.success + '18',
      borderRadius: 10,
      padding: 12,
      marginBottom: 14,
      lineHeight: 20,
    },
    sectionTitle: {
      color: c.text,
      fontSize: 20,
      fontWeight: '800',
      marginBottom: 12,
    },
    visit: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      padding: 15,
      marginBottom: 10,
      shadowColor: '#0F172A',
      shadowOpacity: 0.05,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
      elevation: 2,
      ...tileDepth,
    },
    visitName: { color: c.text, fontWeight: '700', fontSize: 15 },
    visitMeta: { color: c.textSecondary, marginTop: 5, fontSize: 13 },
    empty: {
      color: c.textSecondary,
      backgroundColor: c.surface,
      borderRadius: 14,
      padding: 20,
      textAlign: 'center',
    },
    modalBackdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0,0,0,0.48)',
    },
    modalCard: {
      maxHeight: '90%',
      backgroundColor: c.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      paddingHorizontal: 18,
      paddingTop: 20,
      paddingBottom: 26,
      borderWidth: 1,
      borderColor: c.border,
      ...tileDepth,
    },
    modalContent: { paddingBottom: 20 },
    modalHandle: {
      width: 46,
      height: 5,
      borderRadius: 3,
      backgroundColor: c.border,
      alignSelf: 'center',
      marginBottom: 17,
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 14,
    },
    modalHeaderIcon: {
      width: 46,
      height: 46,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    modalEyebrow: {
      color: c.success,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1.1,
      marginBottom: 3,
    },
    modalTitle: {
      color: c.text,
      fontSize: 20,
      fontWeight: '800',
    },
    previewMeta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      gap: 10,
      padding: 13,
      marginTop: 13,
      borderRadius: 15,
      backgroundColor: c.surfaceSecondary,
    },
    previewMetaLabel: {
      color: c.textSecondary,
      fontSize: 10,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
    },
    previewMetaValue: {
      color: c.primaryDark,
      fontSize: 15,
      fontWeight: '800',
      marginTop: 3,
    },
    option: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 15,
      padding: 13,
      marginTop: 9,
      backgroundColor: c.surface,
      ...tileDepth,
    },
    optionSelected: {
      borderColor: c.primaryDark,
      backgroundColor: c.primarySoft,
    },
    optionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    optionCheck: {
      width: 22,
      height: 22,
      borderRadius: 11,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primaryDark,
    },
    optionDisabled: { opacity: 0.48 },
    optionTitle: { color: c.text, fontSize: 14, fontWeight: '800' },
    optionDetail: { color: c.textSecondary, fontSize: 12, marginTop: 4 },
    hourControls: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 18,
      marginBottom: 12,
    },
    hourButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: c.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hourButtonText: { color: c.primaryDark, fontSize: 24, fontWeight: '700' },
    hourLabel: { color: c.text, fontSize: 17, fontWeight: '800' },
    extensionNotice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      padding: 12,
      marginTop: 16,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: c.success + '55',
      backgroundColor: c.successSoft,
    },
    extensionNoticeIcon: {
      width: 36,
      height: 36,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
    },
    extensionNoticeCopy: { flex: 1 },
    extensionNoticeTitle: {
      color: c.success,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.7,
    },
    extensionNoticeText: {
      color: c.textSecondary,
      fontSize: 10,
      lineHeight: 14,
      marginTop: 3,
    },
    pointsSummary: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      padding: 14,
      marginTop: 2,
      marginBottom: 14,
      borderRadius: 17,
      backgroundColor: c.primarySoft,
      borderWidth: 1,
      borderColor: c.border,
    },
    pointsSummaryIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
    },
    pointsSummaryCopy: { flex: 1 },
    pointsSummaryLabel: {
      color: c.textSecondary,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.8,
    },
    pointsSummaryDescription: {
      color: c.textSecondary,
      fontSize: 10,
      lineHeight: 14,
      marginTop: 3,
    },
    pointsSummaryValue: {
      color: c.primaryDark,
      fontSize: 17,
      fontWeight: '900',
      textAlign: 'right',
    },
    emptyOptions: {
      color: c.danger,
      backgroundColor: c.danger + '18',
      borderRadius: 10,
      padding: 12,
      marginTop: 12,
      lineHeight: 19,
    },
  });

  const manualEntryContent = showManualToken ? (
    <View style={styles.manualEntryForm}>
      <TextInput
        value={token}
        onChangeText={setToken}
        placeholder="Paste facility QR token"
        placeholderTextColor="rgba(255,255,255,0.55)"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={handleManualScan}
        style={styles.manualTokenInput}
        accessibilityLabel="Facility QR token"
      />
      <Pressable
        style={[
          styles.manualEntryButton,
          (scanning || !token.trim()) && styles.primaryButtonDisabled,
        ]}
        onPress={handleManualScan}
        disabled={scanning || !token.trim()}
        accessibilityRole="button"
      >
        {scanning ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <MaterialCommunityIcons
            name="check-circle-outline"
            size={17}
            color="#FFFFFF"
          />
        )}
        <Text style={styles.manualEntryButtonText}>
          {scanning ? 'Checking code...' : 'Continue with code'}
        </Text>
      </Pressable>
      <Pressable
        onPress={() => setShowManualToken(false)}
        style={styles.manualEntryButton}
        accessibilityRole="button"
      >
        <MaterialCommunityIcons
          name="camera-outline"
          size={17}
          color="#FFFFFF"
        />
        <Text style={styles.manualEntryButtonText}>Back to camera</Text>
      </Pressable>
    </View>
  ) : (
    <Pressable
      style={styles.manualEntryButton}
      onPress={() => setShowManualToken(true)}
      accessibilityRole="button"
    >
      <MaterialCommunityIcons
        name="keyboard-outline"
        size={17}
        color="#FFFFFF"
      />
      <Text style={styles.manualEntryButtonText}>Enter code manually</Text>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      {permission === null ? (
        <View style={styles.fullPermissionPanel}>
          <ActivityIndicator color="#FFFFFF" />
        </View>
      ) : permission.granted && isFocused ? (
        <View style={styles.fullCamera}>
          {cameraEnabled && !scanning && !preview && (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={handleBarcodeScanned}
            />
          )}
          {!preview && (
            <View
              style={[
                styles.fullCameraOverlay,
                {
                  paddingTop: Math.max(insets.top, 16) + 8,
                  paddingBottom: insets.bottom + 90,
                },
              ]}
              pointerEvents="box-none"
            >
              <View style={styles.scannerHeader}>
                <View style={styles.scannerBrand}>
                  <View style={styles.scannerBrandIcon}>
                    <MaterialCommunityIcons
                      name="infinity"
                      size={23}
                      color={c.brandMarkForeground}
                    />
                  </View>
                  <View>
                    <Text style={styles.scannerEyebrow}>ONEPASS ACCESS</Text>
                    <Text style={styles.scannerTitle}>Scan to enter</Text>
                  </View>
                </View>
                <View style={styles.cameraReadyBadge}>
                  <View
                    style={[
                      styles.cameraReadyDot,
                      scanning && { backgroundColor: '#F6C66A' },
                    ]}
                  />
                  <Text style={styles.cameraReadyText}>
                    {scanning ? 'CHECKING' : 'LIVE'}
                  </Text>
                </View>
              </View>

              {error && (
                <View style={styles.scanFeedback}>
                  <MaterialCommunityIcons
                    name="alert-circle-outline"
                    size={18}
                    color="#FF9A9F"
                  />
                  <Text style={styles.scanFeedbackText}>{error}</Text>
                </View>
              )}

              <View style={styles.scanStage}>
                {scanning ? (
                  <View style={styles.scanLoading}>
                    <ActivityIndicator color="#8FE4B8" />
                    <Text style={styles.scanLoadingText}>
                      Checking facility code…
                    </Text>
                  </View>
                ) : cameraEnabled ? (
                  <View style={styles.fullScannerFrame}>
                    <Animated.View
                      style={[
                        styles.scanLine,
                        { transform: [{ translateY: scanLineTranslateY }] },
                      ]}
                    />
                  </View>
                ) : null}
              </View>

              <View style={styles.scanGuideCard}>
                <View style={styles.scanGuideHeader}>
                  <View style={styles.scanGuideIcon}>
                    <MaterialCommunityIcons
                      name="qrcode-scan"
                      size={21}
                      color="#8FE4B8"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.scanGuideHeading}>
                      {scanning ? 'One moment' : 'Align the QR code'}
                    </Text>
                    <Text style={styles.scanGuideText}>
                      {scanning
                        ? 'We’re securely checking this facility code.'
                        : 'Keep the code inside the frame. Your available access options appear next.'}
                    </Text>
                  </View>
                </View>
                <View style={styles.guideDivider} />
                {manualEntryContent}
              </View>
            </View>
          )}
        </View>
      ) : (
        <View
          style={[
            styles.fullPermissionPanel,
            { paddingBottom: insets.bottom + 90 },
          ]}
        >
          <View style={styles.permissionIcon}>
            <MaterialCommunityIcons
              name="camera-outline"
              size={30}
              color="#FFFFFF"
            />
          </View>
          <Text style={styles.permissionTitle}>Camera access needed</Text>
          <Text style={styles.permissionText}>
            Allow camera access to scan a facility QR code and see your access options.
          </Text>
          <Pressable
            style={styles.primaryButton}
            onPress={() =>
              permission.canAskAgain
                ? void requestCameraAccess()
                : void openCameraSettings()
            }
            accessibilityRole="button"
          >
            <Text style={styles.primaryButtonText}>
              {permission.canAskAgain ? 'Allow camera' : 'Open settings'}
            </Text>
          </Pressable>
          <View style={{ width: '100%', marginTop: 12 }}>
            {manualEntryContent}
          </View>
        </View>
      )}

      <Modal
        visible={preview !== null}
        transparent
        animationType="slide"
        onRequestClose={handleScanAgain}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={handleScanAgain}
            disabled={confirming}
            accessibilityRole="button"
            accessibilityLabel="Close facility access options"
          />
          {preview && (
            <View style={styles.modalCard}>
              <View style={styles.modalHandle} />
              <ScrollView
                contentContainerStyle={styles.modalContent}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.modalHeader}>
                  <View style={styles.modalHeaderIcon}>
                    <MaterialCommunityIcons
                      name="check-circle-outline"
                      size={23}
                      color={c.success}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalEyebrow}>QR CODE VERIFIED</Text>
                    <Text style={styles.modalTitle}>Review your visit</Text>
                  </View>
                </View>
                <Text style={styles.facilityName}>{preview.facility.name}</Text>
                <Text style={styles.detail}>
                  {preview.facility.category} · {preview.facility.address},{' '}
                  {preview.facility.city}
                </Text>
                <View style={styles.previewMeta}>
                  <View>
                    <Text style={styles.previewMetaLabel}>Facility rate</Text>
                    <Text style={styles.previewMetaValue}>
                      {preview.facility.pointsPerHour.toLocaleString()} pts / hr
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.previewMetaLabel}>
                      {accessMethod === 'facility_package'
                        ? 'Package hours'
                        : accessMethod === 'onepass_pass'
                          ? 'Pass balance'
                          : 'Wallet balance'}
                    </Text>
                    <Text style={styles.previewMetaValue}>
                      {accessMethod === 'facility_package'
                        ? `${selectedPackage?.hoursRemaining ?? 0} hrs`
                        : accessMethod === 'onepass_pass'
                          ? `${(selectedPass?.pointsRemaining ?? 0).toLocaleString()} pts`
                          : `${preview.wallet.totalAvailablePoints.toLocaleString()} pts`}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                  Wallet points
                </Text>
                <Pressable
                  style={[
                    styles.option,
                    accessMethod === 'wallet_points' && styles.optionSelected,
                    preview.accessOptions.walletPoints.maxHours < 1 &&
                      styles.optionDisabled,
                  ]}
                  disabled={preview.accessOptions.walletPoints.maxHours < 1}
                  onPress={() => {
                    setAccessMethod('wallet_points');
                    setHours(1);
                  }}
                  accessibilityRole="button"
                >
                  <View style={styles.optionHeader}>
                    <Text style={styles.optionTitle}>
                      {preview.facility.pointsPerHour} points per hour
                    </Text>
                    {accessMethod === 'wallet_points' && (
                      <View style={styles.optionCheck}>
                        <MaterialCommunityIcons
                          name="check"
                          size={14}
                          color={c.onPrimaryAction}
                        />
                      </View>
                    )}
                  </View>
                  <Text style={styles.optionDetail}>
                    Balance: {preview.wallet.totalAvailablePoints} points · up
                    to {preview.accessOptions.walletPoints.maxHours} hour(s)
                  </Text>
                </Pressable>

                <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                  Universal OnePass
                </Text>
                {preview.accessOptions.onePass.length ? (
                  preview.accessOptions.onePass.map((pass) => (
                    <Pressable
                      key={pass.subscriptionId}
                      style={[
                        styles.option,
                        accessMethod === 'onepass_pass' &&
                          selectedPassId === pass.subscriptionId &&
                          styles.optionSelected,
                        pass.maxHours < 1 && styles.optionDisabled,
                      ]}
                      disabled={pass.maxHours < 1}
                      onPress={() => {
                        setAccessMethod('onepass_pass');
                        setSelectedPassId(pass.subscriptionId);
                        setHours(1);
                      }}
                      accessibilityRole="button"
                    >
                      <View style={styles.optionHeader}>
                        <Text style={styles.optionTitle}>{pass.plan.name}</Text>
                        {accessMethod === 'onepass_pass' &&
                          selectedPassId === pass.subscriptionId && (
                            <View style={styles.optionCheck}>
                              <MaterialCommunityIcons
                                name="check"
                                size={14}
                                color={c.onPrimaryAction}
                              />
                            </View>
                          )}
                      </View>
                      <Text style={styles.optionDetail}>
                        {pass.pointsRemaining.toLocaleString()} points left · up
                        to {pass.maxHours} hour(s) · expires{' '}
                        {new Date(pass.expiresAt).toLocaleDateString()}
                      </Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.optionDetail}>
                    No active universal pass is available.
                  </Text>
                )}

                <Text style={[styles.sectionTitle, { marginTop: 18 }]}>
                  Facility packages
                </Text>
                {preview.accessOptions.facilityPackages.length ? (
                  preview.accessOptions.facilityPackages.map((facilityPackage) => (
                    <Pressable
                      key={facilityPackage.subscriptionId}
                      style={[
                        styles.option,
                        accessMethod === 'facility_package' &&
                          selectedPackageId ===
                            facilityPackage.subscriptionId &&
                          styles.optionSelected,
                        facilityPackage.maxHours < 1 && styles.optionDisabled,
                      ]}
                      disabled={facilityPackage.maxHours < 1}
                      onPress={() => {
                        setAccessMethod('facility_package');
                        setSelectedPackageId(
                          facilityPackage.subscriptionId
                        );
                        setHours(1);
                      }}
                      accessibilityRole="button"
                    >
                      <View style={styles.optionHeader}>
                        <Text style={styles.optionTitle}>
                          {facilityPackage.packageType} facility package
                        </Text>
                        {accessMethod === 'facility_package' &&
                          selectedPackageId ===
                            facilityPackage.subscriptionId && (
                            <View style={styles.optionCheck}>
                              <MaterialCommunityIcons
                                name="check"
                                size={14}
                                color={c.onPrimaryAction}
                              />
                            </View>
                          )}
                      </View>
                      <Text style={styles.optionDetail}>
                        {facilityPackage.hoursRemaining} hour(s) remaining · up
                        to {facilityPackage.maxHours} hour(s) · expires{' '}
                        {new Date(facilityPackage.expiresAt).toLocaleDateString()}
                      </Text>
                    </Pressable>
                  ))
                ) : (
                  <Text style={styles.optionDetail}>
                    No active facility package is available.
                  </Text>
                )}

                {canConfirm ? (
                  <>
                    {preview.activeAccess && (
                      <View style={styles.extensionNotice}>
                        <View style={styles.extensionNoticeIcon}>
                          <MaterialCommunityIcons
                            name="clock-plus-outline"
                            size={18}
                            color={c.success}
                          />
                        </View>
                        <View style={styles.extensionNoticeCopy}>
                          <Text style={styles.extensionNoticeTitle}>
                            ADDING TO YOUR ACTIVE VISIT
                          </Text>
                          <Text style={styles.extensionNoticeText}>
                            These {hours} hour{hours === 1 ? '' : 's'} will
                            start after your current scheduled end at{' '}
                            {new Date(
                              preview.activeAccess.endsAt
                            ).toLocaleTimeString(undefined, {
                              hour: 'numeric',
                              minute: '2-digit',
                            })}
                            . Only the added hours are charged.
                          </Text>
                        </View>
                      </View>
                    )}
                    <View style={styles.hourControls}>
                      <Pressable
                        style={styles.hourButton}
                        onPress={() => setHours((current) => Math.max(1, current - 1))}
                        accessibilityRole="button"
                        accessibilityLabel="Reduce access duration"
                      >
                        <Text style={styles.hourButtonText}>−</Text>
                      </Pressable>
                      <Text style={styles.hourLabel}>{hours} hour(s)</Text>
                      <Pressable
                        style={[
                          styles.hourButton,
                          hours >= Math.min(maxHours, 24) &&
                            styles.optionDisabled,
                        ]}
                        onPress={() =>
                          setHours((current) =>
                            Math.min(Math.min(maxHours, 24), current + 1)
                          )
                        }
                        disabled={hours >= Math.min(maxHours, 24)}
                        accessibilityRole="button"
                        accessibilityLabel="Increase access duration"
                      >
                        <Text style={styles.hourButtonText}>+</Text>
                      </Pressable>
                    </View>
                    <View
                      style={styles.pointsSummary}
                      accessibilityLiveRegion="polite"
                    >
                      <View style={styles.pointsSummaryIcon}>
                        <MaterialCommunityIcons
                          name={
                            accessMethod === 'facility_package'
                              ? 'clock-outline'
                              : 'wallet-outline'
                          }
                          size={19}
                          color={c.primaryDark}
                        />
                      </View>
                      <View style={styles.pointsSummaryCopy}>
                        <Text style={styles.pointsSummaryLabel}>
                          TOTAL POINTS FOR {hours} HOUR{hours === 1 ? '' : 'S'}
                        </Text>
                        <Text style={styles.pointsSummaryDescription}>
                          {pointsChargeDescription}
                        </Text>
                      </View>
                      <Text style={styles.pointsSummaryValue}>
                        {estimatedPointsUsed.toLocaleString()} pts
                      </Text>
                    </View>
                    <Pressable
                      style={[
                        styles.primaryButton,
                        confirming && styles.primaryButtonDisabled,
                      ]}
                      onPress={() => void handleConfirm()}
                      disabled={confirming}
                    >
                      {confirming ? (
                        <ActivityIndicator color={c.onPrimaryAction} />
                      ) : (
                        <>
                          <MaterialCommunityIcons
                            name="check-circle-outline"
                            size={19}
                            color={c.onPrimaryAction}
                          />
                          <Text style={styles.primaryButtonText}>
                            Confirm {hours}-hour access
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </>
                ) : (
                  <Text style={styles.emptyOptions}>
                    No eligible points or active package is available for this
                    facility.
                  </Text>
                )}
                <Pressable
                  style={styles.secondaryButton}
                  onPress={handleScanAgain}
                  disabled={confirming}
                  accessibilityRole="button"
                >
                  <Text style={styles.secondaryButtonText}>
                    Scan another QR code
                  </Text>
                </Pressable>
              </ScrollView>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}
