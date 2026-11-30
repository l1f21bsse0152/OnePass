import React, { useEffect, useRef, useState } from 'react';
import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { File, Paths } from 'expo-file-system';

const pendingDownloads = new Map<string, Promise<string>>();

function downloadProfilePhoto(
  url: string,
  token: string,
  userId: string,
  updatedAt?: string
) {
  const version = updatedAt ? Date.parse(updatedAt) || 0 : 0;
  const safeUserId = userId.replace(/[^a-z0-9_-]/gi, '');
  const filename = `onepass-profile-${safeUserId}-${version}.jpg`;
  const destination = new File(Paths.cache, filename);
  const cacheKey = `${url}:${filename}`;
  const existing = pendingDownloads.get(cacheKey);
  if (existing) return existing;

  const download = File.downloadFileAsync(url, destination, {
    headers: { Authorization: `Bearer ${token}` },
    idempotent: true,
  }).then((file) => file.uri);
  pendingDownloads.set(cacheKey, download);
  void download.catch(() => pendingDownloads.delete(cacheKey));
  return download;
}

export default function AuthenticatedProfilePhoto({
  photoUrl,
  token,
  userId,
  updatedAt,
  style,
  onError,
}: {
  photoUrl: string | null | undefined;
  token: string | null | undefined;
  userId: string | undefined;
  updatedAt?: string;
  style?: StyleProp<ImageStyle>;
  onError?: () => void;
}) {
  const [localUri, setLocalUri] = useState<string | null>(null);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    let active = true;
    setLocalUri(null);
    if (!photoUrl || !token || !userId) {
      return () => {
        active = false;
      };
    }

    downloadProfilePhoto(photoUrl, token, userId, updatedAt)
      .then((uri) => {
        if (active) setLocalUri(uri);
      })
      .catch(() => {
        if (active) onErrorRef.current?.();
      });

    return () => {
      active = false;
    };
  }, [photoUrl, token, updatedAt, userId]);

  if (!localUri) return null;

  return (
    <Image
      source={{ uri: localUri }}
      style={style}
      resizeMode="cover"
      onError={() => onErrorRef.current?.()}
      accessibilityLabel="Profile picture"
    />
  );
}
