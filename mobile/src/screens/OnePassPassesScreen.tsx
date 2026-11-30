import React, { useCallback, useRef, useState } from 'react';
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
import { getPassPlans, purchaseDemoPass, type PassPlan } from '../services/onepass';
import tileDepth from '../theme/tileDepth';

type OnePassPassesNavigation = NativeStackNavigationProp<
  WalletStackParamList,
  'OnePassPasses'
>;

const makeIdempotencyKey = () =>
  `mobile-demo-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export default function OnePassPassesScreen() {
  const navigation = useNavigation<OnePassPassesNavigation>();
  const { theme, isDark } = useTheme();
  const c = theme.colors;
  const accent = isDark ? '#B49AFF' : '#7656B2';
  const cardColor = isDark ? '#32264E' : '#F0E8FF';
  const [plans, setPlans] = useState<PassPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [purchasingPlanId, setPurchasingPlanId] = useState<string | null>(null);
  const purchaseKeys = useRef<Record<string, string>>({});

  const loadPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPlans(await getPassPlans());
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load OnePass plans.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadPlans();
    }, [loadPlans])
  );

  const activateDemoPass = (plan: PassPlan) => {
    if (!__DEV__) return;

    Alert.alert(
      'Activate demo pass?',
      `${plan.name} adds ${(
        plan.includedPoints + plan.bonusPoints
      ).toLocaleString()} pass points for ${plan.durationDays} days. No payment is taken.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Activate',
          onPress: () => {
            void (async () => {
              setPurchasingPlanId(plan._id);
              const idempotencyKey =
                purchaseKeys.current[plan._id] ?? makeIdempotencyKey();
              purchaseKeys.current[plan._id] = idempotencyKey;

              try {
                await purchaseDemoPass(plan._id, idempotencyKey);
                delete purchaseKeys.current[plan._id];
                Alert.alert(
                  'Demo pass activated',
                  'Your pass is ready to use at OnePass-enabled facilities.',
                  [
                    {
                      text: 'View pass',
                      onPress: () => navigation.navigate('ActivePass'),
                    },
                  ]
                );
              } catch (requestError) {
                Alert.alert(
                  'Pass activation failed',
                  requestError instanceof Error
                    ? requestError.message
                    : 'Unable to activate the demo pass.'
                );
              } finally {
                setPurchasingPlanId(null);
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
      borderWidth: 1,
      borderColor: c.border,
    },
    title: { color: c.text, fontSize: 23, fontWeight: '800' },
    content: { padding: 20, paddingBottom: 36 },
    subtitle: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 21,
      marginBottom: 15,
    },
    loading: { padding: 42, alignItems: 'center' },
    error: {
      color: c.danger,
      backgroundColor: c.danger + '18',
      borderRadius: 12,
      padding: 13,
      lineHeight: 20,
      marginBottom: 12,
    },
    retryButton: {
      minHeight: 44,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primaryAction,
      marginBottom: 14,
    },
    retryText: { color: c.onPrimaryAction, fontWeight: '800' },
    empty: {
      color: c.textSecondary,
      textAlign: 'center',
      backgroundColor: c.surface,
      padding: 22,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: c.border,
    },
    packageCard: {
      padding: 17,
      borderRadius: 18,
      backgroundColor: cardColor,
      borderWidth: 1,
      borderColor: `${accent}55`,
      marginBottom: 13,
      ...tileDepth,
    },
    brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    brandIcon: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.brandMarkBackground,
    },
    brand: {
      flex: 1,
      color: c.text,
      fontSize: 14,
      fontWeight: '900',
      letterSpacing: 0.2,
    },
    packageType: {
      color: accent,
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.7,
    },
    planTitle: {
      color: accent,
      fontSize: 28,
      lineHeight: 34,
      fontWeight: '900',
      marginTop: 16,
    },
    planPrice: {
      color: c.text,
      fontSize: 20,
      lineHeight: 26,
      fontWeight: '900',
      marginTop: 10,
    },
    priceUnit: {
      color: isDark ? '#B8BDC5' : c.textSecondary,
      fontWeight: '700',
    },
    divider: {
      height: 1,
      backgroundColor: isDark ? '#44474C' : c.border,
      marginVertical: 17,
    },
    benefits: { gap: 7, marginBottom: 18 },
    benefit: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    benefitBullet: {
      color: c.text,
      fontSize: 18,
      lineHeight: 23,
      fontWeight: '800',
    },
    benefitText: {
      flex: 1,
      color: c.text,
      fontSize: 15,
      lineHeight: 22,
    },
    purchaseButton: {
      minHeight: 49,
      borderRadius: 26,
      borderWidth: 1,
      borderColor: isDark ? '#767B83' : c.border,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 16,
    },
    purchaseButtonText: {
      color: c.textSecondary,
      fontSize: 14,
      fontWeight: '800',
      textAlign: 'center',
    },
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenTexture color={c.primary} />
      <View style={styles.header}>
        <Pressable
          style={styles.backButton}
          onPress={() =>
            goBackOr(navigation, () => navigation.navigate('WalletHome'))
          }
          accessibilityRole="button"
          accessibilityLabel="Back to wallet"
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={22}
            color={c.primaryDark}
          />
        </Pressable>
        <Text style={styles.title}>VIP Passes</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.subtitle}>
          Explore all OnePass plans and choose your universal facility access.
        </Text>
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={c.primaryDark} />
          </View>
        ) : error ? (
          <>
            <Text style={styles.error}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => void loadPlans()}
              accessibilityRole="button"
            >
              <Text style={styles.retryText}>Try again</Text>
            </Pressable>
          </>
        ) : plans.length === 0 ? (
          <Text style={styles.empty}>
            No OnePass passes are available right now.
          </Text>
        ) : (
          plans.map((plan) => (
            <View key={plan._id} style={styles.packageCard}>
              <View style={styles.brandRow}>
                <View style={styles.brandIcon}>
                  <MaterialCommunityIcons
                    name="infinity"
                    size={20}
                    color={c.brandMarkForeground}
                  />
                </View>
                <Text style={styles.brand}>OnePass</Text>
                <Text style={styles.packageType}>Universal pass</Text>
              </View>
              <Text style={styles.planTitle}>{plan.name}</Text>
              <Text style={styles.planPrice}>
                {plan.durationDays} days
                <Text style={styles.priceUnit}> · OnePass access</Text>
              </Text>
              <View style={styles.divider} />
              <View style={styles.benefits}>
                <View style={styles.benefit}>
                  <Text style={styles.benefitBullet}>•</Text>
                  <Text style={styles.benefitText}>
                    {plan.includedPoints.toLocaleString()} included points
                  </Text>
                </View>
                <View style={styles.benefit}>
                  <Text style={styles.benefitBullet}>•</Text>
                  <Text style={styles.benefitText}>
                    {plan.bonusPoints.toLocaleString()} bonus points
                  </Text>
                </View>
              </View>
              {__DEV__ ? (
                <Pressable
                  style={styles.purchaseButton}
                  onPress={() => activateDemoPass(plan)}
                  disabled={purchasingPlanId === plan._id}
                  accessibilityRole="button"
                >
                  <Text style={styles.purchaseButtonText}>
                    {purchasingPlanId === plan._id
                      ? 'Activating demo pass…'
                      : 'Activate demo pass'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
