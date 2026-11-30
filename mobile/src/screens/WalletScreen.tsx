import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import type { CompositeNavigationProp } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '../components/ModernIcon';

import { useTheme } from '../context/ThemeContext';
import ScreenTexture from '../components/ScreenTexture';
import tileDepth from '../theme/tileDepth';
import type { MainTabParamList } from '../navigation/MainTabParamList';
import type { RootStackParamList } from '../navigation/RootStackParamList';
import type { WalletStackParamList } from '../navigation/WalletStackParamList';
import {
  getTransactions,
  getWallet,
  type WalletBalance,
  type WalletTransaction,
} from '../services/onepass';

type WalletNavigation = CompositeNavigationProp<
  NativeStackNavigationProp<WalletStackParamList, 'WalletHome'>,
  CompositeNavigationProp<
    BottomTabNavigationProp<MainTabParamList, 'Wallet'>,
    NativeStackNavigationProp<RootStackParamList>
  >
>;

const transactionFilters = ['All', 'Access', 'Packages', 'Wallet'] as const;
type TransactionFilter = (typeof transactionFilters)[number];

const matchesFilter = (
  item: WalletTransaction,
  filter: TransactionFilter
) => {
  if (filter === 'All') return true;
  if (filter === 'Access') {
    return (
      item.source === 'facility_access' ||
      item.source === 'onepass_pass' ||
      item.type === 'debit' ||
      item.type === 'pass_debit' ||
      item.type === 'package_access'
    );
  }
  if (filter === 'Packages') {
    return (
      item.source === 'package_purchase' ||
      item.source === 'facility_package' ||
      item.balanceScope === 'facility_package'
    );
  }
  return (
    item.balanceScope !== 'facility_package' &&
    item.balanceScope !== 'onepass_pass' &&
    item.source !== 'facility_access' &&
    item.source !== 'onepass_pass' &&
    item.source !== 'facility_package' &&
    item.source !== 'package_purchase'
  );
};

