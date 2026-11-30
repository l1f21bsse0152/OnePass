import React, { useEffect, useState } from 'react';
import {
  Image,
  type ImageStyle,
  type StyleProp,
} from 'react-native';
import { categoryImage } from '../theme/assetImages';

export default function FacilityPhoto({
  name,
  category,
  photoUrl,
  style,
}: {
  name: string;
  category: string;
  photoUrl?: string;
  style?: StyleProp<ImageStyle>;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const resolvedPhotoUrl = photoUrl?.trim() || null;
  const showUploadedPhoto =
    resolvedPhotoUrl !== null && failedUrl !== resolvedPhotoUrl;
  const source = showUploadedPhoto
    ? { uri: resolvedPhotoUrl }
    : categoryImage(category, name);

  useEffect(() => {
    setFailedUrl(null);
  }, [resolvedPhotoUrl]);

  return (
    <Image
      source={source}
      style={style}
      resizeMode="cover"
      onError={() => {
        if (resolvedPhotoUrl) setFailedUrl(resolvedPhotoUrl);
      }}
      accessibilityLabel={`${name} ${category} photo`}
    />
  );
}
