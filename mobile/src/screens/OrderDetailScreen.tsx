import React, { useCallback, useState } from 'react';
import { View, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { Check, MapPin, Wrench, X } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { Order } from '../types';
import { AppText, Badge, Button, Card, Row } from '../components/ui';
import { StatusPill } from '../components/ProductCard';
import { productImage } from '../assets/products';
import { fonts, radius, spacing } from '../theme';
import { inr, shortDate } from '../lib/format';

const FLOW = ['placed', 'confirmed', 'packed', 'shipped', 'delivered'];

export default function OrderDetailScreen({ navigation, route }: any) {
  const { theme, token, toast, refreshNotifications } = useApp();
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ order: Order }>(`/orders/${route.params.id}`, { token });
      setOrder(data.order);
    } catch (err: any) {
      toast(err.message, 'error');
    }
  }, [route.params.id, token, toast]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const cancel = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await api(`/orders/${order.id}/cancel`, { method: 'POST', token });
      toast('Order cancelled.', 'success');
      refreshNotifications();
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!order) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={theme.copper} />
      </View>
    );
  }

  const currentStep = FLOW.indexOf(order.status);
  const events = new Map((order.events || []).map((e) => [e.status, e]));

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <Row style={{ paddingHorizontal: spacing.lg, paddingVertical: 10 }}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{
            width: 38, height: 38, borderRadius: 19, backgroundColor: theme.surface,
            borderWidth: 1, borderColor: theme.line, alignItems: 'center', justifyContent: 'center',
          }}
        >
          <AppText style={{ fontSize: 18, marginTop: -2 }}>←</AppText>
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <AppText variant="label" color={theme.muted}>Order</AppText>
          <AppText variant="h3">{order.number}</AppText>
        </View>
        <View style={{ width: 38 }} />
      </Row>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <Card style={{ marginTop: 6, padding: 16 }}>
          <Row justify="space-between">
            <View>
              <AppText variant="h2">{order.status === 'cancelled' ? 'Cancelled' : order.status === 'delivered' ? 'Delivered' : 'On its way'}</AppText>
              <AppText variant="small" color={theme.muted} style={{ marginTop: 2 }}>
                Placed {shortDate(order.created_at)} · {order.payment_method === 'cod' ? 'COD' : 'Razorpay'} · {order.payment_status}
              </AppText>
            </View>
            <StatusPill status={order.status} />
          </Row>

          {order.status !== 'cancelled' ? (
            <View style={{ marginTop: 18 }}>
              {FLOW.map((step, i) => {
                const done = i <= currentStep;
                const active = i === currentStep;
                const event = events.get(step);
                return (
                  <View key={step} style={{ flexDirection: 'row', gap: 12 }}>
                    <View style={{ alignItems: 'center', width: 18 }}>
                      <View style={{
                        width: 18, height: 18, borderRadius: 9,
                        backgroundColor: done ? theme.copper : theme.surfaceMuted,
                        borderWidth: active ? 3 : 0, borderColor: theme.copperSoft,
                        alignItems: 'center', justifyContent: 'center',
                      }}>
                        {done && !active ? <Check size={10} color="#fff" strokeWidth={3} /> : null}
                      </View>
                      {i < FLOW.length - 1 ? (
                        <View style={{ width: 2, flex: 1, backgroundColor: i < currentStep ? theme.copper : theme.line, minHeight: 26 }} />
                      ) : null}
                    </View>
                    <View style={{ paddingBottom: 18 }}>
                      <AppText variant="small" style={{
                        fontFamily: done ? fonts.sansSemi : fonts.sans,
                        color: done ? theme.ink : theme.muted, fontSize: 12.5, textTransform: 'capitalize',
                      }}>
                        {step}
                      </AppText>
                      <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans }}>
                        {event ? shortDate(event.createdAt) : i === currentStep ? 'In progress' : 'Pending'}
                      </AppText>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </Card>

        <AppText variant="h3" style={{ marginTop: 20, marginBottom: 8 }}>Items</AppText>
        <View style={{ gap: 8 }}>
          {order.items.map((it) => (
            <Card key={it.productId} style={{ padding: 12 }}>
              <Row gap={12}>
                <Pressable
                  onPress={() => navigation.push('Product', { id: it.productId })}
                  style={{ width: 62, height: 62, borderRadius: 10, backgroundColor: theme.surfaceMuted, padding: 4 }}
                >
                  <Image source={productImage(it.photo)} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                </Pressable>
                <View style={{ flex: 1 }}>
                  <AppText variant="h3" style={{ fontSize: 12.5 }} numberOfLines={1}>{it.name}</AppText>
                  <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans }}>{it.subtitle}</AppText>
                  <Row justify="space-between" style={{ marginTop: 4 }}>
                    <AppText style={{ fontSize: 11, color: theme.muted, fontFamily: fonts.sans }}>Qty {it.qty}</AppText>
                    <AppText style={{ fontSize: 12, fontFamily: fonts.sansSemi }}>{inr(it.lineTotal)}</AppText>
                  </Row>
                </View>
              </Row>
              <Pressable
                onPress={() => navigation.navigate('ServiceNew', { productId: it.productId })}
                style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }}
              >
                <Wrench size={11} color={theme.copper} />
                <AppText style={{ fontSize: 10.5, color: theme.copper, fontFamily: fonts.sansSemi }}>Book service for this product</AppText>
              </Pressable>
            </Card>
          ))}
        </View>

        <AppText variant="h3" style={{ marginTop: 20, marginBottom: 8 }}>Delivery address</AppText>
        <Card style={{ padding: 14 }}>
          <Row gap={10} align="flex-start">
            <MapPin size={15} color={theme.copper} style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <AppText variant="small" style={{ fontFamily: fonts.sansSemi }}>{order.address.label || 'Delivery'}</AppText>
              <AppText variant="small" color={theme.muted} style={{ fontSize: 11.5, marginTop: 2, lineHeight: 17 }}>
                {order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ''}{'\n'}
                {order.address.city}, {order.address.state} {order.address.pincode}{'\n'}
                {order.address.phone}
              </AppText>
            </View>
          </Row>
        </Card>

        <Card style={{ marginTop: 12, padding: 14 }}>
          <Row justify="space-between"><AppText variant="small" color={theme.muted}>Subtotal</AppText><AppText variant="small">{inr(order.subtotal)}</AppText></Row>
          {order.discount ? (
            <Row justify="space-between" style={{ marginTop: 6 }}>
              <AppText variant="small" color={theme.muted}>Discount</AppText>
              <AppText variant="small" color={theme.success}>− {inr(order.discount)}</AppText>
            </Row>
          ) : null}
          <Row justify="space-between" style={{ marginTop: 6 }}>
            <AppText variant="small" color={theme.muted}>Shipping</AppText>
            <AppText variant="small">{order.shipping ? inr(order.shipping) : 'Free'}</AppText>
          </Row>
          <View style={{ height: 1, backgroundColor: theme.line, marginVertical: 10 }} />
          <Row justify="space-between">
            <AppText variant="h3" style={{ fontSize: 13.5 }}>Paid</AppText>
            <AppText variant="price" style={{ fontSize: 17 }}>{inr(order.total)}</AppText>
          </Row>
          <Badge
            label={order.payment_status === 'paid' ? 'Payment captured' : order.payment_status === 'due' ? 'Pay on delivery' : 'Payment pending'}
            tone={order.payment_status === 'paid' ? 'success' : 'warning'}
            style={{ marginTop: 8 }}
          />
        </Card>

        {['placed', 'confirmed'].includes(order.status) ? (
          <Button
            label="Cancel this order"
            variant="danger"
            onPress={cancel}
            loading={busy}
            style={{ marginTop: 16 }}
            icon={<X size={14} color={theme.danger} />}
          />
        ) : null}
        <AppText center style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans, marginTop: 16 }}>
          Need help with this order? Use the Service tab and pick “Order issue”.
        </AppText>
      </ScrollView>
    </View>
  );
}
