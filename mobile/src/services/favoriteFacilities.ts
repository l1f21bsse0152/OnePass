import * as SecureStore from 'expo-secure-store';

const storageKey = (userId: string) => `favorite_facilities_${userId}`;

export async function getFavoriteFacilityIds(userId: string): Promise<string[]> {
  const storedValue = await SecureStore.getItemAsync(storageKey(userId));
  if (!storedValue) return [];

  const parsedValue: unknown = JSON.parse(storedValue);
  if (
    !Array.isArray(parsedValue) ||
    !parsedValue.every((value) => typeof value === 'string')
  ) {
    throw new Error('Saved favorite facilities could not be read.');
  }

  return parsedValue;
}

export async function toggleFavoriteFacility(
  userId: string,
  facilityId: string
): Promise<boolean> {
  const favoriteIds = await getFavoriteFacilityIds(userId);
  const isFavorite = favoriteIds.includes(facilityId);
  const nextFavoriteIds = isFavorite
    ? favoriteIds.filter((id) => id !== facilityId)
    : [...favoriteIds, facilityId];

  await SecureStore.setItemAsync(
    storageKey(userId),
    JSON.stringify(nextFavoriteIds)
  );
  return !isFavorite;
}
