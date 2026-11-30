import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '../components/ModernIcon';
import CardPatternOverlay from '../components/CardPatternOverlay';
import OnePassMark from '../components/OnePassMark';
import * as SecureStore from 'expo-secure-store';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { CompositeNavigationProp } from '@react-navigation/native';

import ScreenTexture from '../components/ScreenTexture';
import FacilityPhoto from '../components/FacilityPhoto';
import AuthenticatedProfilePhoto from '../components/AuthenticatedProfilePhoto';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList } from '../navigation/MainTabParamList';
import type { RootStackParamList } from '../navigation/RootStackParamList';
import tileDepth from '../theme/tileDepth';
import {
  CARD_DESIGN_STORAGE_KEY,
  DEFAULT_CARD_DESIGN,
  getCardAccent,
  getCardSkin,
  parseCardDesign,
  type CardDesignSelection,
} from '../theme/cardDesign';
import {
  getAccessHistory,
  getAllFacilities,
  getMyFacilityPackages,
  getMyPassStatus,
  getTransactions,
  getWallet,
  type AccessVisit,
  type Facility,
  type FacilityPackageType,
  type FacilityPackageSubscription,
  type PassStatus,
  type WalletBalance,
  type WalletTransaction,
} from '../services/onepass';
import { API_ORIGIN } from '../services/api';
import {
  findActiveFacilityAccess,
  formatFacilityTimeRemaining,
  getFacilityAccessEndTime,
} from '../utils/activeFacilityAccess';

type HomeNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;
type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

interface ActivityItem {
  id: string;
  title: string;
  subtitle: string;
  amountLabel: string;
  isCredit: boolean;
  createdAt: string;
}

