type BackNavigation = {
  canGoBack: () => boolean;
  goBack: () => void;
};

export function goBackOr(
  navigation: BackNavigation,
  fallback: () => void
): void {
  if (navigation.canGoBack()) {
    navigation.goBack();
  } else {
    fallback();
  }
}
