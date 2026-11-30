import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { useTheme } from '../context/ThemeContext';
import ScreenTexture from './ScreenTexture';
import OnePassMark from './OnePassMark';

interface WelcomeSplashProps {
  fullName: string;
  onFinish: () => void;
}

export default function WelcomeSplash({
  fullName,
  onFinish,
}: WelcomeSplashProps) {
  const { theme } = useTheme();
  const colors = theme.colors;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const markScale = useRef(new Animated.Value(0.72)).current;
  const markOpacity = useRef(new Animated.Value(0)).current;
  const glowScale = useRef(new Animated.Value(0.92)).current;
  const copyOpacity = useRef(new Animated.Value(0)).current;
  const copyOffset = useRef(new Animated.Value(16)).current;
  const firstName = fullName.trim().split(/\s+/)[0] || 'there';

  useEffect(() => {
    const entrance = Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(markScale, {
        toValue: 1,
        damping: 12,
        stiffness: 150,
        mass: 0.8,
        useNativeDriver: true,
      }),
      Animated.timing(markOpacity, {
        toValue: 1,
        duration: 360,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(180),
        Animated.parallel([
          Animated.timing(copyOpacity, {
            toValue: 1,
            duration: 360,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.spring(copyOffset, {
            toValue: 0,
            damping: 16,
            stiffness: 140,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]);

    const glow = Animated.loop(
      Animated.sequence([
        Animated.timing(glowScale, {
          toValue: 1.06,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(glowScale, {
          toValue: 0.92,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    entrance.start();
    glow.start();

    const exitTimer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 260,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(copyOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(markScale, {
          toValue: 0.94,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) onFinish();
      });
    }, 2200);

    return () => {
      clearTimeout(exitTimer);
      entrance.stop();
      glow.stop();
    };
  }, [
    backdropOpacity,
    copyOffset,
    copyOpacity,
    glowScale,
    markOpacity,
    markScale,
    onFinish,
  ]);

  return (
    <Animated.View
      style={[
        styles.container,
        { backgroundColor: colors.background, opacity: backdropOpacity },
      ]}
      accessibilityViewIsModal
      accessibilityLiveRegion="polite"
    >
      <ScreenTexture color={colors.primary} />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.glow,
          { backgroundColor: colors.primarySoft, transform: [{ scale: glowScale }] },
        ]}
      />
      <View
        pointerEvents="none"
        style={[styles.secondaryGlow, { backgroundColor: colors.secondarySoft }]}
      />
      <Animated.View
        style={[
          styles.brandMark,
          {
            backgroundColor: colors.brandMarkBackground,
            opacity: markOpacity,
            transform: [{ scale: markScale }],
          },
        ]}
      >
        <View style={[styles.markRing, { borderColor: colors.secondary }]} />
        <OnePassMark size={78} />
      </Animated.View>
      <Animated.View
        style={[
          styles.copy,
          {
            opacity: copyOpacity,
            transform: [{ translateY: copyOffset }],
          },
        ]}
      >
        <Text style={[styles.brandName, { color: colors.text }]}>OnePass</Text>
        <Text style={[styles.welcome, { color: colors.primaryDark }]}>
          Welcome, {firstName}
        </Text>
        <Text style={[styles.tagline, { color: colors.textSecondary }]}>
          Your world, all in one pass.
        </Text>
      </Animated.View>
      <View style={styles.footer}>
        <View style={[styles.footerDot, { backgroundColor: colors.secondary }]} />
        <Text style={[styles.footerText, { color: colors.textSecondary }]}>
          READY WHEN YOU ARE
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    zIndex: 10,
  },
  glow: {
    position: 'absolute',
    width: 360,
    height: 360,
    borderRadius: 180,
    opacity: 0.45,
  },
  secondaryGlow: {
    position: 'absolute',
    top: '18%',
    right: -90,
    width: 180,
    height: 180,
    borderRadius: 90,
    opacity: 0.5,
  },
  brandMark: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 36,
    shadowColor: '#0A3154',
    shadowOpacity: 0.25,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 12,
  },
  markRing: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 1,
    borderRadius: 36,
    opacity: 0.5,
  },
  copy: {
    alignItems: 'center',
    marginTop: 28,
    paddingHorizontal: 24,
  },
  brandName: {
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  welcome: {
    marginTop: 14,
    fontSize: 20,
    fontWeight: '800',
  },
  tagline: {
    marginTop: 7,
    fontSize: 14,
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  footerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  footerText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.8,
  },
});
