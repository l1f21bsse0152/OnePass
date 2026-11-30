import React, { useCallback, useState } from 'react';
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
import FacilityPhoto from '../components/FacilityPhoto';
import ScreenTexture from '../components/ScreenTexture';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList } from '../navigation/MainTabParamList';
import type { RootStackParamList } from '../navigation/RootStackParamList';
import {
  getFavoriteFacilityIds,
  toggleFavoriteFacility,
} from '../services/favoriteFacilities';
import { getAllFacilities, type Facility } from '../services/onepass';
import tileDepth from '../theme/tileDepth';

type FavoritesNavigation = CompositeNavigationProp<
  BottomTabNavigationProp<MainTabParamList, 'Favorites'>,
  NativeStackNavigationProp<RootStackParamList>
>;

export default function FavoriteFacilitiesScreen() {
  const navigation = useNavigation<FavoritesNavigation>();
  const { user } = useAuth();
  const { theme } = useTheme();
  const c = theme.colors;
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    if (!user?.id) {
      setFacilities([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const favoriteIds = await getFavoriteFacilityIds(user.id);
      if (favoriteIds.length === 0) {
        setFacilities([]);
        return;
      }

      const allFacilities = await getAllFacilities();
      setFacilities(
        allFacilities.filter((facility) => favoriteIds.includes(facility._id))
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to load favorite facilities.'
      );
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      void loadFavorites();
    }, [loadFavorites])
  );

  const removeFavorite = async (facilityId: string) => {
    if (!user?.id) return;

    try {
      await toggleFavoriteFacility(user.id, facilityId);
      setFacilities((current) =>
        current.filter((facility) => facility._id !== facilityId)
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to update favorite facilities.'
      );
    }
  };

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: { paddingHorizontal: 18, paddingTop: 16, paddingBottom: 120 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 18,
    },
    backButton: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    title: { color: c.text, fontSize: 24, fontWeight: '800' },
    subtitle: {
      color: c.textSecondary,
      fontSize: 14,
      lineHeight: 20,
      marginTop: 3,
    },
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 12,
      marginBottom: 11,
      borderRadius: 19,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...tileDepth,
    },
    photo: {
      width: 58,
      height: 58,
      borderRadius: 16,
      overflow: 'hidden',
      backgroundColor: c.surfaceSecondary,
    },
    photoImage: { width: '100%', height: '100%' },
    facilityInfo: { flex: 1, minWidth: 0 },
    category: {
      color: c.primaryDark,
      fontSize: 10,
      fontWeight: '800',
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    facilityName: {
      color: c.text,
      fontSize: 15,
      fontWeight: '800',
      marginTop: 3,
    },
    city: { color: c.textSecondary, fontSize: 12, marginTop: 3 },
    removeButton: {
      width: 42,
      height: 42,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    message: {
      color: c.textSecondary,
      textAlign: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 17,
      padding: 22,
      lineHeight: 21,
      overflow: 'hidden',
    },
    error: { color: c.danger, marginBottom: 12 },
    loading: { padding: 36, alignItems: 'center' },
  });

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenTexture color={c.primary} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            style={styles.backButton}
            onPress={() => navigation.navigate('Explore')}
            accessibilityRole="button"
            accessibilityLabel="Back to Discover"
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={21}
              color={c.primaryDark}
            />
          </Pressable>
          <View>
            <Text style={styles.title}>Favorite facilities</Text>
            <Text style={styles.subtitle}>Your pinned places, all in one spot.</Text>
          </View>
        </View>

        {error && <Text style={styles.error}>{error}</Text>}
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color={c.primaryDark} />
          </View>
        ) : facilities.length === 0 ? (
          <Text style={styles.message}>
            No favorite facilities yet. Open a facility and tap the star to pin it here.
          </Text>
        ) : (
          facilities.map((facility) => (
            <View key={facility._id} style={styles.card}>
              <Pressable
                style={styles.photo}
                onPress={() =>
                  navigation.navigate('FacilityDetails', {
                    facilityId: facility._id,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`View ${facility.name}`}
              >
                <FacilityPhoto
                  name={facility.name}
                  category={facility.category}
                  photoUrl={facility.photos?.[0]}
                  style={styles.photoImage}
                />
              </Pressable>
              <Pressable
                style={styles.facilityInfo}
                onPress={() =>
                  navigation.navigate('FacilityDetails', {
                    facilityId: facility._id,
                  })
                }
                accessibilityRole="button"
                accessibilityLabel={`View ${facility.name}`}
              >
                <Text style={styles.category}>{facility.category}</Text>
                <Text numberOfLines={1} style={styles.facilityName}>
                  {facility.name}
                </Text>
                <Text numberOfLines={1} style={styles.city}>
                  {facility.city}
                </Text>
              </Pressable>
              <Pressable
                style={styles.removeButton}
                onPress={() => void removeFavorite(facility._id)}
                accessibilityRole="button"
                accessibilityLabel={`Remove ${facility.name} from favorites`}
              >
                <MaterialCommunityIcons
                  name="star"
                  size={21}
                  color={c.primaryDark}
                />
              </Pressable>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
