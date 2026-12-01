import React, { useCallback } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Bell, Package, Wrench, Store, CreditCard, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { AppText, EmptyState, Row } from '../components/ui';
import { fonts, spacing } from '../theme';
import { timeAgo } from '../lib/format';

const ICONS: Record<string, React.ReactNode> = {
  order: <Package size={15} color="#0E7C6B" />,
  service: <Wrench size={15} color="#0E7C6B" />,
  dealer: <Store size={15} color="#0E7C6B" />,
  payment: <CreditCard size={15} color="#0E7C6B" />,
};

export default function NotificationsScreen({ navigation }: any) {
  const { theme, notifications, unread, markAllRead, refreshNotifications } = useApp();
  const insets = useSafeAreaInsets();

  useFocusEffect(useCallback(() => { refreshNotifications(); }, [refreshNotifications]));

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <Row justify="space-between" style={{ paddingHorizontal: spacing.lg, paddingVertical: 10 }}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{
            width: 38, height: 38, borderRadius: 19, backgroundColor: theme.surface,
            borderWidth: 1, borderColor: theme.line, alignItems: 'center', justifyContent: 'center',
          }}
        >
          <AppText style={{ fontSize: 18, marginTop: -2 }}>←</AppText>
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <AppText variant="label" color={theme.muted}>Inbox</AppText>
          <AppText variant="h2">Notifications</AppText>
        </View>
        <Pressable onPress={markAllRead} hitSlop={8} style={{ width: 38, alignItems: 'flex-end' }}>
          {unread ? (
            <Row gap={4}>
              <Check size={12} color={theme.copper} />
              <AppText style={{ fontSize: 10, color: theme.copper, fontFamily: fonts.sansSemi }}>Read</AppText>
            </Row>
          ) : null}
        </Pressable>
      </Row>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
        {!notifications.length ? (
          <EmptyState title="No notifications" body="Order updates, service visits and dealer approvals land here." icon={<Bell size={24} color={theme.copper} />} />
        ) : (
          <View style={{ gap: 8, paddingTop: 8 }}>
            {notifications.map((n) => (
              <View
                key={n.id}
                style={{
                  flexDirection: 'row', gap: 12, padding: 14, borderRadius: 16,
                  backgroundColor: theme.surface, borderWidth: 1,
                  borderColor: n.read ? theme.line : theme.copperSoft,
                }}
              >
                <View style={{
                  width: 34, height: 34, borderRadius: 12, backgroundColor: theme.surfaceMuted,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  {ICONS[n.kind] || <Bell size={15} color={theme.copper} />}
                </View>
                <View style={{ flex: 1 }}>
                  <Row justify="space-between">
                    <AppText variant="h3" style={{ fontSize: 12.5, flex: 1 }} numberOfLines={1}>{n.title}</AppText>
                    <AppText style={{ fontSize: 9, color: theme.muted, fontFamily: fonts.sans }}>{timeAgo(n.created_at)}</AppText>
                  </Row>
                  <AppText style={{ fontSize: 11.5, color: theme.inkSoft, fontFamily: fonts.sans, marginTop: 3, lineHeight: 17 }}>
                    {n.body}
                  </AppText>
                </View>
                {!n.read ? (
                  <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: theme.copper, marginTop: 6 }} />
                ) : null}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
