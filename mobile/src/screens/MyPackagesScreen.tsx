import React, { useCallback, useState } from 'react';
import {
  Alert,
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '../components/ModernIcon';
import {
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

import ScreenTexture from '../components/ScreenTexture';
import { useTheme } from '../context/ThemeContext';
import type { WalletStackParamList } from '../navigation/WalletStackParamList';
import { goBackOr } from '../navigation/backNavigation';
import {
  cancelFacilityPackage,
  getMyFacilityPackages,
  getMyPassStatus,
  type FacilityPackageSubscription,
  type PassStatus,
} from '../services/onepass';
import tileDepth from '../theme/tileDepth';

type MyPackagesNavigation = NativeStackNavigationProp<
  WalletStackParamList,
  'MyPackages'
>;

const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

const packageStatus = (subscription: FacilityPackageSubscription) =>
  subscription.status === 'active' &&
  new Date(subscription.expiresAt).getTime() <= Date.now()
    ? 'expired'
    : subscription.status;

export default function MyPackagesScreen() {
  const navigation = useNavigation<MyPackagesNavigation>();
  const handleBack = () =>
    goBackOr(navigation, () => navigation.navigate('WalletHome'));
  const { theme } = useTheme();
  const c = theme.colors;
  const [facilityPackages, setFacilityPackages] = useState<
    FacilityPackageSubscription[]
  >([]);
  const [passStatus, setPassStatus] = useState<PassStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancellingPackageId, setCancellingPackageId] = useState<string | null>(
    null
  );
  const [facilityError, setFacilityError] = useState<string | null>(null);
  const [passError, setPassError] = useState<string | null>(null);

  const loadPurchases = useCallback(async () => {
    setLoading(true);
    const [packagesResult, passResult] = await Promise.allSettled([
      getMyFacilityPackages(),
      getMyPassStatus(),
    ]);

    if (packagesResult.status === 'fulfilled') {
      setFacilityPackages(packagesResult.value);
      setFacilityError(null);
    } else {
      setFacilityError(
        packagesResult.reason instanceof Error
          ? packagesResult.reason.message
          : 'Unable to load facility package history.'
      );
    }

    if (passResult.status === 'fulfilled') {
      setPassStatus(passResult.value);
      setPassError(null);
    } else {
      setPassError(
        passResult.reason instanceof Error
          ? passResult.reason.message
          : 'Unable to load active passes.'
      );
    }

    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadPurchases();
    }, [loadPurchases])
  );

  const requestPackageCancellation = (
    subscription: FacilityPackageSubscription
  ) => {
    if (!__DEV__) return;

    Alert.alert(
      'Unsubscribe from package?',
      `${subscription.facility?.name ?? 'This facility package'} will be revoked immediately. Remaining hours are forfeited and no wallet points are refunded.`,
      [
        { text: 'Keep package', style: 'cancel' },
        {
          text: 'Unsubscribe',
          style: 'destructive',
          onPress: () => {
            void (async () => {
              setCancellingPackageId(subscription._id);
              try {
                await cancelFacilityPackage(subscription._id);
                await loadPurchases();
                Alert.alert(
                  'Package cancelled',
                  'Facility access has been revoked.'
                );
              } catch (requestError) {
                setFacilityError(
                  requestError instanceof Error
                    ? requestError.message
                    : 'Unable to cancel this facility package.'
                );
              } finally {
                setCancellingPackageId(null);
              }
            })();
          },
        },
      ]
    );
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    header: {
      minHeight: 62,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 18,
      backgroundColor: c.surface,
      borderBottomWidth: 1,
      borderBottomColor: c.border,
    },
    backButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceSecondary,
    },
    title: { color: c.text, fontSize: 20, fontWeight: '800' },
    content: { padding: 20, paddingBottom: 36, gap: 14 },
    subtitle: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 21,
      marginBottom: 5,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 6,
    },
    sectionTitle: { color: c.text, fontSize: 18, fontWeight: '800' },
    manageButton: {
      minHeight: 38,
      paddingHorizontal: 12,
      borderRadius: 12,
      backgroundColor: c.primarySoft,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    manageText: { color: c.primaryDark, fontSize: 12, fontWeight: '800' },
    card: {
      padding: 16,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...tileDepth,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 12,
    },
    cardTitle: { flex: 1, color: c.text, fontSize: 16, fontWeight: '800' },
    badge: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 10,
      backgroundColor: c.successSoft,
    },
    badgeText: {
      color: c.success,
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
    },
    cardMeta: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      marginTop: 7,
    },
    empty: {
      padding: 17,
      borderRadius: 15,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      color: c.textSecondary,
      lineHeight: 20,
    },
    error: {
      padding: 14,
      borderRadius: 13,
      backgroundColor: `${c.danger}18`,
      color: c.danger,
      lineHeight: 20,
    },
    retryButton: {
      minHeight: 42,
      borderRadius: 13,
      backgroundColor: c.primaryAction,
      alignItems: 'center',
      justifyContent: 'center',
    },
    retryText: { color: c.onPrimaryAction, fontWeight: '800' },
    cancelButton: {
      minHeight: 42,
      marginTop: 13,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: c.danger,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 7,
    },
    cancelButtonText: { color: c.danger, fontSize: 13, fontWeight: '800' },
    center: { padding: 45, alignItems: 'center' },
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenTexture color={c.primary} />
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={handleBack}
          accessibilityRole="button"
          accessibilityLabel="Back to wallet"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={22}
            color={c.primaryDark}
          />
        </Pressable>
        <Text style={styles.title}>My purchases</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={c.primaryDark} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Text style={styles.subtitle}>
            Review your active OnePass passes and facility packages bought with
            wallet points.
          </Text>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>OnePass passes</Text>
            <Pressable
              style={styles.manageButton}
              onPress={() => navigation.navigate('ActivePass')}
              accessibilityRole="button"
            >
              <Text style={styles.manageText}>Pass page</Text>
              <MaterialCommunityIcons
                name="chevron-right"
                size={17}
                color={c.primaryDark}
              />
            </Pressable>
          </View>
          {passError ? (
            <Text style={styles.error}>{passError}</Text>
          ) : passStatus?.hasActivePass ? (
            passStatus.subscriptions.map((subscription) => (
              <View key={subscription._id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>{subscription.plan.name}</Text>
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>Active</Text>
                  </View>
                </View>
                <Text style={styles.cardMeta}>
                  {subscription.pointsRemaining.toLocaleString()} pass points
                  remaining
                </Text>
                <Text style={styles.cardMeta}>
                  Expires {dateLabel(subscription.expiresAt)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>You have no active OnePass passes.</Text>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Facility packages</Text>
          </View>
          {facilityError ? (
            <Text style={styles.error}>{facilityError}</Text>
          ) : facilityPackages.length === 0 ? (
            <Text style={styles.empty}>
              You have not purchased any facility packages yet.
            </Text>
          ) : (
            facilityPackages.map((subscription) => (
              <View key={subscription._id} style={styles.card}>
                <View style={styles.cardTop}>
                  <Text style={styles.cardTitle}>
                    {subscription.facility?.name ?? 'Facility unavailable'}
                  </Text>
                  <View
                    style={[
                      styles.badge,
                      packageStatus(subscription) !== 'active' && {
                        backgroundColor: c.surfaceSecondary,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.badgeText,
                        packageStatus(subscription) !== 'active' && {
                          color: c.textSecondary,
                        },
                      ]}
                    >
                      {packageStatus(subscription)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.cardMeta}>
                  {subscription.packageType} package ·{' '}
                  {subscription.facility?.city ?? 'City unavailable'}
                </Text>
                <Text style={styles.cardMeta}>
                  {subscription.hoursRemaining} of {subscription.hoursIncluded}{' '}
                  hours remaining · {subscription.pointsCost.toLocaleString()}{' '}
                  points spent
                </Text>
                <Text style={styles.cardMeta}>
                  Purchased {dateLabel(subscription.startsAt)} · expires{' '}
                  {dateLabel(subscription.expiresAt)}
                </Text>
                {__DEV__ &&
                  packageStatus(subscription) === 'active' &&
                  subscription.hoursRemaining > 0 && (
                    <Pressable
                      style={styles.cancelButton}
                      onPress={() =>
                        requestPackageCancellation(subscription)
                      }
                      disabled={cancellingPackageId !== null}
                      accessibilityRole="button"
                      accessibilityLabel={`Unsubscribe from ${subscription.facility?.name ?? 'facility'} package`}
                    >
                      {cancellingPackageId === subscription._id ? (
                        <ActivityIndicator color={c.danger} />
                      ) : (
                        <>
                          <MaterialCommunityIcons
                            name="close-circle-outline"
                            size={18}
                            color={c.danger}
                          />
                          <Text style={styles.cancelButtonText}>
                            Unsubscribe
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}
              </View>
            ))
          )}

          {(passError || facilityError) && (
            <Pressable
              style={styles.retryButton}
              onPress={() => void loadPurchases()}
              accessibilityRole="button"
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
