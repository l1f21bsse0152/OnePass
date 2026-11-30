import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { MaterialCommunityIcons } from '../components/ModernIcon';

import { useTheme } from '../context/ThemeContext';
import ScreenTexture from '../components/ScreenTexture';
import tileDepth from '../theme/tileDepth';
import type { RootStackParamList } from '../navigation/RootStackParamList';

type NotificationsNavigation = NativeStackNavigationProp<
  RootStackParamList,
  'Notifications'
>;
type NotificationCategory = 'All' | 'Facilities' | 'Passes' | 'Wallet';

interface SampleNotification {
  id: string;
  category: Exclude<NotificationCategory, 'All'>;
  title: string;
  message: string;
  time: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  tone: 'warning' | 'success' | 'info';
}

const categories: NotificationCategory[] = [
  'All',
  'Facilities',
  'Passes',
  'Wallet',
];

const sampleNotifications: SampleNotification[] = [
  {
    id: 'facility-closure',
    category: 'Facilities',
    title: 'Harbor Point Fitness is temporarily closed',
    message:
      'Sample closure notice: access is unavailable today while the facility completes maintenance.',
    time: 'Today · 9:40 AM',
    icon: 'store-alert-outline',
    tone: 'warning',
  },
  {
    id: 'facility-maintenance',
    category: 'Facilities',
    title: 'Planned maintenance at Greenway Wellness',
    message:
      'Sample service update: the pool area will be unavailable Sunday from 9:00 AM to noon.',
    time: 'Yesterday · 4:15 PM',
    icon: 'wrench-clock-outline',
    tone: 'info',
  },
  {
    id: 'pass-update',
    category: 'Passes',
    title: 'A new space joined OnePass',
    message:
      'Sample pass update: explore new studios and workspaces available to members.',
    time: 'Nov 23 · 11:20 AM',
    icon: 'ticket-confirmation-outline',
    tone: 'success',
  },
  {
    id: 'wallet-update',
    category: 'Wallet',
    title: 'Wallet activity at a glance',
    message:
      'Sample wallet update: review recent points activity and your available balance.',
    time: 'Nov 22 · 8:05 AM',
    icon: 'wallet-outline',
    tone: 'info',
  },
];

