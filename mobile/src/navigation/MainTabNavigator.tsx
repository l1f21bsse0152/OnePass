import React from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  createBottomTabNavigator,
  type BottomTabBarProps,
} from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '../components/ModernIcon';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import ActivePassScreen from '../screens/ActivePassScreen';
import ActiveFacilityHoursScreen from '../screens/ActiveFacilityHoursScreen';
import AssistantScreen from '../screens/AssistantScreen';
import ExploreScreen from '../screens/ExploreScreen';
import FavoriteFacilitiesScreen from '../screens/FavoriteFacilitiesScreen';
import HomeScreen from '../screens/HomeScreen';
import MonthlyHistoryScreen from '../screens/MonthlyHistoryScreen';
import ProfileNavigator from './ProfileNavigator';
import WalletNavigator from './WalletNavigator';
import { useTheme } from '../context/ThemeContext';
import type { MainTabParamList } from './MainTabParamList';

const Tab = createBottomTabNavigator<MainTabParamList>();

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];

const tabIcons: Partial<
  Record<keyof MainTabParamList, { active: IconName; inactive: IconName }>
> = {
  Home: { active: 'home-variant', inactive: 'home-variant-outline' },
  Explore: { active: 'compass', inactive: 'compass-outline' },
  Scan: { active: 'qrcode-scan', inactive: 'qrcode-scan' },
  Wallet: { active: 'wallet', inactive: 'wallet-outline' },
  Profile: { active: 'account-circle', inactive: 'account-circle-outline' },
  Assistant: { active: 'robot', inactive: 'robot-outline' },
};

const tabLabels: Record<keyof MainTabParamList, string> = {
  Home: 'Home',
  Explore: 'Discover',
  Scan: 'Scan',
  Wallet: 'Wallet',
  Profile: 'Profile',
  Assistant: 'Assistant',
  Favorites: 'Favorites',
  MonthlyHistory: 'Monthly History',
  ActiveFacilityHours: 'Active Facility Hours',
};