export default function HomeScreen() {
  const { user, token } = useAuth();
  const { theme, isDark, toggleTheme } = useTheme();
  const navigation = useNavigation<HomeNavigation>();
  const c = theme.colors;
  const packageAccents = {
    weekly: isDark ? '#55D98A' : '#168A55',
    monthly: isDark ? '#66D6E4' : c.primaryDark,
  };
  const packageCardColors = {
    weekly: isDark ? '#173C2A' : '#DDF6E8',
    monthly: isDark ? '#18344B' : '#E1F0FC',
  };

  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [facilitySubscriptions, setFacilitySubscriptions] = useState<
    FacilityPackageSubscription[]
  >([]);
  const [visits, setVisits] = useState<AccessVisit[]>([]);
  const [now, setNow] = useState(Date.now);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [passStatus, setPassStatus] = useState<PassStatus | null>(null);
  const [homeCardDesign, setHomeCardDesign] =
    useState<CardDesignSelection>(DEFAULT_CARD_DESIGN);
  const [cardDesignError, setCardDesignError] = useState<string | null>(null);
  const [profilePhotoFailed, setProfilePhotoFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [expandedPackageType, setExpandedPackageType] =
    useState<FacilityPackageType | null>(null);
  const [facilitiesExpanded, setFacilitiesExpanded] = useState(true);
  const [facilityTickerWidth, setFacilityTickerWidth] = useState(0);
  const facilityTickerX = useRef(new Animated.Value(0)).current;

  const loadHome = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrors([]);

    const results = await Promise.allSettled([
      getWallet(),
      getAllFacilities(),
      getTransactions(),
      getAccessHistory(),
      getMyPassStatus(),
      getMyFacilityPackages(),
    ]);

    const nextErrors: string[] = [];

    if (results[0].status === 'fulfilled') {
      setWallet(results[0].value);
    } else {
      nextErrors.push(
        results[0].reason instanceof Error
          ? results[0].reason.message
          : 'Unable to load your wallet.'
      );
    }

    if (results[1].status === 'fulfilled') {
      setFacilities(
        results[1].value
          .filter((facility) => facility.accessEnabled !== false)
      );
    } else {
      nextErrors.push(
        results[1].reason instanceof Error
          ? results[1].reason.message
          : 'Unable to load facilities.'
      );
    }

    if (results[2].status === 'fulfilled') {
      setTransactions(results[2].value.transactions);
    } else {
      nextErrors.push(
        results[2].reason instanceof Error
          ? results[2].reason.message
          : 'Unable to load wallet activity.'
      );
    }

    if (results[3].status === 'fulfilled') {
      setVisits(results[3].value.visits);
    } else {
      nextErrors.push(
        results[3].reason instanceof Error
          ? results[3].reason.message
          : 'Unable to load recent facility visits.'
      );
    }

    if (results[4].status === 'fulfilled') {
      setPassStatus(results[4].value);
    } else {
      setPassStatus(null);
      nextErrors.push(
        results[4].reason instanceof Error
          ? results[4].reason.message
          : 'Unable to load your OnePass pass status.'
      );
    }

    if (results[5].status === 'fulfilled') {
      const now = Date.now();
      setFacilitySubscriptions(
        results[5].value.filter(
          (subscription) =>
            subscription.status === 'active' &&
            subscription.hoursRemaining > 0 &&
            new Date(subscription.expiresAt).getTime() > now
        )
      );
    } else {
      setFacilitySubscriptions([]);
      nextErrors.push(
        results[5].reason instanceof Error
          ? results[5].reason.message
          : 'Unable to load your active facility packages.'
      );
    }

    setErrors(nextErrors);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setNow(Date.now());
      const clock = setInterval(() => setNow(Date.now()), 30_000);
      SecureStore.getItemAsync(CARD_DESIGN_STORAGE_KEY)
        .then((savedDesign) => {
          if (!active) return;
          setHomeCardDesign(parseCardDesign(savedDesign));
          setCardDesignError(null);
        })
        .catch((storageError: unknown) => {
          if (!active) return;
          setCardDesignError(
            storageError instanceof Error
              ? storageError.message
              : 'Unable to load your saved card design.'
          );
        });
      void loadHome();
      return () => {
        active = false;
        clearInterval(clock);
        setExpandedPackageType(null);
      };
    }, [loadHome])
  );

  const activeFacilityAccess = findActiveFacilityAccess(visits, now);
  const activeFacilityEndsAt = activeFacilityAccess
    ? getFacilityAccessEndTime(activeFacilityAccess)
    : null;

  const activity = useMemo(() => {
    const checkIns: ActivityItem[] = visits.map((visit) => ({
      id: `access-${visit._id}`,
      title: visit.facility.name,
      subtitle: `${visit.hoursUsed} hour(s) · ${visit.accessMethod.replace(/_/g, ' ')}`,
      amountLabel:
        visit.accessMethod === 'facility_package'
          ? `${visit.hoursUsed} h`
          : `−${visit.pointsCharged.toLocaleString()} pts`,
      isCredit: false,
      createdAt: visit.accessedAt,
    }));

    const otherTransactions: ActivityItem[] = transactions
      .filter((transaction) => transaction.source !== 'facility_access')
      .map((transaction) => ({
        id: `transaction-${transaction._id}`,
        title: transaction.description || transaction.type,
        subtitle: transaction.type,
        amountLabel:
          transaction.balanceScope === 'facility_package'
            ? 'Package use'
            : `${transaction.type === 'debit' ||
                transaction.type === 'pass_debit'
                ? '−'
                : '+'}${transaction.points.toLocaleString()} pts`,
        isCredit:
          transaction.balanceScope !== 'facility_package' &&
          transaction.balanceAfter >= transaction.balanceBefore,
        createdAt: transaction.createdAt,
      }));

    return [...checkIns, ...otherTransactions]
      .sort(
        (first, second) =>
          new Date(second.createdAt).getTime() -
          new Date(first.createdAt).getTime()
      )
      .slice(0, 3);
  }, [transactions, visits]);

  const facilityPackages = useMemo(
    () =>
      facilities.flatMap((facility) =>
        (['weekly', 'monthly'] as const).flatMap((packageType) => {
          const packageConfig = facility.packages?.[packageType];
          return packageConfig
            ? [{ facility, packageType, ...packageConfig }]
            : [];
        })
      ),
    [facilities]
  );
  const visibleFacilityPackages = useMemo(
    () =>
      facilityPackages.filter(
        (facilityPackage) =>
          facilityPackage.packageType === expandedPackageType
      ),
    [expandedPackageType, facilityPackages]
  );

  useEffect(() => {
    if (
      !facilitiesExpanded ||
      facilities.length === 0 ||
      facilityTickerWidth === 0
    ) {
      return undefined;
    }

    facilityTickerX.setValue(0);
    const ticker = Animated.loop(
      Animated.timing(facilityTickerX, {
        toValue: -facilityTickerWidth,
        duration: Math.max(30000, facilityTickerWidth * 45),
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    ticker.start();
    return () => ticker.stop();
  }, [
    facilities.length,
    facilitiesExpanded,
    facilityTickerWidth,
    facilityTickerX,
  ]);

  const firstName = user?.fullName?.trim().split(/\s+/)[0] || 'there';
  const profilePhotoUri = user?.profilePhotoUrl
    ? `${user.profilePhotoUrl.startsWith('http') ? '' : API_ORIGIN}${user.profilePhotoUrl}${user.profilePhotoUrl.includes('?') ? '&' : '?'}v=${encodeURIComponent(user.updatedAt ?? '')}`
    : null;
  const homeCardSkin = getCardSkin(homeCardDesign.skinId);
  const homeCardAccent = getCardAccent(homeCardDesign.accentId);
  const initials = user?.fullName
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'OP';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good Morning,' : hour < 18 ? 'Good Afternoon,' : 'Good Evening,';

  useEffect(() => {
    setProfilePhotoFailed(false);
  }, [profilePhotoUri]);

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: { paddingBottom: 120 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginBottom: 8,
    },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 },
    brandMark: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: c.brandMarkBackground,
      alignItems: 'center',
      justifyContent: 'center',
      ...tileDepth,
    },
    brandName: { color: c.text, fontSize: 15, fontWeight: '800' },
    brandSubtitle: {
      color: c.textSecondary,
      fontSize: 10,
      fontWeight: '600',
      marginTop: 1,
    },
    profileButton: {
      width: 40,
      height: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatar: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.surfaceSecondary,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    avatarText: { color: c.primaryDark, fontSize: 13, fontWeight: '800' },
    avatarImage: { width: '100%', height: '100%', borderRadius: 20 },
    greeting: { color: c.textSecondary, fontSize: 12, lineHeight: 16 },
    userName: {
      color: c.text,
      fontSize: 23,
      lineHeight: 29,
      fontWeight: '800',
    },
    greetingRow: {
      paddingHorizontal: 14,
      paddingTop: 0,
      paddingBottom: 8,
    },
    headerActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    headerButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceSecondary,
    },
    notificationBadge: {
      position: 'absolute',
      top: 5,
      right: 5,
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: c.danger,
      borderWidth: 1,
      borderColor: c.background,
    },
    main: {
      paddingHorizontal: 12,
      paddingTop: 4,
      gap: 20,
    },
    walletCardShell: {
      borderRadius: 26,
      ...tileDepth,
    },
    walletCard: {
      overflow: 'hidden',
      borderRadius: 26,
      backgroundColor: c.primaryAction,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.25)',
      padding: 20,
      minHeight: 208,
    },
    walletDesignError: {
      color: c.danger,
      fontSize: 11,
      lineHeight: 16,
    },
    walletTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    walletLabel: {
      color: '#FFFFFF',
      opacity: 0.82,
      fontSize: 11,
      lineHeight: 16,
      fontWeight: '800',
      letterSpacing: 1.1,
      textTransform: 'uppercase',
    },
    homeWalletIcon: {
      width: 44,
      height: 44,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.16)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.18)',
    },
    walletBalance: {
      color: '#FFFFFF',
      fontSize: 34,
      lineHeight: 42,
      fontWeight: '900',
      letterSpacing: -0.7,
      marginTop: 12,
    },
    walletPill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
      borderRadius: 12,
      paddingHorizontal: 12,
      paddingVertical: 7,
      marginTop: 10,
      backgroundColor: 'rgba(255,255,255,0.12)',
    },
    walletPillText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
    walletCardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 13,
      paddingTop: 11,
      borderTopWidth: 1,
      borderTopColor: 'rgba(255,255,255,0.2)',
    },
    walletCardFooterText: {
      color: '#FFFFFF',
      fontSize: 11,
      fontWeight: '700',
      opacity: 0.9,
    },
    activeHoursCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 14,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      ...tileDepth,
    },
    activeHoursCardLive: {
      borderColor: c.success + '66',
      backgroundColor: c.successSoft,
    },
    activeHoursIcon: {
      width: 44,
      height: 44,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    activeHoursCopy: { flex: 1, gap: 3 },
    activeHoursTitle: { color: c.text, fontSize: 13, fontWeight: '800' },
    activeHoursFacility: { color: c.textSecondary, fontSize: 11 },
    activeHoursMeta: {
      color: c.textSecondary,
      fontSize: 10,
      fontWeight: '600',
    },
    activeHoursBadge: {
      borderRadius: 14,
      paddingHorizontal: 9,
      paddingVertical: 6,
      backgroundColor: c.successSoft,
    },
    activeHoursBadgeInactive: { backgroundColor: c.surfaceSecondary },
    activeHoursBadgeText: {
      color: c.success,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.4,
    },
    activeHoursBadgeTextInactive: { color: c.textSecondary },
    section: { gap: 10 },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    sectionTitle: { color: c.text, fontSize: 20, fontWeight: '700' },
    sectionLink: { color: c.primaryDark, fontSize: 14, fontWeight: '600' },
    actionGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'stretch',
      gap: 8,
      paddingBottom: 4,
    },
    actionCard: {
      width: '47%',
      minHeight: 48,
      flexDirection: 'row',
      flexShrink: 1,
      alignItems: 'center',
      justifyContent: 'flex-start',
      gap: 8,
      backgroundColor: c.surfaceSecondary,
      borderWidth: 1,
      borderColor: `${c.primary}38`,
      borderRadius: 15,
      paddingHorizontal: 9,
      paddingVertical: 7,
    },
    actionCardDisabled: { opacity: 0.5 },
    actionIconCircle: {
      width: 27,
      height: 27,
      borderRadius: 10,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionBadge: {
      color: c.warning,
      backgroundColor: c.warning + '18',
      borderRadius: 12,
      paddingHorizontal: 8,
      paddingVertical: 4,
      fontSize: 9,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    actionTitle: { flex: 1, color: c.text, fontSize: 11, fontWeight: '700' },
    actionStatus: {
      color: c.textSecondary,
      fontSize: 10,
      marginTop: 3,
    },
    passCard: {
      backgroundColor: c.successSoft,
      borderColor: c.success + '55',
      borderWidth: 1,
      borderRadius: 20,
      padding: 14,
      gap: 12,
      shadowColor: '#0F172A',
      shadowOpacity: 0.05,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
      ...tileDepth,
    },
    passHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    passStatusWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    passLabel: {
      color: c.success,
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 0.7,
    },
    passTag: {
      color: c.success,
      backgroundColor: c.successSoft,
      borderRadius: 16,
      paddingHorizontal: 9,
      paddingVertical: 5,
      fontSize: 11,
      fontWeight: '600',
    },
    passTitle: { color: c.success, fontSize: 18, fontWeight: '700' },
    passDescription: {
      color: c.success,
      fontSize: 14,
      lineHeight: 21,
      marginTop: 4,
    },
    passButton: {
      minHeight: 44,
      backgroundColor: c.successAction,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      shadowColor: c.successAction,
      shadowOpacity: 0.18,
      shadowRadius: 9,
      shadowOffset: { width: 0, height: 4 },
      elevation: 3,
    },
    passButtonText: { color: c.onSuccessAction, fontSize: 14, fontWeight: '700' },
    activePackageCard: {
      backgroundColor: c.surface,
      borderColor: c.primary + '55',
      borderWidth: 1,
      borderRadius: 18,
      padding: 14,
      gap: 7,
      ...tileDepth,
    },
    activePackageHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    activePackageLabel: {
      color: c.primaryDark,
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 0.6,
      textTransform: 'uppercase',
    },
    activePackageName: { color: c.text, fontSize: 16, fontWeight: '800' },
    activePackageMeta: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 18,
    },
    recommendation: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderLeftWidth: 4,
      borderLeftColor: c.success,
      borderRadius: 18,
      padding: 16,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      shadowColor: '#0F172A',
      shadowOpacity: 0.04,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
      ...tileDepth,
    },
    recommendationIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.successSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    recommendationBody: { flex: 1 },
    recommendationTitle: {
      color: c.text,
      fontSize: 13,
      fontWeight: '700',
      marginBottom: 4,
    },
    recommendationText: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 19,
    },
    recommendationButton: {
      alignSelf: 'flex-start',
      backgroundColor: c.successSoft,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 8,
      marginTop: 8,
    },
    recommendationButtonText: {
      color: c.success,
      fontSize: 12,
      fontWeight: '700',
    },
    facilitySectionToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    facilityTickerViewport: { overflow: 'hidden' },
    facilityTickerTrack: { flexDirection: 'row' },
    facilityTickerGroup: {
      flexDirection: 'row',
      gap: 10,
      paddingRight: 10,
    },
    facilityTickerCard: {
      width: 270,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 20,
      overflow: 'hidden',
      shadowColor: '#0F172A',
      shadowOpacity: 0.05,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
      ...tileDepth,
    },
    facilityTickerImage: {
      height: 128,
      backgroundColor: c.surfaceSecondary,
    },
    facilityTickerPhoto: {
      width: '100%',
      height: '100%',
    },
    facilityTickerBody: { padding: 13 },
    facilityTickerCardHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    facilityTickerIcon: {
      width: 38,
      height: 38,
      borderRadius: 13,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    facilityTickerCopy: { flex: 1, minWidth: 0 },
    facilityName: {
      color: c.text,
      fontSize: 16,
      fontWeight: '800',
    },
    facilityMeta: {
      color: c.textSecondary,
      fontSize: 12,
      lineHeight: 17,
      marginTop: 3,
    },
    facilityTickerFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 11,
      paddingTop: 9,
      borderTopWidth: 1,
      borderTopColor: c.border,
    },
    facilityPoints: {
      color: c.primaryDark,
      fontSize: 13,
      fontWeight: '800',
    },
    packageAccordionRow: { flexDirection: 'row', gap: 10 },
    packageAccordion: {
      flex: 1,
      minHeight: 74,
      padding: 12,
      borderRadius: 16,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      justifyContent: 'space-between',
      ...tileDepth,
    },
    packageAccordionTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    packageAccordionIcon: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    packageAccordionTitle: {
      color: c.text,
      fontSize: 14,
      fontWeight: '800',
      marginTop: 7,
    },
    packageAccordionCount: {
      color: c.textSecondary,
      fontSize: 11,
      marginTop: 2,
    },
    packageCards: { gap: 12 },
    packageCard: {
      padding: 17,
      borderRadius: 18,
      backgroundColor: isDark ? '#202124' : c.surface,
      borderWidth: 1,
      marginBottom: 2,
      ...tileDepth,
    },
    packageBrandRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    packageBrandIcon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    packageBrand: {
      flex: 1,
      color: c.text,
      fontSize: 14,
      fontWeight: '900',
      letterSpacing: 0.2,
    },
    packageType: {
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.7,
    },
    packageTitle: {
      fontSize: 26,
      lineHeight: 32,
      fontWeight: '900',
      marginTop: 16,
    },
    packageSubtitle: {
      color: c.text,
      fontSize: 17,
      lineHeight: 23,
      fontWeight: '800',
      marginTop: 5,
    },
    packagePrice: {
      color: c.text,
      fontSize: 20,
      lineHeight: 26,
      fontWeight: '900',
      marginTop: 10,
    },
    packagePriceUnit: {
      color: isDark ? '#B8BDC5' : c.textSecondary,
      fontWeight: '700',
    },
    packageDivider: {
      height: 1,
      backgroundColor: isDark ? '#44474C' : c.border,
      marginVertical: 17,
    },
    packageBenefits: { gap: 7, marginBottom: 18 },
    packageBenefit: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    packageBenefitBullet: {
      color: c.text,
      fontSize: 18,
      lineHeight: 23,
      fontWeight: '800',
    },
    packageBenefitText: {
      flex: 1,
      color: c.text,
      fontSize: 15,
      lineHeight: 22,
    },
    packageAction: {
      minHeight: 49,
      borderRadius: 26,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    packageActionText: {
      color: isDark ? '#07130B' : '#FFFFFF',
      fontSize: 15,
      fontWeight: '900',
      textAlign: 'center',
    },
    activityCard: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 20,
      shadowColor: '#0F172A',
      shadowOpacity: 0.05,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 4 },
      elevation: 2,
      ...tileDepth,
    },
    activityRow: {
      minHeight: 70,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
      padding: 14,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    activityInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
    activityIcon: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: c.surfaceSecondary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    activityTitle: { color: c.text, fontSize: 13, fontWeight: '700' },
    activitySubtitle: { color: c.textSecondary, fontSize: 12, marginTop: 3 },
    activityPoints: { fontSize: 12, fontWeight: '700', textAlign: 'right' },
    positive: { color: c.success },
    negative: { color: c.danger },
    loading: { padding: 20, alignItems: 'center' },
    empty: {
      color: c.textSecondary,
      textAlign: 'center',
      backgroundColor: c.surface,
      padding: 20,
      borderRadius: 16,
    },
    errorBox: {
      backgroundColor: c.danger + '18',
      borderRadius: 12,
      padding: 12,
      gap: 5,
    },
    errorText: { color: c.danger, fontSize: 13, lineHeight: 18 },
  });

  const shortcuts: {
    label: string;
    icon: IconName;
    action: () => void;
    accent: string;
    disabled?: boolean;
  }[] = [
    {
      label: 'Top Up Points',
      icon: 'wallet-plus-outline',
      action: () =>
        navigation.navigate('Wallet', {
          screen: 'AddPoints',
          initial: false,
        }),
      accent: c.success,
      disabled: !__DEV__,
    },
    {
      label: 'Discover Facilities',
      icon: 'map-search-outline',
      action: () => navigation.navigate('Explore'),
      accent: c.secondaryDark,
    },
    {
      label: 'Monthly History',
      icon: 'calendar-month-outline',
      action: () => navigation.navigate('MonthlyHistory'),
      accent: c.primaryDark,
    },
    {
      label: 'AI Assistant',
      icon: 'robot-outline',
      action: () => navigation.navigate('Assistant'),
      accent: c.primaryDark,
    },
  ];

  const categoryIcon = (category: string): IconName => {
    const normalized = category.toLowerCase();
    if (normalized.includes('fitness') || normalized.includes('gym')) return 'dumbbell';
    if (normalized.includes('pool') || normalized.includes('swim')) return 'swim';
    if (normalized.includes('work')) return 'briefcase-outline';
    return 'star-outline';
  };

  const formatActivityTime = (date: string) =>
    new Date(date).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    });

  const renderFacilityTickerCards = () =>
    facilities.map((facility) => (
      <Pressable
        key={facility._id}
        style={styles.facilityTickerCard}
        onPress={() =>
          navigation.navigate('FacilityDetails', {
            facilityId: facility._id,
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`${facility.name}, ${facility.category}, ${facility.city}`}
      >
        <View style={styles.facilityTickerImage}>
          <FacilityPhoto
            name={facility.name}
            category={facility.category}
            photoUrl={facility.photos?.[0]}
            style={styles.facilityTickerPhoto}
          />
        </View>
        <View style={styles.facilityTickerBody}>
          <View style={styles.facilityTickerCardHeader}>
            <View style={styles.facilityTickerCopy}>
              <Text style={styles.facilityName} numberOfLines={1}>
                {facility.name}
              </Text>
              <Text style={styles.facilityMeta} numberOfLines={1}>
                {facility.category} · {facility.city}
              </Text>
            </View>
            <View style={styles.facilityTickerIcon}>
              <MaterialCommunityIcons
                name={categoryIcon(facility.category)}
                size={21}
                color={c.primaryDark}
              />
            </View>
          </View>
          <View style={styles.facilityTickerFooter}>
            <Text style={styles.facilityPoints}>
              {(facility.pointsPerHour ?? facility.pointsPerVisit).toLocaleString()}
              {' '}points/hour
            </Text>
            <MaterialCommunityIcons
              name="chevron-right"
              size={20}
              color={c.primaryDark}
            />
          </View>
        </View>
      </Pressable>
    ));

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenTexture color={c.primary} />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadHome(true)}
            tintColor={c.primaryDark}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <OnePassMark size={30} />
            </View>
            <View>
              <Text style={styles.brandName}>OnePass</Text>
              <Text style={styles.brandSubtitle}>Home</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              style={styles.headerButton}
              onPress={toggleTheme}
              accessibilityRole="button"
              accessibilityLabel={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            >
              <MaterialCommunityIcons
                name={isDark ? 'weather-sunny' : 'moon-waning-crescent'}
                size={20}
                color={c.primaryDark}
              />
            </Pressable>
            <Pressable
              style={styles.headerButton}
              onPress={() => navigation.navigate('Notifications')}
              accessibilityRole="button"
              accessibilityLabel="Open notifications"
            >
              <MaterialCommunityIcons
                name="bell-outline"
                size={20}
                color={c.primaryDark}
              />
              <View style={styles.notificationBadge} />
            </Pressable>
          <Pressable
            style={styles.profileButton}
            onPress={() => navigation.navigate('Profile')}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <View style={styles.avatar}>
              {profilePhotoUri && !profilePhotoFailed ? (
                <AuthenticatedProfilePhoto
                  photoUrl={profilePhotoUri}
                  token={token}
                  userId={user?.id}
                  updatedAt={user?.updatedAt}
                  style={styles.avatarImage}
                  onError={() => setProfilePhotoFailed(true)}
                />
              ) : (
                <Text style={styles.avatarText}>{initials}</Text>
              )}
            </View>
          </Pressable>
          </View>
        </View>

        <View style={styles.greetingRow}>
          <Text style={styles.greeting}>{greeting}</Text>
          <Text style={styles.userName}>{firstName} 👋</Text>
        </View>

        <View style={styles.main}>
          {errors.length > 0 && (
            <View style={styles.errorBox}>
              {errors.map((message, index) => (
                <Text key={`${index}-${message}`} style={styles.errorText}>
                  {message}
                </Text>
              ))}
            </View>
          )}

          <View style={styles.walletCardShell}>
            <Pressable
              style={[
                styles.walletCard,
                {
                  backgroundColor: homeCardSkin.color,
                  borderColor: homeCardAccent.color,
                },
              ]}
              onPress={() => navigation.navigate('Wallet')}
              accessibilityRole="button"
              accessibilityLabel="Open wallet and points balance"
            >
              <CardPatternOverlay
                pattern={homeCardSkin.pattern}
                accent={homeCardAccent.color}
                animated
              />
              <View style={styles.walletTop}>
                <View>
                  <Text
                    style={[
                      styles.walletLabel,
                      { color: homeCardSkin.textColor },
                    ]}
                  >
                    Available Balance
                  </Text>
                  {loading && !wallet ? (
                    <ActivityIndicator
                      style={{ alignSelf: 'flex-start', marginTop: 12 }}
                      color={homeCardSkin.textColor}
                    />
                  ) : (
                    <Text
                      style={[
                        styles.walletBalance,
                        { color: homeCardSkin.textColor },
                      ]}
                    >
                      {wallet?.totalAvailablePoints.toLocaleString() ?? '—'} Points
                    </Text>
                  )}
                </View>
                <View style={styles.homeWalletIcon}>
                  <MaterialCommunityIcons
                    name="wallet-outline"
                    size={23}
                    color={homeCardSkin.textColor}
                  />
                </View>
              </View>
              <View
                style={[
                  styles.walletPill,
                  {
                    borderColor: `${homeCardAccent.color}99`,
                  },
                ]}
              >
                <Text style={[styles.walletPillText, { color: '#FFFFFF' }]}>
                  {wallet
                    ? `${wallet.bonusPoints.toLocaleString()} bonus · ${wallet.purchasedPoints.toLocaleString()} purchased`
                    : 'OnePass wallet balance'}
                </Text>
              </View>
              <View
                pointerEvents="none"
                style={[
                  styles.walletCardFooter,
                  {
                    borderTopColor: `${homeCardSkin.textColor}55`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.walletCardFooterText,
                    { color: homeCardSkin.textColor },
                  ]}
                >
                  Tap to open your wallet
                </Text>
                <MaterialCommunityIcons
                  name="arrow-top-right"
                  size={17}
                  color={homeCardSkin.textColor}
                />
              </View>
            </Pressable>
          </View>
          {cardDesignError && (
            <Text style={styles.walletDesignError}>
              Card design error: {cardDesignError}
            </Text>
          )}

          <Pressable
            style={[
              styles.activeHoursCard,
              activeFacilityAccess && styles.activeHoursCardLive,
            ]}
            onPress={() => navigation.navigate('ActiveFacilityHours')}
            accessibilityRole="button"
            accessibilityLabel={
              activeFacilityAccess
                ? `View active facility access at ${activeFacilityAccess.facility.name}`
                : 'View active facility hours'
            }
          >
            <View style={styles.activeHoursIcon}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={21}
                color={activeFacilityAccess ? c.success : c.primaryDark}
              />
            </View>
            <View style={styles.activeHoursCopy}>
              <Text style={styles.activeHoursTitle}>Active facility hours</Text>
              <Text style={styles.activeHoursFacility} numberOfLines={1}>
                {activeFacilityAccess?.facility.name ??
                  (loading && visits.length === 0
                    ? 'Checking your current access…'
                    : 'No active facility visit')}
              </Text>
              {activeFacilityAccess && activeFacilityEndsAt !== null ? (
                <Text style={styles.activeHoursMeta}>
                  {formatFacilityTimeRemaining(activeFacilityEndsAt, now)} · ends{' '}
                  {new Date(activeFacilityEndsAt).toLocaleTimeString(undefined, {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              ) : (
                <Text style={styles.activeHoursMeta}>
                  Tap to view your active access details
                </Text>
              )}
            </View>
            <View
              style={[
                styles.activeHoursBadge,
                !activeFacilityAccess && styles.activeHoursBadgeInactive,
              ]}
            >
              <Text
                style={[
                  styles.activeHoursBadgeText,
                  !activeFacilityAccess && styles.activeHoursBadgeTextInactive,
                ]}
              >
                {activeFacilityAccess ? 'ACTIVE' : 'VIEW'}
              </Text>
            </View>
          </Pressable>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Quick Actions</Text>
            <View style={styles.actionGrid}>
              {shortcuts.map((shortcut) => (
                <Pressable
                  key={shortcut.label}
                  style={[
                    styles.actionCard,
                    shortcut.disabled && styles.actionCardDisabled,
                  ]}
                  onPress={shortcut.action}
                  disabled={shortcut.disabled}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: shortcut.disabled ?? false }}
                >
                  <View
                    style={[
                      styles.actionIconCircle,
                      { backgroundColor: `${shortcut.accent}18` },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name={shortcut.icon}
                      size={17}
                      color={shortcut.accent}
                    />
                  </View>
                  <Text style={styles.actionTitle} numberOfLines={1}>
                    {shortcut.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your active passes</Text>
              <Pressable
                onPress={() =>
                  navigation.navigate('Wallet', {
                    screen: 'MyPackages',
                    initial: false,
                  })
                }
                accessibilityRole="button"
              >
                <Text style={styles.sectionLink}>View all</Text>
              </Pressable>
            </View>
            {loading &&
            !passStatus?.hasActivePass &&
            facilitySubscriptions.length === 0 ? (
              <View style={styles.loading}>
                <ActivityIndicator color={c.primaryDark} />
              </View>
            ) : !passStatus?.hasActivePass &&
              facilitySubscriptions.length === 0 ? (
              <Text style={styles.empty}>
                No active OnePass passes or facility packages.
              </Text>
            ) : (
              <>
                {passStatus?.subscriptions.slice(0, 2).map((subscription) => (
                  <View key={subscription._id} style={styles.passCard}>
                    <View style={styles.passHeader}>
                      <View style={styles.passStatusWrap}>
                        <MaterialCommunityIcons
                          name="check-circle"
                          size={16}
                          color={c.success}
                        />
                        <Text style={styles.passLabel}>ACTIVE ONEPASS</Text>
                      </View>
                      <Text style={styles.passTag}>
                        {subscription.plan.duration}
                      </Text>
                    </View>
                    <View>
                      <Text style={styles.passTitle}>
                        {subscription.plan.name}
                      </Text>
                      <Text style={styles.passDescription}>
                        {subscription.pointsRemaining.toLocaleString()} pass
                        points remaining · expires{' '}
                        {new Date(subscription.expiresAt).toLocaleDateString()}
                      </Text>
                    </View>
                    <Pressable
                      style={styles.passButton}
                      onPress={() =>
                        navigation.navigate('Wallet', {
                          screen: 'ActivePass',
                          initial: false,
                        })
                      }
                      accessibilityRole="button"
                    >
                      <MaterialCommunityIcons
                        name="ticket-confirmation-outline"
                        size={18}
                        color={c.onSuccessAction}
                      />
                      <Text style={styles.passButtonText}>View pass details</Text>
                    </Pressable>
                  </View>
                ))}
                {facilitySubscriptions.slice(0, 3).map((subscription) => (
                  <View
                    key={subscription._id}
                    style={styles.activePackageCard}
                  >
                    <View style={styles.activePackageHeader}>
                      <Text style={styles.activePackageLabel}>
                        Active facility package
                      </Text>
                      <Text style={styles.passTag}>
                        {subscription.packageType}
                      </Text>
                    </View>
                    <Text style={styles.activePackageName}>
                      {subscription.facility?.name ?? 'Facility unavailable'}
                    </Text>
                    <Text style={styles.activePackageMeta}>
                      {subscription.hoursRemaining} of{' '}
                      {subscription.hoursIncluded} hours remaining · expires{' '}
                      {new Date(subscription.expiresAt).toLocaleDateString()}
                    </Text>
                    <Pressable
                      onPress={() =>
                        navigation.navigate('Wallet', {
                          screen: 'MyPackages',
                          initial: false,
                        })
                      }
                      accessibilityRole="button"
                    >
                      <Text style={styles.sectionLink}>Manage package</Text>
                    </Pressable>
                  </View>
                ))}
                {(passStatus?.subscriptions.length ?? 0) > 2 ||
                facilitySubscriptions.length > 3 ? (
                  <Pressable
                    onPress={() =>
                      navigation.navigate('Wallet', {
                        screen: 'MyPackages',
                        initial: false,
                      })
                    }
                    accessibilityRole="button"
                  >
                    <Text style={styles.sectionLink}>
                      See all active passes and packages
                    </Text>
                  </Pressable>
                ) : null}
              </>
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Pressable
                style={styles.facilitySectionToggle}
                onPress={() => setFacilitiesExpanded((expanded) => !expanded)}
                accessibilityRole="button"
                accessibilityState={{ expanded: facilitiesExpanded }}
              >
                <Text style={styles.sectionTitle}>Available Facilities</Text>
                <MaterialCommunityIcons
                  name={facilitiesExpanded ? 'chevron-up' : 'chevron-down'}
                  size={21}
                  color={c.textSecondary}
                />
              </Pressable>
              <Pressable
                onPress={() => navigation.navigate('Explore')}
                accessibilityRole="button"
              >
                <Text style={styles.sectionLink}>View All</Text>
              </Pressable>
            </View>
            {facilitiesExpanded ? (
              loading && facilities.length === 0 ? (
                <View style={styles.loading}>
                  <ActivityIndicator color={c.primaryDark} />
                </View>
              ) : facilities.length === 0 ? (
                <Text style={styles.empty}>
                  No active facilities are available right now.
                </Text>
              ) : (
                <View style={styles.facilityTickerViewport}>
                  <Animated.View
                    style={[
                      styles.facilityTickerTrack,
                      { transform: [{ translateX: facilityTickerX }] },
                    ]}
                  >
                    <View
                      style={styles.facilityTickerGroup}
                      onLayout={({ nativeEvent }) =>
                        setFacilityTickerWidth(nativeEvent.layout.width)
                      }
                    >
                      {renderFacilityTickerCards()}
                    </View>
                    <View
                      style={styles.facilityTickerGroup}
                      accessibilityElementsHidden
                      importantForAccessibility="no-hide-descendants"
                    >
                      {renderFacilityTickerCards()}
                    </View>
                  </Animated.View>
                </View>
              )
            ) : null}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Packages</Text>
            <View style={styles.packageAccordionRow}>
              {(
                [
                  {
                    packageType: 'weekly',
                    label: 'Weekly',
                    icon: 'calendar-week',
                  },
                  {
                    packageType: 'monthly',
                    label: 'Monthly',
                    icon: 'calendar-month',
                  },
                ] as const
              ).map(({ packageType, label, icon }) => {
                const packagesForType = facilityPackages.filter(
                  (item) => item.packageType === packageType
                );
                const expanded = expandedPackageType === packageType;
                const accent = packageAccents[packageType];
                return (
                  <Pressable
                    key={packageType}
                    style={[
                      styles.packageAccordion,
                      expanded && {
                        borderColor: accent,
                        borderWidth: 2,
                      },
                    ]}
                    onPress={() =>
                      setExpandedPackageType((current) =>
                        current === packageType ? null : packageType
                      )
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`${label} packages`}
                    accessibilityState={{ expanded }}
                  >
                    <View style={styles.packageAccordionTop}>
                      <View
                        style={[
                          styles.packageAccordionIcon,
                          { backgroundColor: `${accent}20` },
                        ]}
                      >
                        <MaterialCommunityIcons
                          name={icon}
                          size={19}
                          color={accent}
                        />
                      </View>
                      <MaterialCommunityIcons
                        name={expanded ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color={expanded ? accent : c.textSecondary}
                      />
                    </View>
                    <Text style={styles.packageAccordionTitle}>{label}</Text>
                    <Text style={styles.packageAccordionCount}>
                      {packagesForType.length} available
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            {expandedPackageType ? (
              <View style={styles.packageCards}>
                {loading && facilities.length === 0 ? (
                  <View style={styles.loading}>
                    <ActivityIndicator color={c.primaryDark} />
                  </View>
                ) : visibleFacilityPackages.length === 0 ? (
                  <Text style={styles.empty}>
                    No {expandedPackageType} facility packages are available
                    right now.
                  </Text>
                ) : (
                  visibleFacilityPackages.map(
                    ({
                      facility,
                      packageType,
                      pointsCost,
                      hoursIncluded,
                      durationDays,
                    }) => {
                      const accent = packageAccents[packageType];
                      return (
                        <Pressable
                          key={`${facility._id}-${packageType}`}
                          style={[
                            styles.packageCard,
                            {
                              backgroundColor: packageCardColors[packageType],
                              borderColor: `${accent}55`,
                            },
                          ]}
                          onPress={() =>
                            navigation.navigate('FacilityDetails', {
                              facilityId: facility._id,
                            })
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`${packageType} package at ${facility.name}`}
                        >
                          <View style={styles.packageBrandRow}>
                            <View
                              style={[
                                styles.packageBrandIcon,
                                { backgroundColor: c.brandMarkBackground },
                              ]}
                            >
                              <OnePassMark size={24} />
                            </View>
                            <Text style={styles.packageBrand}>OnePass</Text>
                            <Text
                              style={[styles.packageType, { color: accent }]}
                            >
                              Facility package
                            </Text>
                          </View>
                          <Text
                            style={[styles.packageTitle, { color: accent }]}
                          >
                            {packageType === 'weekly' ? 'Weekly' : 'Monthly'}
                          </Text>
                          <Text style={styles.packageSubtitle}>
                            {facility.name}
                          </Text>
                          <Text style={styles.packagePrice}>
                            {pointsCost.toLocaleString()} points
                            <Text style={styles.packagePriceUnit}>
                              {' '}
                              / {durationDays} days
                            </Text>
                          </Text>
                          <View style={styles.packageDivider} />
                          <View style={styles.packageBenefits}>
                            <View style={styles.packageBenefit}>
                              <Text style={styles.packageBenefitBullet}>
                                •
                              </Text>
                              <Text style={styles.packageBenefitText}>
                                {hoursIncluded} hours of facility access
                              </Text>
                            </View>
                            <View style={styles.packageBenefit}>
                              <Text style={styles.packageBenefitBullet}>
                                •
                              </Text>
                              <Text style={styles.packageBenefitText}>
                                {facility.category} · {facility.city}
                              </Text>
                            </View>
                          </View>
                          <View
                            style={[
                              styles.packageAction,
                              { backgroundColor: accent },
                            ]}
                          >
                            <Text style={styles.packageActionText}>
                              View facility details
                            </Text>
                          </View>
                        </Pressable>
                      );
                    }
                  )
                )}
              </View>
            ) : null}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Activity</Text>
              <Pressable
                onPress={() => navigation.navigate('MonthlyHistory')}
              >
                <Text style={styles.sectionLink}>See All</Text>
              </Pressable>
            </View>
            {loading && activity.length === 0 ? (
              <View style={styles.loading}>
                <ActivityIndicator color={c.primaryDark} />
              </View>
            ) : activity.length === 0 ? (
              <Text style={styles.empty}>No recent activity yet.</Text>
            ) : (
              <View style={styles.activityCard}>
                {activity.map((item, index) => (
                  <View
                    key={item.id}
                    style={[
                      styles.activityRow,
                      index === activity.length - 1 && {
                        borderBottomWidth: 0,
                      },
                    ]}
                  >
                    <View style={styles.activityInfo}>
                      <View style={styles.activityIcon}>
                        <MaterialCommunityIcons
                          name={
                            item.isCredit
                              ? 'wallet-plus-outline'
                              : 'map-marker-outline'
                          }
                          size={18}
                          color={c.textSecondary}
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.activityTitle} numberOfLines={1}>
                          {item.title}
                        </Text>
                        <Text style={styles.activitySubtitle}>
                          {item.subtitle} · {formatActivityTime(item.createdAt)}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[
                        styles.activityPoints,
                        item.isCredit ? styles.positive : styles.negative,
                      ]}
                    >
                      {item.amountLabel}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