export default function NotificationsScreen() {
  const navigation = useNavigation<NotificationsNavigation>();
  const { theme } = useTheme();
  const c = theme.colors;
  const [selectedCategory, setSelectedCategory] =
    useState<NotificationCategory>('All');
  const [readIds, setReadIds] = useState<string[]>([]);
  const unreadCount = sampleNotifications.filter(
    (item) => !readIds.includes(item.id)
  ).length;
  const visibleNotifications = useMemo(
    () =>
      sampleNotifications.filter(
        (item) =>
          selectedCategory === 'All' || item.category === selectedCategory
      ),
    [selectedCategory]
  );

  const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: c.background },
    content: {
      paddingHorizontal: 18,
      paddingTop: 12,
      paddingBottom: 32,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 13,
      marginBottom: 20,
    },
    backButton: {
      width: 42,
      height: 42,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    headerCopy: { flex: 1 },
    eyebrow: {
      color: c.primaryDark,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 1.4,
    },
    title: {
      color: c.text,
      fontSize: 23,
      lineHeight: 29,
      fontWeight: '900',
      marginTop: 2,
    },
    countPill: {
      minWidth: 36,
      height: 36,
      paddingHorizontal: 9,
      borderRadius: 18,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.primarySoft,
    },
    countText: { color: c.primaryDark, fontSize: 12, fontWeight: '900' },
    summaryCard: {
      overflow: 'hidden',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      padding: 17,
      borderRadius: 22,
      backgroundColor: c.primaryAction,
      marginBottom: 16,
      ...tileDepth,
    },
    summaryIcon: {
      width: 48,
      height: 48,
      borderRadius: 17,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: 'rgba(255,255,255,0.18)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.18)',
    },
    summaryCopy: { flex: 1 },
    summaryTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
    summaryText: {
      color: 'rgba(255,255,255,0.82)',
      fontSize: 11,
      lineHeight: 16,
      marginTop: 4,
    },
    previewBanner: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 9,
      padding: 12,
      borderRadius: 14,
      backgroundColor: c.surfaceSecondary,
      borderWidth: 1,
      borderColor: c.border,
      marginBottom: 18,
    },
    previewText: {
      flex: 1,
      color: c.textSecondary,
      fontSize: 11,
      lineHeight: 16,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 11,
    },
    sectionTitle: { color: c.text, fontSize: 17, fontWeight: '900' },
    markRead: {
      color: c.primaryDark,
      fontSize: 11,
      fontWeight: '800',
    },
    filters: { gap: 8, paddingBottom: 15 },
    filter: {
      paddingHorizontal: 13,
      paddingVertical: 8,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: c.border,
      backgroundColor: c.surface,
    },
    filterSelected: {
      backgroundColor: c.primaryAction,
      borderColor: c.primaryAction,
    },
    filterText: { color: c.textSecondary, fontSize: 11, fontWeight: '700' },
    filterTextSelected: { color: c.onPrimaryAction },
    notificationCard: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 12,
      padding: 14,
      marginBottom: 10,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...tileDepth,
    },
    notificationIcon: {
      width: 42,
      height: 42,
      borderRadius: 15,
      alignItems: 'center',
      justifyContent: 'center',
    },
    notificationCopy: { flex: 1 },
    notificationMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      marginBottom: 5,
    },
    categoryLabel: {
      color: c.primaryDark,
      fontSize: 9,
      fontWeight: '900',
      letterSpacing: 0.8,
      textTransform: 'uppercase',
    },
    sampleLabel: {
      color: c.textSecondary,
      fontSize: 8,
      fontWeight: '900',
      letterSpacing: 0.6,
    },
    notificationTitle: {
      color: c.text,
      fontSize: 13,
      lineHeight: 18,
      fontWeight: '800',
    },
    notificationMessage: {
      color: c.textSecondary,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 4,
    },
    notificationTime: {
      color: c.textSecondary,
      fontSize: 10,
      marginTop: 8,
    },
    unreadDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: c.primary,
      marginTop: 5,
    },
    emptyState: {
      alignItems: 'center',
      padding: 28,
      borderRadius: 18,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
    },
    emptyText: {
      color: c.textSecondary,
      textAlign: 'center',
      fontSize: 12,
      lineHeight: 18,
      marginTop: 10,
    },
  });

  const toneStyles = {
    warning: {
      backgroundColor: c.warning + '20',
      color: c.warning,
    },
    success: {
      backgroundColor: c.successSoft,
      color: c.success,
    },
    info: {
      backgroundColor: c.primarySoft,
      color: c.primaryDark,
    },
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScreenTexture color={c.primary} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Pressable
            onPress={() => navigation.goBack()}
            style={styles.backButton}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <MaterialCommunityIcons
              name="arrow-left"
              size={20}
              color={c.primaryDark}
            />
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>ONEPASS UPDATES</Text>
            <Text style={styles.title}>Notifications</Text>
          </View>
          <View style={styles.countPill}>
            <Text style={styles.countText}>{unreadCount}</Text>
          </View>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <MaterialCommunityIcons
              name="bell-badge-outline"
              size={25}
              color="#FFFFFF"
            />
          </View>
          <View style={styles.summaryCopy}>
            <Text style={styles.summaryTitle}>
              {unreadCount ? `${unreadCount} updates to explore` : 'All caught up'}
            </Text>
            <Text style={styles.summaryText}>
              Facility, pass, and wallet updates in one place.
            </Text>
          </View>
        </View>

        <View style={styles.previewBanner}>
          <MaterialCommunityIcons
            name="information-outline"
            size={17}
            color={c.primaryDark}
          />
          <Text style={styles.previewText}>
            These are sample notices to preview the inbox. Live facility and push
            notifications are not connected yet.
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent updates</Text>
          <Pressable
            onPress={() =>
              setReadIds(sampleNotifications.map((notification) => notification.id))
            }
            accessibilityRole="button"
          >
            <Text style={styles.markRead}>Mark all read</Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filters}
        >
          {categories.map((category) => {
            const selected = category === selectedCategory;
            return (
              <Pressable
                key={category}
                style={[styles.filter, selected && styles.filterSelected]}
                onPress={() => setSelectedCategory(category)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text
                  style={[
                    styles.filterText,
                    selected && styles.filterTextSelected,
                  ]}
                >
                  {category}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {visibleNotifications.length ? (
          visibleNotifications.map((notification) => {
            const read = readIds.includes(notification.id);
            const tone = toneStyles[notification.tone];
            return (
              <Pressable
                key={notification.id}
                style={[
                  styles.notificationCard,
                  !read && { borderColor: c.primary + '70' },
                ]}
                onPress={() =>
                  setReadIds((current) =>
                    read
                      ? current.filter((id) => id !== notification.id)
                      : [...current, notification.id]
                  )
                }
                accessibilityRole="button"
                accessibilityState={{ selected: read }}
                accessibilityLabel={`${notification.title}. ${read ? 'Read' : 'Unread'}`}
              >
                <View
                  style={[
                    styles.notificationIcon,
                    { backgroundColor: tone.backgroundColor },
                  ]}
                >
                  <MaterialCommunityIcons
                    name={notification.icon}
                    size={21}
                    color={tone.color}
                  />
                </View>
                <View style={styles.notificationCopy}>
                  <View style={styles.notificationMeta}>
                    <Text style={styles.categoryLabel}>
                      {notification.category}
                    </Text>
                    <Text style={styles.sampleLabel}>SAMPLE</Text>
                  </View>
                  <Text style={styles.notificationTitle}>
                    {notification.title}
                  </Text>
                  <Text style={styles.notificationMessage}>
                    {notification.message}
                  </Text>
                  <Text style={styles.notificationTime}>
                    {notification.time}
                  </Text>
                </View>
                {!read && <View style={styles.unreadDot} />}
              </Pressable>
            );
          })
        ) : (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons
              name="bell-sleep-outline"
              size={28}
              color={c.textSecondary}
            />
            <Text style={styles.emptyText}>
              No {selectedCategory.toLowerCase()} updates to show.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
