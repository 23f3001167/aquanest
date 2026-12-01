import React, { useCallback, useState } from 'react';
import { View, Pressable, ScrollView, RefreshControl } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { ClipboardList, ChevronRight } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { Order } from '../types';
import { AppText, Button, Card, EmptyState, Row } from '../components/ui';
import { StatusPill } from '../components/ProductCard';
import { productImage } from '../assets/products';
import { fonts, spacing } from '../theme';
import { inr, shortDate } from '../lib/format';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'In progress' },
  { id: 'done', label: 'Delivered' },
];

export default function OrdersScreen({ navigation }: any) {
  const { theme, token, user } = useApp();
  const insets = useSafeAreaInsets();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tab, setTab] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api<{ orders: Order[] }>('/orders', { token });
      setOrders(data.orders);
    } catch {
      /* keep */
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const list = orders.filter((o) => {
    if (tab === 'active') return !['delivered', 'cancelled'].includes(o.status);
    if (tab === 'done') return o.status === 'delivered';
    return true;
  });

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 4 }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppText variant="label" color={theme.muted}>{user?.role === 'dealer' ? 'Purchase history' : 'Your account'}</AppText>
        <AppText variant="h1" style={{ fontSize: 27 }}>Orders.</AppText>
        <View style={{ flexDirection: 'row', gap: 7, marginTop: 14 }}>
          {TABS.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              style={{
                paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
                backgroundColor: tab === t.id ? theme.ink : theme.surface,
                borderWidth: 1, borderColor: tab === t.id ? theme.ink : theme.line,
              }}
            >
              <AppText variant="small" color={tab === t.id ? theme.bg : theme.inkSoft} style={{ fontFamily: fonts.sansSemi, fontSize: 11.5 }}>
                {t.label}
              </AppText>
            </Pressable>
          ))}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: 16, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={theme.copper} />}
      >
        {!list.length ? (
          <EmptyState
            title="No orders here yet"
            body="Once you place an order it shows up here with live status and the service history for each product."
            icon={<ClipboardList size={26} color={theme.copper} />}
            action={<Button label="Start shopping" onPress={() => navigation.navigate('Tabs', { screen: 'Shop' })} />}
          />
        ) : (
          <View style={{ gap: 12 }}>
            {list.map((o) => (
              <Card key={o.id} onPress={() => navigation.navigate('OrderDetail', { id: o.id })} style={{ padding: 14 }}>
                <Row justify="space-between">
                  <View>
                    <AppText variant="h3" style={{ fontSize: 13.5 }}>{o.number}</AppText>
                    <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans, marginTop: 1 }}>
                      {shortDate(o.created_at)} · {o.items.reduce((n, i) => n + i.qty, 0)} item(s)
                    </AppText>
                  </View>
                  <StatusPill status={o.status} />
                </Row>
                <Row justify="space-between" style={{ marginTop: 12 }}>
                  <Row gap={-8}>
                    {o.items.slice(0, 3).map((it) => (
                      <View key={it.productId} style={{
                        width: 44, height: 44, borderRadius: 10, backgroundColor: theme.surfaceMuted,
                        borderWidth: 2, borderColor: theme.surface, overflow: 'hidden', padding: 3,
                      }}>
                        <Image source={productImage(it.photo)} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                      </View>
                    ))}
                    {o.items.length > 3 ? (
                      <View style={{
                        width: 44, height: 44, borderRadius: 10, backgroundColor: theme.bgAlt,
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        <AppText style={{ fontSize: 10.5, fontFamily: fonts.sansSemi, color: theme.inkSoft }}>+{o.items.length - 3}</AppText>
                      </View>
                    ) : null}
                  </Row>
                  <Row gap={6}>
                    <View style={{ alignItems: 'flex-end' }}>
                      <AppText variant="price" style={{ fontSize: 15 }}>{inr(o.total)}</AppText>
                      <AppText style={{ fontSize: 9, color: theme.muted, fontFamily: fonts.sans }}>
                        {o.payment_method === 'cod' ? 'Cash on delivery' : 'Paid online'}
                      </AppText>
                    </View>
                    <ChevronRight size={16} color={theme.muted} />
                  </Row>
                </Row>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}