export default function WalletScreen() {
  const navigation = useNavigation<WalletNavigation>();
  const { theme, isDark } = useTheme();
  const c = theme.colors;
  const [wallet, setWallet] = useState<WalletBalance | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [transactionFilter, setTransactionFilter] =
    useState<TransactionFilter>('All');

  const loadWallet = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [balanceResult, historyResult] = await Promise.allSettled([
        getWallet(),
        getTransactions(),
      ]);

      const requestErrors: string[] = [];
      if (balanceResult.status === 'fulfilled') {
        setWallet(balanceResult.value);
      } else {
        requestErrors.push(
          balanceResult.reason instanceof Error
            ? balanceResult.reason.message
            : 'Unable to load wallet balance.'
        );
      }
      if (historyResult.status === 'fulfilled') {
        setTransactions(historyResult.value.transactions);
      } else {
        requestErrors.push(
          historyResult.reason instanceof Error
            ? historyResult.reason.message
            : 'Unable to load wallet transactions.'
        );
      }
      setError(requestErrors.length > 0 ? requestErrors.join('\n') : null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadWallet();
    }, [loadWallet])
  );

  const filteredTransactions = useMemo(
    () => transactions.filter((item) => matchesFilter(item, transactionFilter)),
    [transactions, transactionFilter]
  );
  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 14, paddingTop: 12, paddingBottom: 120 },
    walletEyebrow: {
      color: c.primaryDark,
      fontSize: 10,
      fontWeight: '900',
      letterSpacing: 1.6,
      marginBottom: 4,
    },
    title: { color: c.text, fontSize: 30, fontWeight: '900' },
    subtitle: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 20,
      marginTop: 6,
      marginBottom: 20,
    },
    balanceShell: {
      marginBottom: 23,
      borderRadius: 30,
      ...tileDepth,
    },
    balanceCard: {
      overflow: 'hidden',
      backgroundColor: isDark ? '#101F3D' : '#112B57',
      borderRadius: 30,
      borderWidth: 1,
      borderColor: 'rgba(151,190,255,0.28)',
      padding: 24,
      minHeight: 272,
    },
    balanceGlow: {
      position: 'absolute',
      top: -105,
      right: -55,
      width: 240,
      height: 240,
      borderRadius: 120,
      backgroundColor: 'rgba(54,143,255,0.22)',
    },
    balanceGlowSmall: {
      position: 'absolute',
      bottom: -120,
      left: 100,
      width: 220,
      height: 220,
      borderRadius: 110,
      backgroundColor: 'rgba(98,87,255,0.14)',
    },
    balanceTop: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    balanceLabel: {
      color: 'rgba(255,255,255,0.82)',
      fontSize: 11,
      fontWeight: '800',
      letterSpacing: 1.1,
      textTransform: 'uppercase',
    },
    walletIcon: {
      width: 46,
      height: 46,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.12)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.16)',
    },
    balanceValue: {
      color: '#FFFFFF',
      fontSize: 46,
      lineHeight: 54,
      fontWeight: '900',
      marginTop: 16,
      letterSpacing: -1.2,
    },
    balanceUnit: {
      color: 'rgba(255,255,255,0.78)',
      fontSize: 10,
      fontWeight: '800',
      letterSpacing: 1,
      marginTop: 2,
    },
    balances: {
      flexDirection: 'row',
      gap: 11,
      marginTop: 24,
    },
    balanceDetail: {
      flex: 1,
      padding: 14,
      borderRadius: 18,
      backgroundColor: 'rgba(255,255,255,0.10)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.16)',
    },
    detailLabel: {
      color: 'rgba(255,255,255,0.74)',
      fontSize: 10,
      fontWeight: '700',
    },
    detailValue: {
      color: '#FFFFFF',
      fontWeight: '800',
      fontSize: 15,
      marginTop: 5,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 13,
    },
    sectionTitle: { color: c.text, fontSize: 19, fontWeight: '900' },
    actionGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 10,
      marginBottom: 22,
    },
    actionTile: {
      flexBasis: '46%',
      flexGrow: 1,
      minHeight: 82,
      paddingHorizontal: 12,
      paddingVertical: 11,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      ...tileDepth,
    },
    actionTileDisabled: { opacity: 0.5 },
    actionIcon: {
      width: 38,
      height: 38,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    actionTitle: { color: c.text, fontSize: 12, fontWeight: '800' },
    actionSubtitle: {
      color: c.textSecondary,
      fontSize: 10,
      lineHeight: 14,
      marginTop: 2,
    },
    refreshButton: {
      paddingHorizontal: 12,
      paddingVertical: 8,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 18,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      ...tileDepth,
    },
    refreshText: { color: c.primaryDark, fontWeight: '700', fontSize: 12 },
    filterRow: { gap: 8, paddingBottom: 12 },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    filterChipActive: {
      borderColor: c.primaryAction,
      backgroundColor: c.primaryAction,
    },
    filterText: { color: c.textSecondary, fontSize: 12, fontWeight: '700' },
    filterTextActive: { color: c.onPrimaryAction },
    transaction: {
      backgroundColor: c.surface,
      borderRadius: 17,
      borderWidth: 1,
      borderColor: c.border,
      padding: 13,
      marginBottom: 9,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 11,
      ...tileDepth,
    },
    transactionIcon: {
      width: 42,
      height: 42,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surfaceSecondary,
    },
    transactionCopy: { flex: 1 },
    transactionDescription: {
      color: c.text,
      fontSize: 13,
      fontWeight: '800',
    },
    transactionMeta: {
      color: c.textSecondary,
      fontSize: 11,
      marginTop: 4,
      textTransform: 'capitalize',
    },
    transactionPoints: { color: c.text, fontSize: 14, fontWeight: '800' },
    empty: {
      color: c.textSecondary,
      textAlign: 'center',
      backgroundColor: c.surface,
      padding: 24,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
    },
    error: {
      color: c.danger,
      backgroundColor: c.danger + '18',
      borderRadius: 12,
      padding: 13,
      marginBottom: 15,
      lineHeight: 20,
    },
    center: { padding: 30, alignItems: 'center' },
  });

  const dateLabel = (value: string) =>
    new Date(value).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenTexture color={c.primary} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.walletEyebrow}>ONEPASS · YOUR BALANCE</Text>
        <Text style={styles.title}>My Wallet</Text>
        <Text style={styles.subtitle}>
          Your OnePass points, passes, and recent activity.
        </Text>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={c.primaryDark} />
          </View>
        ) : (
          <>
            {error && <Text style={styles.error}>{error}</Text>}

            <View style={styles.balanceShell}>
              <View style={styles.balanceCard}>
                <View pointerEvents="none" style={styles.balanceGlow} />
                <View pointerEvents="none" style={styles.balanceGlowSmall} />
                <View style={styles.balanceTop}>
                  <Text style={styles.balanceLabel}>Available balance</Text>
                  <View style={styles.walletIcon}>
                    <MaterialCommunityIcons
                      name="wallet-outline"
                      size={22}
                      color="#FFFFFF"
                    />
                  </View>
                </View>
                <Text style={styles.balanceValue}>
                  {wallet?.totalAvailablePoints.toLocaleString() ?? '--'}
                </Text>
                <Text style={styles.balanceUnit}>POINTS BALANCE</Text>
                <View style={styles.balances}>
                  <View style={styles.balanceDetail}>
                    <Text style={styles.detailLabel}>Purchased points</Text>
                    <Text style={styles.detailValue}>
                      {wallet?.purchasedPoints.toLocaleString() ?? '--'}
                    </Text>
                  </View>
                  <View style={styles.balanceDetail}>
                    <Text style={styles.detailLabel}>Bonus points</Text>
                    <Text style={styles.detailValue}>
                      {wallet?.bonusPoints.toLocaleString() ?? '--'}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Quick actions</Text>
            </View>
            <View style={styles.actionGrid}>
              <Pressable
                style={[
                  styles.actionTile,
                  !__DEV__ && styles.actionTileDisabled,
                ]}
                onPress={() => navigation.navigate('AddPoints')}
                disabled={!__DEV__}
                accessibilityRole="button"
                accessibilityState={{ disabled: !__DEV__ }}
              >
                <View style={styles.actionIcon}>
                  <MaterialCommunityIcons
                    name="cash-plus"
                    size={21}
                    color={c.primaryDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Top up points</Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.actionTile}
                onPress={() => navigation.navigate('ActivePass')}
                accessibilityRole="button"
              >
                <View style={styles.actionIcon}>
                  <MaterialCommunityIcons
                    name="ticket-outline"
                    size={21}
                    color={c.primaryDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Active pass</Text>
                  <Text style={styles.actionSubtitle}>View status</Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.actionTile}
                onPress={() => navigation.navigate('MyPackages')}
                accessibilityRole="button"
              >
                <View style={styles.actionIcon}>
                  <MaterialCommunityIcons
                    name="package-variant-closed"
                    size={21}
                    color={c.primaryDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>My purchases</Text>
                  <Text style={styles.actionSubtitle}>
                    Passes and facility packages
                  </Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.actionTile}
                onPress={() => navigation.navigate('OnePassPasses')}
                accessibilityRole="button"
              >
                <View style={styles.actionIcon}>
                  <MaterialCommunityIcons
                    name="ticket-confirmation"
                    size={21}
                    color={c.primaryDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>VIP Passes</Text>
                  <Text style={styles.actionSubtitle}>
                    View all OnePass plans
                  </Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.actionTile}
                onPress={() => navigation.navigate('CardDesign')}
                accessibilityRole="button"
              >
                <View style={styles.actionIcon}>
                  <MaterialCommunityIcons
                    name="card-account-details-star-outline"
                    size={21}
                    color={c.primaryDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Card Design</Text>
                  <Text style={styles.actionSubtitle}>Customize your card</Text>
                </View>
              </Pressable>
              <Pressable
                style={styles.actionTile}
                onPress={() => navigation.navigate('MonthlyHistory')}
                accessibilityRole="button"
              >
                <View style={styles.actionIcon}>
                  <MaterialCommunityIcons
                    name="chart-timeline-variant"
                    size={21}
                    color={c.primaryDark}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.actionTitle}>Monthly history</Text>
                  <Text style={styles.actionSubtitle}>Access and points</Text>
                </View>
              </Pressable>
            </View>

            <View style={[styles.sectionHeader, { marginTop: 8 }]}>
              <Text style={styles.sectionTitle}>Transactions</Text>
              <Pressable
                style={styles.refreshButton}
                onPress={() => void loadWallet(true)}
                disabled={refreshing}
                accessibilityRole="button"
              >
                <MaterialCommunityIcons
                  name="refresh"
                  size={15}
                  color={c.primaryDark}
                />
                <Text style={styles.refreshText}>
                  {refreshing ? 'Loading…' : 'Refresh'}
                </Text>
              </Pressable>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {transactionFilters.map((filter) => {
                const active = transactionFilter === filter;
                return (
                  <Pressable
                    key={filter}
                    style={[
                      styles.filterChip,
                      active && styles.filterChipActive,
                    ]}
                    onPress={() => setTransactionFilter(filter)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        active && styles.filterTextActive,
                      ]}
                    >
                      {filter}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {filteredTransactions.length === 0 ? (
              <Text style={styles.empty}>
                {transactions.length === 0
                  ? 'No wallet transactions yet.'
                  : `No ${transactionFilter.toLowerCase()} transactions yet.`}
              </Text>
            ) : (
              filteredTransactions.map((item) => {
                const isDebit = item.balanceAfter < item.balanceBefore;
                return (
                  <View key={item._id} style={styles.transaction}>
                    <View style={styles.transactionIcon}>
                      <MaterialCommunityIcons
                        name={
                          item.source === 'facility_access'
                            ? 'map-marker-check-outline'
                            : item.source === 'onepass_pass'
                              ? 'ticket-outline'
                              : item.source === 'package_purchase' ||
                                  item.source === 'facility_package'
                                ? 'package-variant-closed'
                                : isDebit
                                  ? 'arrow-top-right'
                                  : 'wallet-plus-outline'
                        }
                        size={18}
                        color={isDebit ? c.warning : c.success}
                      />
                    </View>
                    <View style={styles.transactionCopy}>
                      <Text style={styles.transactionDescription}>
                        {item.description || item.type}
                      </Text>
                      <Text style={styles.transactionMeta}>
                        {dateLabel(item.createdAt)} · {item.status}
                      </Text>
                    </View>
                    <Text style={styles.transactionPoints}>
                      {item.balanceScope === 'facility_package'
                        ? 'Package'
                        : `${isDebit ? '−' : '+'}${item.points.toLocaleString()}`}
                    </Text>
                  </View>
                );
              })
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