const hiddenRoutes = [
  'Assistant',
  'Favorites',
  'MonthlyHistory',
  'ActiveFacilityHours',
];
function AnimatedTabItem({
  route,
  navigation,
  focused,
  label,
  accessibilityLabel,
  activeIcon,
  inactiveIcon,
  activeColor,
  activeLabelColor,
  inactiveColor,
  popupVisible,
}: {
  route: BottomTabBarProps['state']['routes'][number];
  navigation: BottomTabBarProps['navigation'];
  focused: boolean;
  label: string;
  accessibilityLabel: string;
  activeIcon: IconName;
  inactiveIcon: IconName;
  activeColor: string;
  activeLabelColor: string;
  inactiveColor: string;
  popupVisible: boolean;
}) {
  const labelOpacity = React.useRef(new Animated.Value(focused ? 1 : 0.68)).current;
  const iconPopProgress = React.useRef(new Animated.Value(0)).current;
  const iconScale = iconPopProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.18],
  });
  const iconLift = iconPopProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -14],
  });
  const labelScale = iconPopProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.06],
  });
  const labelLift = iconPopProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -4],
  });

  React.useEffect(() => {
    Animated.timing(labelOpacity, {
      toValue: focused ? 1 : 0.68,
      duration: 160,
      useNativeDriver: true,
    }).start();
  }, [focused, labelOpacity]);

  React.useEffect(() => {
    iconPopProgress.stopAnimation();

    if (!focused || !popupVisible) {
      iconPopProgress.setValue(0);
      return;
    }

    const animation = Animated.spring(iconPopProgress, {
      toValue: 1,
      damping: 18,
      stiffness: 180,
      mass: 0.9,
      useNativeDriver: true,
    });
    animation.start();

    return () => animation.stop();
  }, [focused, iconPopProgress, popupVisible]);

  const onPress = () => {
    const event = navigation.emit({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });

    if (!focused && !event.defaultPrevented) {
      navigation.navigate(route.name, route.params);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onLongPress={() =>
        navigation.emit({ type: 'tabLongPress', target: route.key })
      }
      style={[styles.tabItem, focused && styles.tabItemFocused]}
      android_ripple={{ color: `${activeColor}18`, borderless: true }}
    >
      <Animated.View
        style={[
          styles.tabIcon,
          focused && styles.tabIconFocused,
          {
            transform: [
              { scale: focused ? iconScale : 1 },
              { translateY: focused ? iconLift : 0 },
            ],
          },
        ]}
      >
        <MaterialCommunityIcons
          name={focused ? activeIcon : inactiveIcon}
          size={20}
          color={focused ? activeColor : inactiveColor}
        />
      </Animated.View>
      <Animated.Text
        numberOfLines={1}
        style={[
          styles.tabLabel,
          {
            color: focused ? activeLabelColor : inactiveColor,
            opacity: labelOpacity,
            transform: [
              { scale: focused ? labelScale : 1 },
              { translateY: focused ? labelLift : 0 },
            ],
          },
        ]}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

function AnimatedTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const colors = theme.colors;
  const currentRoute = state.routes[state.index];
  const [barWidth, setBarWidth] = React.useState(0);
  const [popupVisible, setPopupVisible] = React.useState(false);
  const sliderPosition = React.useRef(new Animated.Value(0)).current;
  const popProgress = React.useRef(new Animated.Value(0)).current;
  const hasPositionedSlider = React.useRef(false);
  const previousRouteKey = React.useRef(currentRoute.key);
  const sliderVisible = React.useRef(false);
  const hideTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const sliderGradientColors: [string, string, string] = isDark
    ? ['#48B7FF', '#4778F5', '#705BFF']
    : ['#3567FF', '#5966F4', '#3E9BFF'];
  const visibleRoutes = state.routes.filter(
    (route) => !hiddenRoutes.includes(route.name)
  );
  const activeIndex = visibleRoutes.findIndex(
    (route) => route.key === currentRoute.key
  );
  const itemWidth = barWidth / visibleRoutes.length;

  React.useEffect(() => {
    if (itemWidth <= 0 || activeIndex < 0) return;

    const targetPosition = activeIndex * itemWidth + (itemWidth - 50) / 2;

    if (!hasPositionedSlider.current) {
      sliderPosition.setValue(targetPosition);
      hasPositionedSlider.current = true;
      previousRouteKey.current = currentRoute.key;
      return;
    }

    if (previousRouteKey.current === currentRoute.key) {
      sliderPosition.setValue(targetPosition);
      return;
    }

    previousRouteKey.current = currentRoute.key;
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (!sliderVisible.current) popProgress.setValue(0);
    sliderVisible.current = true;

    Animated.parallel([
      Animated.spring(sliderPosition, {
        toValue: targetPosition,
        damping: 24,
        stiffness: 190,
        mass: 0.9,
        useNativeDriver: true,
      }),
      Animated.spring(popProgress, {
        toValue: 1,
        damping: 13,
        stiffness: 220,
        mass: 0.7,
        useNativeDriver: true,
      }),
    ]).start();

    hideTimer.current = setTimeout(() => {
      Animated.timing(popProgress, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (finished) {
          sliderVisible.current = false;
          setPopupVisible(false);
        }
      });
    }, 1500);
    setPopupVisible(true);
  }, [activeIndex, currentRoute.key, itemWidth, popProgress, sliderPosition]);

  React.useEffect(
    () => () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    },
    []
  );

  if (activeIndex < 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.tabBarOuter,
        { paddingBottom: insets.bottom + 24 },
      ]}
    >
      <View
        style={[
          styles.tabBar,
          {
            backgroundColor: isDark
              ? 'rgba(20, 36, 56, 0.65)'
              : 'rgba(255, 255, 255, 0.65)',
            borderColor: isDark
              ? 'rgba(144, 177, 207, 0.34)'
              : 'rgba(255, 255, 255, 0.96)',
          },
        ]}
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activeSlider,
            {
              shadowColor: isDark ? '#48AFFF' : '#426CF5',
              opacity: popProgress,
              transform: [{ translateX: sliderPosition }],
            },
          ]}
        >
          <LinearGradient
            colors={sliderGradientColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.activeSliderGradient}
          />
        </Animated.View>
        {visibleRoutes.map((route) => {
          const options = descriptors[route.key].options;
          const label =
            (typeof options.tabBarLabel === 'string'
              ? options.tabBarLabel
              : undefined) ??
            options.title ??
            tabLabels[route.name as keyof MainTabParamList] ??
            route.name;
          const accessibilityLabel = options.tabBarAccessibilityLabel ?? label;
          const icons =
            tabIcons[route.name as keyof MainTabParamList] ?? {
              active: 'help-circle' as IconName,
              inactive: 'help-circle-outline' as IconName,
            };

          return (
            <AnimatedTabItem
              key={route.key}
              route={route}
              navigation={navigation}
              focused={route.key === currentRoute.key}
              label={label}
              accessibilityLabel={accessibilityLabel}
              activeIcon={icons.active}
              inactiveIcon={icons.inactive}
              activeColor="#0B1725"
              activeLabelColor={colors.primaryDark}
              inactiveColor={colors.textSecondary}
              popupVisible={popupVisible}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function MainTabNavigator() {
  return (
    <Tab.Navigator
      backBehavior="history"
      tabBar={(props) => <AnimatedTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        animation: 'fade',
        transitionSpec: {
          animation: 'timing',
          config: { duration: 220 },
        },
        tabBarLabel: tabLabels[route.name],
        ...(hiddenRoutes.includes(route.name)
          ? { tabBarButton: () => null }
          : {}),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Explore" component={ExploreScreen} />
      <Tab.Screen
        name="Favorites"
        component={FavoriteFacilitiesScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="Scan"
        component={ActivePassScreen}
        options={{
          tabBarAccessibilityLabel: 'Scan a facility QR code',
          tabBarLabel: 'Scan',
        }}
      />
      <Tab.Screen
        name="Wallet"
        component={WalletNavigator}
        listeners={({ navigation }) => ({
          tabPress: (event) => {
            event.preventDefault();
            navigation.navigate('Wallet', {
              screen: 'WalletHome',
              initial: false,
            });
          },
        })}
      />
      <Tab.Screen name="Profile" component={ProfileNavigator} />
      <Tab.Screen
        name="Assistant"
        component={AssistantScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="MonthlyHistory"
        component={MonthlyHistoryScreen}
        options={{ tabBarButton: () => null }}
      />
      <Tab.Screen
        name="ActiveFacilityHours"
        component={ActiveFacilityHoursScreen}
        options={{ tabBarButton: () => null }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBarOuter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    paddingHorizontal: 18,
    paddingTop: 0,
    backgroundColor: 'transparent',
  },
  tabBar: {
    height: 58,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'visible',
    shadowOpacity: 0,
    elevation: 0,
  },
  activeSlider: {
    position: 'absolute',
    top: -17,
    left: 0,
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.72)',
    shadowOpacity: 0.34,
    shadowRadius: 11,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
    zIndex: 1,
  },
  activeSliderGradient: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 25,
  },
  tabItem: {
    flex: 1,
    minWidth: 0,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabItemFocused: {
    zIndex: 2,
  },
  tabIcon: {
    width: '100%',
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconFocused: {
    zIndex: 3,
    elevation: 11,
  },
  tabLabel: {
    width: '100%',
    maxWidth: '100%',
    fontSize: 9,
    lineHeight: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
});
