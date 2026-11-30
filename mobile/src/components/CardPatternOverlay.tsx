import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { MaterialCommunityIcons } from './ModernIcon';
import type { CardPattern } from '../theme/cardDesign';

const dots = [
  { left: '12%', top: '22%', size: 5 },
  { left: '28%', top: '66%', size: 4 },
  { left: '48%', top: '28%', size: 6 },
  { left: '66%', top: '72%', size: 4 },
  { left: '82%', top: '36%', size: 5 },
  { left: '91%', top: '68%', size: 3 },
];

export default function CardPatternOverlay({
  pattern,
  accent,
  animated = false,
}: {
  pattern: CardPattern;
  accent: string;
  animated?: boolean;
}) {
  const tone = `${accent}55`;
  const lightTone = `${accent}2A`;
  const progress = useRef(new Animated.Value(0)).current;
  const galaxyProgress = useRef(new Animated.Value(0)).current;
  const shootingProgress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!animated) {
      progress.setValue(0);
      return;
    }

    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [animated, progress, pattern]);

  useEffect(() => {
    if (!animated || pattern !== 'galaxy') {
      galaxyProgress.setValue(0);
      shootingProgress.setValue(0);
      return;
    }

    const galaxyAnimation = Animated.loop(
      Animated.timing(galaxyProgress, {
        toValue: 1,
        duration: 36000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    galaxyAnimation.start();

    let nextMeteor: ReturnType<typeof setTimeout>;
    let shootingAnimation: Animated.CompositeAnimation | undefined;
    const launchMeteor = () => {
      shootingProgress.setValue(0);
      shootingAnimation = Animated.timing(shootingProgress, {
        toValue: 1,
        duration: 1100,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      });
      shootingAnimation.start(({ finished }) => {
        if (finished) nextMeteor = setTimeout(launchMeteor, 15000);
      });
    };

    nextMeteor = setTimeout(launchMeteor, 15000);
    return () => {
      clearTimeout(nextMeteor);
      galaxyAnimation.stop();
      shootingAnimation?.stop();
    };
  }, [animated, galaxyProgress, pattern, shootingProgress]);

  const pulseOpacity = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.62, 1, 0.62],
  });
  const driftX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-5, 5],
  });
  const driftY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-3, 5],
  });
  const gentleRotation = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['-2deg', '2deg'],
  });
  const sunRotation = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['-4deg', '4deg'],
  });
  const heartScale = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.97, 1.035, 0.97],
  });
  const galaxyRotation = galaxyProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const meteorX = shootingProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-100, 260],
  });
  const meteorY = shootingProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-38, 104],
  });
  const meteorOpacity = shootingProgress.interpolate({
    inputRange: [0, 0.08, 0.76, 1],
    outputRange: [0, 1, 0.95, 0],
  });
  const patternMotion = animated
    ? pattern === 'snow'
      ? { opacity: pulseOpacity, transform: [{ translateY: driftY }] }
      : pattern === 'hearts' || pattern === 'petals'
        ? { opacity: pulseOpacity, transform: [{ scale: heartScale }] }
        : pattern === 'sunburst'
          ? { opacity: pulseOpacity, transform: [{ rotate: sunRotation }] }
          : pattern === 'aurora' || pattern === 'waves' || pattern === 'carbon-fiber'
            ? { opacity: pulseOpacity, transform: [{ translateX: driftX }] }
            : { opacity: pulseOpacity, transform: [{ rotate: gentleRotation }] }
    : undefined;

  return (
    <Animated.View pointerEvents="none" style={[styles.overlay, patternMotion]}>
      {pattern === 'diamonds' && (
        <>
          <View style={[styles.diamond, styles.diamondOne, { borderColor: tone }]} />
          <View style={[styles.diamond, styles.diamondTwo, { borderColor: lightTone }]} />
          <View style={[styles.diamond, styles.diamondThree, { borderColor: tone }]} />
          <View style={[styles.band, styles.bandOne, { backgroundColor: lightTone }]} />
          <View style={[styles.band, styles.bandTwo, { backgroundColor: lightTone }]} />
        </>
      )}
      {pattern === 'snow' && (
        <>
          {dots.map((dot, index) => (
            <MaterialCommunityIcons
              key={index}
              name="snowflake"
              size={dot.size * 2.5}
              color={tone}
              style={{ position: 'absolute', left: dot.left, top: dot.top }}
            />
          ))}
          <View style={[styles.snowGlow, { borderColor: lightTone }]} />
          <View style={[styles.snowGlowSmall, { borderColor: tone }]} />
        </>
      )}
      {pattern === 'hearts' && (
        <>
          {dots.slice(0, 5).map((dot, index) => (
            <MaterialCommunityIcons
              key={index}
              name="heart"
              size={dot.size * 3}
              color={tone}
              style={{ position: 'absolute', left: dot.left, top: dot.top }}
            />
          ))}
          <View style={[styles.heartHalo, { borderColor: lightTone }]} />
        </>
      )}
      {pattern === 'waves' && (
        <>
          <View style={[styles.wave, styles.waveOne, { borderColor: tone }]} />
          <View style={[styles.wave, styles.waveTwo, { borderColor: lightTone }]} />
          <View style={[styles.wave, styles.waveThree, { borderColor: tone }]} />
        </>
      )}
      {pattern === 'aurora' && (
        <>
          <View style={[styles.auroraRibbon, styles.auroraOne, { backgroundColor: lightTone }]} />
          <View style={[styles.auroraRibbon, styles.auroraTwo, { backgroundColor: tone }]} />
          <View style={[styles.auroraRibbon, styles.auroraThree, { backgroundColor: lightTone }]} />
        </>
      )}
      {pattern === 'constellation' && (
        <>
          {dots.map((dot, index) => (
            <View
              key={index}
              style={[
                styles.star,
                {
                  left: dot.left,
                  top: dot.top,
                  backgroundColor: index % 2 ? lightTone : tone,
                  width: dot.size,
                  height: dot.size,
                },
              ]}
            />
          ))}
          <View style={[styles.constellationLine, styles.constellationLineOne, { backgroundColor: lightTone }]} />
          <View style={[styles.constellationLine, styles.constellationLineTwo, { backgroundColor: lightTone }]} />
          <View style={[styles.constellationLine, styles.constellationLineThree, { backgroundColor: lightTone }]} />
        </>
      )}
      {pattern === 'galaxy' && (
        <>
          {dots.map((dot, index) => (
            <View
              key={index}
              style={[
                styles.star,
                {
                  left: dot.left,
                  top: dot.top,
                  backgroundColor: index % 2 ? lightTone : tone,
                  width: dot.size,
                  height: dot.size,
                },
              ]}
            />
          ))}
          <Animated.View
            style={[
              styles.galaxy,
              { transform: [{ rotate: galaxyRotation }] },
            ]}
          >
            <View style={[styles.galaxyArm, styles.galaxyArmOne, { borderColor: `${accent}77` }]} />
            <View style={[styles.galaxyArm, styles.galaxyArmTwo, { borderColor: `${accent}55` }]} />
            <View style={[styles.galaxyCore, { backgroundColor: `${accent}88` }]} />
            <View style={[styles.galaxyCoreInner, { backgroundColor: `${accent}BB` }]} />
          </Animated.View>
          {animated && (
            <Animated.View
              style={[
                styles.shootingStar,
                {
                  opacity: meteorOpacity,
                  transform: [
                    { translateX: meteorX },
                    { translateY: meteorY },
                    { rotate: '-22deg' },
                  ],
                },
              ]}
            >
              <View style={[styles.meteorTrail, { backgroundColor: `${accent}88` }]} />
              <View style={[styles.meteorHead, { backgroundColor: '#FFFFFF' }]} />
            </Animated.View>
          )}
        </>
      )}
      {pattern === 'sunburst' && (
        <>
          <View style={[styles.sun, { borderColor: tone }]} />
          {Array.from({ length: 8 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.sunRay,
                {
                  backgroundColor: lightTone,
                  transform: [{ rotate: `${index * 22.5}deg` }],
                },
              ]}
            />
          ))}
        </>
      )}
      {pattern === 'petals' && (
        <>
          {Array.from({ length: 6 }, (_, index) => (
            <View
              key={index}
              style={[
                styles.petal,
                {
                  borderColor: tone,
                  transform: [{ rotate: `${index * 60}deg` }],
                },
              ]}
            />
          ))}
          <View style={[styles.petalCenter, { backgroundColor: lightTone }]} />
        </>
      )}
      {pattern === 'circuit' && (
        <>
          <View style={[styles.circuitLine, styles.circuitLineOne, { backgroundColor: tone }]} />
          <View style={[styles.circuitLine, styles.circuitLineTwo, { backgroundColor: tone }]} />
          <View style={[styles.circuitLine, styles.circuitLineThree, { backgroundColor: lightTone }]} />
          <View style={[styles.circuitNode, styles.circuitNodeOne, { borderColor: tone }]} />
          <View style={[styles.circuitNode, styles.circuitNodeTwo, { borderColor: tone }]} />
          <View style={[styles.circuitNode, styles.circuitNodeThree, { borderColor: tone }]} />
        </>
      )}
      {pattern === 'carbon-fiber' && (
        <>
          {Array.from({ length: 60 }, (_, index) => {
            const row = Math.floor(index / 10);
            const column = index % 10;
            const highlight = (row + column) % 2 === 0;
            return (
              <View
                key={index}
                style={[
                  styles.carbonTile,
                  {
                    left: `${column * 10}%`,
                    top: `${row * 17}%`,
                    backgroundColor: highlight
                      ? 'rgba(255,255,255,0.055)'
                      : 'rgba(0,0,0,0.12)',
                  },
                ]}
              >
                <View
                  style={[
                    styles.carbonWeave,
                    {
                      backgroundColor: highlight
                        ? 'rgba(255,255,255,0.095)'
                        : `${accent}24`,
                    },
                  ]}
                />
              </View>
            );
          })}
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
  diamond: {
    position: 'absolute',
    width: 100,
    height: 100,
    borderWidth: 1,
    transform: [{ rotate: '45deg' }],
  },
  diamondOne: { right: -15, top: -45 },
  diamondTwo: { right: 25, top: -5, width: 75, height: 75 },
  diamondThree: { left: 35, bottom: -72, width: 110, height: 110 },
  band: { position: 'absolute', width: 1, height: '160%', top: '-30%', transform: [{ rotate: '32deg' }] },
  bandOne: { right: '22%' },
  bandTwo: { right: '27%' },
  snowGlow: {
    position: 'absolute',
    width: 150,
    height: 150,
    right: -40,
    top: -65,
    borderRadius: 75,
    borderWidth: 1,
  },
  snowGlowSmall: {
    position: 'absolute',
    width: 90,
    height: 90,
    left: '36%',
    bottom: -55,
    borderRadius: 45,
    borderWidth: 1,
  },
  heartHalo: {
    position: 'absolute',
    width: 130,
    height: 130,
    right: -40,
    bottom: -75,
    borderRadius: 65,
    borderWidth: 1,
  },
  wave: {
    position: 'absolute',
    width: 260,
    height: 125,
    right: -75,
    borderTopWidth: 1,
    borderRadius: 130,
    transform: [{ rotate: '-18deg' }],
  },
  waveOne: { bottom: -70 },
  waveTwo: { bottom: -47 },
  waveThree: { bottom: -25 },
  auroraRibbon: {
    position: 'absolute',
    width: '120%',
    height: 52,
    right: '-20%',
    borderRadius: 50,
    transform: [{ rotate: '-24deg' }],
  },
  auroraOne: { top: '4%' },
  auroraTwo: { top: '24%', right: '-12%' },
  auroraThree: { top: '42%', right: '-24%' },
  star: { position: 'absolute', borderRadius: 10 },
  constellationLine: { position: 'absolute', height: 1, transformOrigin: 'left' },
  constellationLineOne: { left: '14%', top: '26%', width: '31%', transform: [{ rotate: '14deg' }] },
  constellationLineTwo: { left: '44%', top: '33%', width: '29%', transform: [{ rotate: '-18deg' }] },
  constellationLineThree: { left: '28%', top: '67%', width: '39%', transform: [{ rotate: '-25deg' }] },
  sun: {
    position: 'absolute',
    width: 120,
    height: 120,
    right: -22,
    top: -48,
    borderRadius: 60,
    borderWidth: 1,
  },
  sunRay: {
    position: 'absolute',
    width: 1,
    height: '140%',
    right: '18%',
    top: '-20%',
  },
  petal: {
    position: 'absolute',
    width: 48,
    height: 86,
    right: 34,
    top: 8,
    borderWidth: 1,
    borderRadius: 50,
  },
  petalCenter: {
    position: 'absolute',
    width: 28,
    height: 28,
    right: 44,
    top: 36,
    borderRadius: 14,
  },
  circuitLine: { position: 'absolute', height: 1 },
  circuitLineOne: { right: 0, top: '25%', width: '45%' },
  circuitLineTwo: { right: '12%', top: '25%', width: 1, height: '45%' },
  circuitLineThree: { right: '12%', top: '69%', width: '35%' },
  circuitNode: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  circuitNodeOne: { right: '42%', top: '21%' },
  circuitNodeTwo: { right: '8%', top: '64%' },
  circuitNodeThree: { right: '33%', top: '64%' },
  galaxy: {
    position: 'absolute',
    width: 178,
    height: 100,
    right: -24,
    top: '13%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  galaxyArm: {
    position: 'absolute',
    width: 160,
    height: 54,
    borderWidth: 1,
    borderRadius: 100,
  },
  galaxyArmOne: { transform: [{ rotate: '28deg' }] },
  galaxyArmTwo: { width: 135, height: 42, transform: [{ rotate: '-34deg' }] },
  galaxyCore: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
  galaxyCoreInner: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },
  shootingStar: {
    position: 'absolute',
    left: '12%',
    top: '27%',
    width: 82,
    height: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  meteorTrail: {
    flex: 1,
    height: 2,
    borderRadius: 1,
  },
  meteorHead: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginLeft: -1,
    shadowColor: '#FFFFFF',
    shadowOpacity: 0.9,
    shadowRadius: 5,
  },
  carbonTile: {
    position: 'absolute',
    width: '10%',
    height: '17%',
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  carbonWeave: {
    position: 'absolute',
    width: '38%',
    height: '145%',
    left: '28%',
    top: '-22%',
    transform: [{ rotate: '32deg' }],
    borderRadius: 2,
  },
});
