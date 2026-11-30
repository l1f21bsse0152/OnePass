import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

import { MaterialCommunityIcons } from '../components/ModernIcon';
import ScreenTexture from '../components/ScreenTexture';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList } from '../navigation/MainTabParamList';
import { goBackOr } from '../navigation/backNavigation';
import tileDepth from '../theme/tileDepth';
import {
  cancelActiveFacilityHours,
  getAccessHistory,
  type AccessVisit,
} from '../services/onepass';
import {
  findActiveFacilityAccess,
  formatFacilityTimeRemaining,
  getFacilityAccessEndTime,
  getFacilityAccessStartTime,
} from '../utils/activeFacilityAccess';

type ActiveFacilityHoursNavigation = BottomTabNavigationProp<
  MainTabParamList,
  'ActiveFacilityHours'
>;

const formatDateTime = (timestamp: number) =>
  new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const accessMethodLabel = (method: AccessVisit['accessMethod']) => {
  switch (method) {
    case 'wallet_points':
      return 'Wallet points';
    case 'onepass_pass':
      return 'OnePass pass';
    case 'facility_package':
      return 'Facility package';
  }
};

export default function ActiveFacilityHoursScreen() {
  const navigation = useNavigation<ActiveFacilityHoursNavigation>();
  const { theme } = useTheme();
  const c = theme.colors;
  const [visits, setVisits] = useState<AccessVisit[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);

  const loadVisits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getAccessHistory();
      setVisits(result.visits);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load your active facility access.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const clock = setInterval(() => setNow(Date.now()), 30_000);
      void loadVisits();
      return () => clearInterval(clock);
    }, [loadVisits])
  );

  const activeVisit = findActiveFacilityAccess(visits, now);
  const endsAt = activeVisit ? getFacilityAccessEndTime(activeVisit) : 0;
  const startsAt = activeVisit ? getFacilityAccessStartTime(activeVisit) : 0;
  const progress = activeVisit
    ? Math.min(
        1,
        Math.max(
          0,
          (now - startsAt) / (endsAt - startsAt)
        )
      )
    : 0;
  const accessMethodsLabel = activeVisit
    ? activeVisit.activeWindow.accessMethods.map(accessMethodLabel).join(' + ')
    : '';

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 18,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
      backgroundColor: c.surface,
    },
    backButton: {
      width: 42,
      height: 42,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceSecondary,
    },
    headerCopy: { flex: 1 },
    eyebrow: {
      color: c.primaryDark,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1.1,
    },
    title: { color: c.text, fontSize: 19, fontWeight: '800', marginTop: 2 },
    content: { padding: 18, paddingBottom: 36, gap: 14 },
    hero: {
      overflow: 'hidden',
      borderRadius: 24,
      borderWidth: 1,
      borderColor: c.success + '55',
      backgroundColor: c.successSoft,
      padding: 18,
      ...tileDepth,
    },
    heroTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
    },
    facilityIcon: {
      width: 46,
      height: 46,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
    },
    activeBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      borderRadius: 20,
      paddingHorizontal: 11,
      paddingVertical: 7,
      backgroundColor: c.surface,
    },
    activeDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: c.success,
    },
    activeBadgeText: {
      color: c.success,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 0.6,
    },
    facilityName: {
      color: c.text,
      fontSize: 22,
      fontWeight: '900',
      marginTop: 17,
    },
    facilityMeta: {
      color: c.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 5,
    },
    timeRemainingLabel: {
      color: c.textSecondary,
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 0.7,
      textTransform: 'uppercase',
      marginTop: 23,
    },
    timeRemaining: {
      color: c.success,
      fontSize: 31,
      fontWeight: '900',
      marginTop: 3,
    },
    progressTrack: {
      height: 7,
      borderRadius: 4,
      overflow: 'hidden',
      backgroundColor: c.surface,
      marginTop: 14,
    },
    progressFill: {
      height: '100%',
      borderRadius: 4,
      backgroundColor: c.success,
    },
    detailsCard: {
      borderRadius: 20,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 17,
      gap: 15,
      ...tileDepth,
    },
    detailsTitle: { color: c.text, fontSize: 15, fontWeight: '800' },
    detailRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
    },
    detailIcon: {
      width: 36,
      height: 36,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    detailCopy: { flex: 1 },
    detailLabel: {
      color: c.textSecondary,
      fontSize: 10,
      fontWeight: '700',
    },
    detailValue: {
      color: c.text,
      fontSize: 12,
      fontWeight: '800',
      marginTop: 3,
    },
    emptyCard: {
      alignItems: 'center',
      borderRadius: 23,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
      padding: 25,
      ...tileDepth,
    },
    emptyIcon: {
      width: 62,
      height: 62,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
      marginBottom: 16,
    },
    emptyTitle: {
      color: c.text,
      fontSize: 18,
      fontWeight: '800',
      textAlign: 'center',
    },
    emptyMessage: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      textAlign: 'center',
      marginTop: 7,
      marginBottom: 18,
    },
    error: {
      color: c.danger,
      backgroundColor: c.danger + '18',
      borderRadius: 13,
      padding: 13,
      fontSize: 12,
      lineHeight: 18,
    },
    primaryButton: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 15,
      backgroundColor: c.primaryAction,
      paddingHorizontal: 18,
    },
    primaryButtonText: {
      color: c.onPrimaryAction,
      fontSize: 13,
      fontWeight: '800',
    },
    cancelButton: {
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      borderRadius: 15,
      backgroundColor: c.danger + '18',
      borderWidth: 1,
      borderColor: c.danger + '55',
      paddingHorizontal: 18,
    },
    cancelButtonText: {
      color: c.danger,
      fontSize: 13,
      fontWeight: '800',
    },
    loading: { padding: 28, alignItems: 'center' },
  });

  const handleBack = () =>
    goBackOr(navigation, () => navigation.navigate('Home'));

  const cancelAccess = async () => {
    if (!activeVisit || cancelling) return;

    setCancelling(true);
    setError(null);
    try {
      const result = await cancelActiveFacilityHours(activeVisit._id);
      setNow(Date.now());
      setVisits([]);
      await loadVisits();
      const refundDetails = [
        `${result.refundedHours} unused hour${result.refundedHours === 1 ? '' : 's'}`,
        ...(result.refundedPoints > 0
          ? [`${result.refundedPoints.toLocaleString()} points`]
          : []),
      ].join(' and ');
      Alert.alert(
        'Access cancelled',
        result.refundedHours > 0 || result.refundedPoints > 0
          ? `${refundDetails} returned to the original payment source.`
          : 'Your access has ended. No complete unused hours remained to refund.'
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to cancel active facility hours.'
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenTexture color={c.primary} />
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Back to home"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={20}
            color={c.primaryDark}
          />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.eyebrow}>ONEPASS ACCESS</Text>
          <Text style={styles.title}>Active facility hours</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {error && <Text style={styles.error}>{error}</Text>}
        {loading && visits.length === 0 ? (
          <View style={styles.loading}>
            <ActivityIndicator color={c.primaryDark} />
          </View>
        ) : activeVisit ? (
          <>
            <View style={styles.hero}>
              <View style={styles.heroTop}>
                <View style={styles.facilityIcon}>
                  <MaterialCommunityIcons
                    name="map-marker-outline"
                    size={23}
                    color={c.success}
                  />
                </View>
                <View style={styles.activeBadge}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activeBadgeText}>ACTIVE NOW</Text>
                </View>
              </View>
              <Text style={styles.facilityName}>{activeVisit.facility.name}</Text>
              <Text style={styles.facilityMeta}>
                {activeVisit.facility.category} · {activeVisit.facility.city}
              </Text>
              <Text style={styles.timeRemainingLabel}>Time remaining</Text>
              <Text style={styles.timeRemaining}>
                {formatFacilityTimeRemaining(endsAt, now)}
              </Text>
              <View style={styles.progressTrack}>
                <View
                  style={[styles.progressFill, { width: `${progress * 100}%` }]}
                />
              </View>
            </View>

            <View style={styles.detailsCard}>
              <Text style={styles.detailsTitle}>Visit details</Text>
              <View style={styles.detailRow}>
                <View style={styles.detailIcon}>
                  <MaterialCommunityIcons
                    name="calendar-month-outline"
                    size={18}
                    color={c.primaryDark}
                  />
                </View>
                <View style={styles.detailCopy}>
                  <Text style={styles.detailLabel}>Entry time</Text>
                  <Text style={styles.detailValue}>
                    {formatDateTime(Date.parse(activeVisit.accessedAt))}
                  </Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.detailIcon}>
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={18}
                    color={c.primaryDark}
                  />
                </View>
                <View style={styles.detailCopy}>
                  <Text style={styles.detailLabel}>Scheduled end</Text>
                  <Text style={styles.detailValue}>{formatDateTime(endsAt)}</Text>
                </View>
              </View>
              <View style={styles.detailRow}>
                <View style={styles.detailIcon}>
                  <MaterialCommunityIcons
                    name="wallet-outline"
                    size={18}
                    color={c.primaryDark}
                  />
                </View>
                <View style={styles.detailCopy}>
                  <Text style={styles.detailLabel}>Access and points</Text>
                  <Text style={styles.detailValue}>
                    {activeVisit.activeWindow.hoursUsed} hour
                    {activeVisit.activeWindow.hoursUsed === 1 ? '' : 's'} ·{' '}
                    {accessMethodsLabel} ·{' '}
                    {activeVisit.activeWindow.pointsCharged.toLocaleString()} pts
                  </Text>
                </View>
              </View>
            </View>
            <Pressable
              style={styles.cancelButton}
              onPress={() =>
                Alert.alert(
                  'Cancel active hours?',
                  'Access will end immediately. Complete unused hours will be returned to the original payment source; the hour already started is consumed.',
                  [
                    { text: 'Keep access', style: 'cancel' },
                    {
                      text: 'Cancel access',
                      style: 'destructive',
                      onPress: () => void cancelAccess(),
                    },
                  ]
                )
              }
              disabled={cancelling}
              accessibilityRole="button"
              accessibilityLabel="Cancel active facility hours"
            >
              {cancelling ? (
                <ActivityIndicator color={c.danger} />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="close-circle-outline"
                    size={18}
                    color={c.danger}
                  />
                  <Text style={styles.cancelButtonText}>
                    Cancel active hours
                  </Text>
                </>
              )}
            </Pressable>
          </>
        ) : (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIcon}>
              <MaterialCommunityIcons
                name="clock-outline"
                size={29}
                color={c.primaryDark}
              />
            </View>
            <Text style={styles.emptyTitle}>No active facility hours</Text>
            <Text style={styles.emptyMessage}>
              Scan a facility QR and confirm your visit to see its current
              location and remaining access time here.
            </Text>
          </View>
        )}

        <Pressable
          style={styles.primaryButton}
          onPress={() => navigation.navigate('Scan')}
          accessibilityRole="button"
        >
          <MaterialCommunityIcons
            name="qrcode-scan"
            size={18}
            color={c.onPrimaryAction}
          />
          <Text style={styles.primaryButtonText}>Scan a facility QR</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
