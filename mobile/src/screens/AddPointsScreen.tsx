import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useNavigation } from '@react-navigation/native';
import { MaterialCommunityIcons } from '../components/ModernIcon';

import ScreenTexture from '../components/ScreenTexture';
import { useTheme } from '../context/ThemeContext';
import tileDepth from '../theme/tileDepth';
import type { WalletStackParamList } from '../navigation/WalletStackParamList';
import { goBackOr } from '../navigation/backNavigation';
import { creditDemoPoints } from '../services/onepass';
import { parseCustomPointAmount } from '../utils/pointAmount';

type AddPointsNavigation = NativeStackNavigationProp<
  WalletStackParamList,
  'AddPoints'
>;

const presetPointPackages = [
  { name: 'Starter', points: 1000 },
  { name: 'Plus', points: 5000 },
  { name: 'Boost', points: 10000 },
];

const makeIdempotencyKey = () =>
  `mobile-demo-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

export default function AddPointsScreen() {
  const navigation = useNavigation<AddPointsNavigation>();
  const handleBack = () =>
    goBackOr(navigation, () => navigation.navigate('WalletHome'));
  const { theme } = useTheme();
  const c = theme.colors;
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittingPoints, setSubmittingPoints] = useState<number | null>(null);
  const requestKeys = useRef<Record<number, string>>({});
  const points = parseCustomPointAmount(amount);

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: { padding: 20, paddingBottom: 36, flexGrow: 1 },
    header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    backButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    title: { color: c.text, fontSize: 27, fontWeight: '800' },
    subtitle: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 21,
      marginTop: 16,
      marginBottom: 22,
    },
    card: {
      padding: 18,
      borderRadius: 20,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...tileDepth,
    },
    label: {
      color: c.text,
      fontSize: 14,
      fontWeight: '700',
      marginBottom: 9,
    },
    input: {
      minHeight: 58,
      borderRadius: 14,
      paddingHorizontal: 16,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surfaceSecondary,
      color: c.text,
      fontSize: 22,
      fontWeight: '700',
    },
    presetList: { gap: 10, marginBottom: 20 },
    presetButton: {
      minHeight: 66,
      paddingHorizontal: 15,
      borderRadius: 15,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...tileDepth,
    },
    presetCopy: { gap: 4 },
    presetName: { color: c.text, fontSize: 14, fontWeight: '800' },
    presetPoints: { color: c.textSecondary, fontSize: 13 },
    helper: {
      color: c.textSecondary,
      fontSize: 13,
      lineHeight: 19,
      marginTop: 10,
    },
    preview: {
      marginTop: 20,
      padding: 15,
      borderRadius: 14,
      backgroundColor: c.primarySoft,
      color: c.primaryDark,
      fontSize: 15,
      fontWeight: '700',
    },
    error: {
      color: c.danger,
      backgroundColor: `${c.danger}18`,
      padding: 13,
      borderRadius: 12,
      marginTop: 14,
      lineHeight: 20,
    },
    button: {
      minHeight: 54,
      borderRadius: 16,
      marginTop: 20,
      backgroundColor: c.primaryAction,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 9,
    },
    buttonDisabled: { opacity: 0.55 },
    buttonText: {
      color: c.onPrimaryAction,
      fontSize: 16,
      fontWeight: '800',
    },
  });

  const addPoints = async (pointsToAdd: number) => {
    if (!__DEV__) return;

    if (!Number.isSafeInteger(pointsToAdd) || pointsToAdd <= 0) {
      setError('Enter a positive whole number within the supported range.');
      return;
    }

    setSubmittingPoints(pointsToAdd);
    setError(null);
    const idempotencyKey =
      requestKeys.current[pointsToAdd] ?? makeIdempotencyKey();
    requestKeys.current[pointsToAdd] = idempotencyKey;

    try {
      await creditDemoPoints(pointsToAdd, idempotencyKey);
      delete requestKeys.current[pointsToAdd];
      Alert.alert(
        'Demo points added',
        `${pointsToAdd.toLocaleString()} points were added without a payment.`,
        [{ text: 'Done', onPress: handleBack }]
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to add demo points.'
      );
    } finally {
      setSubmittingPoints(null);
    }
  };

  const addCustomPoints = () => {
    if (points === null) {
      setError('Enter a positive whole number within the supported range.');
      return;
    }

    void addPoints(points);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenTexture color={c.primary} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Pressable
              style={styles.backButton}
              onPress={handleBack}
              accessibilityRole="button"
              accessibilityLabel="Back to wallet"
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={21}
                color={c.primaryDark}
              />
            </Pressable>
            <Text style={styles.title}>Add points</Text>
          </View>
          <Text style={styles.subtitle}>
            Enter any custom point amount. Only positive whole numbers are
            accepted.
          </Text>

          {__DEV__ ? (
            <>
              <Text style={styles.label}>Preset demo packages</Text>
              <View style={styles.presetList}>
                {presetPointPackages.map((preset) => (
                  <Pressable
                    key={preset.name}
                    style={[
                      styles.presetButton,
                      submittingPoints !== null && styles.buttonDisabled,
                    ]}
                    onPress={() => void addPoints(preset.points)}
                    disabled={submittingPoints !== null}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${preset.points} demo points`}
                  >
                    <View style={styles.presetCopy}>
                      <Text style={styles.presetName}>{preset.name}</Text>
                      <Text style={styles.presetPoints}>
                        {preset.points.toLocaleString()} points
                      </Text>
                    </View>
                    {submittingPoints === preset.points ? (
                      <ActivityIndicator color={c.primaryDark} />
                    ) : (
                      <MaterialCommunityIcons
                        name="plus-circle-outline"
                        size={22}
                        color={c.primaryDark}
                      />
                    )}
                  </Pressable>
                ))}
              </View>

              <View style={styles.card}>
                <Text style={styles.label}>Custom amount</Text>
                <TextInput
                  style={styles.input}
                  value={amount}
                  onChangeText={(value) => {
                    setAmount(value.replace(/\D/g, ''));
                    setError(null);
                  }}
                  keyboardType="number-pad"
                  maxLength={16}
                  placeholder="Enter points"
                  placeholderTextColor={c.textSecondary}
                  accessibilityLabel="Custom points amount"
                  returnKeyType="done"
                  onSubmitEditing={addCustomPoints}
                  editable={submittingPoints === null}
                />
                <Text style={styles.helper}>
                  Any positive whole number. Demo credits only; no payment is
                  taken.
                </Text>
                {points !== null && (
                  <Text style={styles.preview}>
                    {points.toLocaleString()} OnePass points will be added.
                  </Text>
                )}
                {(error || (amount.length > 0 && points === null)) && (
                  <Text style={styles.error}>
                    {error ??
                      'Enter a positive whole number within the supported range.'}
                  </Text>
                )}
                <Pressable
                  style={[
                    styles.button,
                    (points === null || submittingPoints !== null) &&
                      styles.buttonDisabled,
                  ]}
                  onPress={addCustomPoints}
                  disabled={points === null || submittingPoints !== null}
                  accessibilityRole="button"
                >
                  {submittingPoints !== null && points === submittingPoints ? (
                    <ActivityIndicator color={c.onPrimaryAction} />
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="plus-circle-outline"
                        size={20}
                        color={c.onPrimaryAction}
                      />
                      <Text style={styles.buttonText}>Add custom points</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </>
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
