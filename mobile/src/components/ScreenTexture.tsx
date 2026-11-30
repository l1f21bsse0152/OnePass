import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';

export default function ScreenTexture({ color }: { color: string }) {
  const { theme, isDark } = useTheme();
  const colors = theme.colors;

  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]}
    >
      <LinearGradient
        colors={
          isDark
            ? ['#122840', '#0B1725', '#10251F']
            : ['#ECF5FF', '#F9FBFF', '#EAF6F0']
        }
        locations={[0, 0.55, 1]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={[color, 'transparent']}
        start={{ x: 1, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={[
          StyleSheet.absoluteFill,
          { opacity: isDark ? 0.18 : 0.13 },
        ]}
      />
      <LinearGradient
        colors={[colors.secondary, 'transparent']}
        start={{ x: 0, y: 1 }}
        end={{ x: 1, y: 0 }}
        style={[
          StyleSheet.absoluteFill,
          { opacity: isDark ? 0.14 : 0.1 },
        ]}
      />
      <View
        style={[
          styles.topOrbit,
          {
            borderColor: isDark
              ? 'rgba(144, 177, 207, 0.12)'
              : 'rgba(33, 105, 162, 0.09)',
          },
        ]}
      />
      <View
        style={[
          styles.bottomOrbit,
          {
            borderColor: isDark
              ? 'rgba(144, 177, 207, 0.08)'
              : 'rgba(33, 105, 162, 0.06)',
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  topOrbit: {
    position: 'absolute',
    top: -95,
    right: -105,
    width: 310,
    height: 310,
    borderRadius: 155,
    borderWidth: 1,
  },
  bottomOrbit: {
    position: 'absolute',
    left: -82,
    bottom: -145,
    width: 270,
    height: 270,
    borderRadius: 135,
    borderWidth: 1,
  },
});
