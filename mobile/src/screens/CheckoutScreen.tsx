import React, { useMemo, useState } from 'react';
import { View, Pressable, ScrollView, Modal, TextInput, ActivityIndicator } from 'react-native';
import { Check, MapPin, Plus, CreditCard, Banknote, ShieldCheck, Lock, X, CheckCircle2 } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { Address } from '../types';
import { AppText, Badge, Button, Card, Row } from '../components/ui';
import { fonts, radius, shadow, spacing } from '../theme';
import { inr } from '../lib/format';

const DEMO_ADDRESS: Address = {
  label: 'Home',
  line1: '402, Lotus Residency, Baner Road',
  line2: 'Near Balewadi Stadium',
  city: 'Pune',
  state: 'Maharashtra',
  pincode: '411045',
  phone: '+91 98220 41577',
  lat: 18.5679,
  lng: 73.7796,
};

export default function CheckoutScreen({ navigation }: any) {
  const {
    theme, token, cart, subtotal, shipping, discount, total, referral, user, addresses,
    saveAddress, clearCart, toast, refreshNotifications,
  } = useApp();
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState(0);
  const [method, setMethod] = useState<'cod' | 'razorpay'>('razorpay');
  const [placing, setPlacing] = useState(false);
  const [sheet, setSheet] = useState<null | { orderId: string; razorpayOrderId: string; amount: number; number: string }>(null);
  const [payTab, setPayTab] = useState<'upi' | 'card'>('upi');
  const [upi, setUpi] = useState('rohit@okhdfcbank');
  const [paying, setPaying] = useState(false);
  const [success, setSuccess] = useState<{ number: string; total: number; id: string } | null>(null);

  const address = addresses[selected];
  const items = useMemo(() => cart.map((l) => ({ productId: l.product.id, qty: l.qty })), [cart]);

  const placeOrder = async () => {
    if (!address) {
      toast('Add a delivery address first.', 'error');
      return;
    }
    setPlacing(true);
    try {
      const res = await api<{ order: any }>('/orders', {
        method: 'POST',
        token,
        body: { items, address, paymentMethod: method, referral: referral || undefined },
      });
      if (method === 'cod') {
        await finish(res.order);
      } else {
        const pay = await api<{ razorpayOrderId: string; amount: number }>('/payments/razorpay/order', {
          method: 'POST', token, body: { orderId: res.order.id },
        });
        setSheet({ orderId: res.order.id, razorpayOrderId: pay.razorpayOrderId, amount: pay.amount, number: res.order.number });
      }
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPlacing(false);
    }
  };

  const finish = async (order: any) => {
    clearCart();
    refreshNotifications();
    setSuccess({ number: order.number, total: order.total, id: order.id });
    setSheet(null);
  };

  const payNow = async () => {
    if (!sheet) return;
    setPaying(true);
    try {
      const verify = await api<{ paymentId: string }>('/payments/razorpay/verify', {
        method: 'POST',
        token,
        body: {
          orderId: sheet.orderId,
          razorpayOrderId: sheet.razorpayOrderId,
          razorpayPaymentId: `pay_TEST${Date.now().toString().slice(-8)}`,
          razorpaySignature: 'test_signature',
        },
      });
      await finish({
        id: sheet.orderId,
        number: sheet.number,
        total: sheet.amount / 100,
      });
      toast('Payment successful (test mode).', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPaying(false);
    }
  };

  if (success) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 30, paddingHorizontal: 24 }}>
        <View style={{ alignItems: 'center', marginTop: 40 }}>
          <View style={{
            width: 88, height: 88, borderRadius: 44, backgroundColor: theme.successSoft,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <CheckCircle2 size={42} color={theme.success} strokeWidth={1.6} />
          </View>
          <AppText variant="h1" style={{ marginTop: 20 }}>Order placed.</AppText>
          <AppText variant="body" color={theme.muted} center style={{ marginTop: 6, maxWidth: 280 }}>
            {success.number} is confirmed. We will call before the installation visit.
          </AppText>
          <Card style={{ marginTop: 22, width: '100%', padding: 16 }}>
            <Row justify="space-between">
              <AppText variant="small" color={theme.muted}>Order</AppText>
              <AppText variant="small" style={{ fontFamily: fonts.sansSemi }}>{success.number}</AppText>
            </Row>
            <Row justify="space-between" style={{ marginTop: 8 }}>
              <AppText variant="small" color={theme.muted}>Amount</AppText>
              <AppText variant="small" style={{ fontFamily: fonts.sansSemi }}>{inr(success.total)}</AppText>
            </Row>
            <Row justify="space-between" style={{ marginTop: 8 }}>
              <AppText variant="small" color={theme.muted}>Payment</AppText>
              <Badge label={method === 'razorpay' ? 'Paid · test mode' : 'Cash on delivery'} tone={method === 'razorpay' ? 'success' : 'warning'} />
            </Row>
          </Card>
          <Button label="Track this order" onPress={() => navigation.replace('OrderDetail', { id: success.id })} style={{ marginTop: 18, width: '100%' }} />
          <Pressable onPress={() => navigation.navigate('Tabs', { screen: 'Home' })} style={{ marginTop: 14, paddingVertical: 8 }}>
            <AppText variant="small" color={theme.muted}>Back to home</AppText>
          </Pressable>
        </View>
      </View>
    );
  }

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
          <AppText variant="label" color={theme.muted}>Step 2 of 2</AppText>
          <AppText variant="h2">Checkout</AppText>
        </View>
        <View style={{ width: 38 }} />
      </Row>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 150 }} showsVerticalScrollIndicator={false}>
        <Row justify="space-between" style={{ marginTop: 6 }}>
          <AppText variant="h3">Deliver to</AppText>
          <Pressable onPress={() => navigation.navigate('AddressForm')}>
            <Row gap={3}>
              <Plus size={13} color={theme.copper} />
              <AppText variant="small" color={theme.copper} style={{ fontFamily: fonts.sansSemi, fontSize: 11.5 }}>New address</AppText>
            </Row>
          </Pressable>
        </Row>

        {addresses.length === 0 ? (
          <Card style={{ marginTop: 10, padding: 18 }}>
            <View style={{ alignItems: 'center', gap: 8 }}>
              <MapPin size={22} color={theme.copper} />
              <AppText variant="h3" style={{ fontSize: 14 }}>No delivery address yet</AppText>
              <AppText variant="small" color={theme.muted} center style={{ fontSize: 11.5 }}>
                Pin it on the map, and we will fill the street and pin code for you.
              </AppText>
              <Row gap={8} style={{ marginTop: 6 }}>
                <Button label="Add address" size="sm" onPress={() => navigation.navigate('AddressForm')} />
                <Button
                  label="Use demo address"
                  size="sm"
                  variant="outline"
                  onPress={() => { saveAddress(DEMO_ADDRESS); setSelected(0); }}
                />
              </Row>
            </View>
          </Card>
        ) : (
          <View style={{ gap: 8, marginTop: 10 }}>
            {addresses.map((a, i) => (
              <Pressable
                key={`${a.pincode}-${i}`}
                onPress={() => setSelected(i)}
                style={{
                  flexDirection: 'row', gap: 10, padding: 13, borderRadius: radius.md,
                  backgroundColor: theme.surface, borderWidth: 1.5,
                  borderColor: selected === i ? theme.copper : theme.line,
                }}
              >
                <View style={{
                  width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, marginTop: 1,
                  borderColor: selected === i ? theme.copper : theme.line, alignItems: 'center', justifyContent: 'center',
                }}>
                  {selected === i ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: theme.copper }} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Row gap={6}>
                    <AppText variant="h3" style={{ fontSize: 12.5 }}>{a.label || 'Address'}</AppText>
                    <AppText style={{ fontSize: 9.5, color: theme.muted, fontFamily: fonts.sans }}>{a.phone}</AppText>
                  </Row>
                  <AppText style={{ fontSize: 11.5, color: theme.muted, fontFamily: fonts.sans, marginTop: 2 }}>
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city} {a.pincode}
                  </AppText>
                </View>
              </Pressable>
            ))}
          </View>
        )}

        <AppText variant="h3" style={{ marginTop: 22, marginBottom: 10 }}>Payment</AppText>
        {[
          { id: 'razorpay' as const, icon: <CreditCard size={17} color={theme.copper} />, title: 'Pay online', sub: 'UPI, cards, netbanking · Razorpay test mode' },
          { id: 'cod' as const, icon: <Banknote size={17} color={theme.copper} />, title: 'Cash on delivery', sub: 'Pay the technician when it arrives' },
        ].map((m) => (
          <Pressable
            key={m.id}
            onPress={() => setMethod(m.id)}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13, marginBottom: 8,
              borderRadius: radius.md, backgroundColor: theme.surface, borderWidth: 1.5,
              borderColor: method === m.id ? theme.copper : theme.line,
            }}
          >
            <View style={{
              width: 34, height: 34, borderRadius: 10, backgroundColor: theme.copperSoft,
              alignItems: 'center', justifyContent: 'center',
            }}>{m.icon}</View>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" style={{ fontSize: 13 }}>{m.title}</AppText>
              <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans }}>{m.sub}</AppText>
            </View>
            {method === m.id ? <Check size={16} color={theme.copper} /> : null}
          </Pressable>
        ))}

        <Card style={{ marginTop: 16, padding: 16 }}>
          <AppText variant="h3" style={{ fontSize: 13 }}>Order total</AppText>
          {cart.map((l) => (
            <Row key={l.product.id} justify="space-between" style={{ marginTop: 8 }}>
              <AppText style={{ fontSize: 11.5, color: theme.muted, fontFamily: fonts.sans, flex: 1 }} numberOfLines={1}>
                {l.product.name} × {l.qty}
              </AppText>
              <AppText style={{ fontSize: 11.5, fontFamily: fonts.sansMedium }}>{inr(l.product.price * l.qty)}</AppText>
            </Row>
          ))}
          <View style={{ height: 1, backgroundColor: theme.line, marginVertical: 10 }} />
          <Row justify="space-between"><AppText variant="small" color={theme.muted}>Subtotal</AppText><AppText variant="small">{inr(subtotal)}</AppText></Row>
          {discount ? <Row justify="space-between" style={{ marginTop: 6 }}><AppText variant="small" color={theme.muted}>Referral</AppText><AppText variant="small" color={theme.success}>− {inr(discount)}</AppText></Row> : null}
          <Row justify="space-between" style={{ marginTop: 6 }}><AppText variant="small" color={theme.muted}>Shipping</AppText><AppText variant="small">{shipping ? inr(shipping) : 'Free'}</AppText></Row>
          <View style={{ height: 1, backgroundColor: theme.line, marginVertical: 10 }} />
          <Row justify="space-between"><AppText variant="h3" style={{ fontSize: 14 }}>Payable</AppText><AppText variant="price" style={{ fontSize: 18 }}>{inr(total)}</AppText></Row>
        </Card>

        <Row gap={6} style={{ marginTop: 14, justifyContent: 'center' }}>
          <ShieldCheck size={13} color={theme.success} />
          <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans }}>
            Secured by Razorpay · 256-bit encryption · test mode
          </AppText>
        </Row>
      </ScrollView>

      <View style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.tabBar,
        borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: spacing.lg,
        paddingTop: 12, paddingBottom: insets.bottom + 12,
      }}>
        <Button
          label={method === 'razorpay' ? `Pay ${inr(total)} securely` : `Place order · ${inr(total)}`}
          onPress={placeOrder}
          loading={placing}
          disabled={!cart.length}
        />
      </View>

      <Modal visible={!!sheet} transparent animationType="fade" onRequestClose={() => setSheet(null)}>
        <View style={{ flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end' }}>
          <View style={{
            backgroundColor: theme.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 20,
            paddingBottom: insets.bottom + 20,
          }}>
            <Row justify="space-between">
              <View>
                <AppText variant="label" color={theme.muted}>Razorpay · test mode</AppText>
                <AppText variant="h2" style={{ marginTop: 2 }}>{sheet ? inr(sheet.amount / 100) : ''}</AppText>
              </View>
              <Pressable onPress={() => setSheet(null)} style={{
                width: 34, height: 34, borderRadius: 17, backgroundColor: theme.surfaceMuted,
                alignItems: 'center', justifyContent: 'center',
              }}>
                <X size={16} color={theme.ink} />
              </Pressable>
            </Row>

            <Row gap={8} style={{ marginTop: 16 }}>
              {(['upi', 'card'] as const).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => setPayTab(t)}
                  style={{
                    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
                    backgroundColor: payTab === t ? theme.ink : theme.surfaceMuted,
                  }}
                >
                  <AppText style={{
                    fontFamily: fonts.sansSemi, fontSize: 11.5,
                    color: payTab === t ? theme.bg : theme.inkSoft,
                  }}>{t === 'upi' ? 'UPI' : 'Card'}</AppText>
                </Pressable>
              ))}
            </Row>

            {payTab === 'upi' ? (
              <View style={{ marginTop: 14 }}>
                <AppText variant="label" color={theme.muted}>UPI ID</AppText>
                <View style={{
                  flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6, height: 48,
                  borderWidth: 1, borderColor: theme.line, borderRadius: 12, paddingHorizontal: 12,
                  backgroundColor: theme.surface,
                }}>
                  <AppText style={{ fontSize: 13, color: theme.muted, fontFamily: fonts.sans }}>@</AppText>
                  <TextInput
                    value={upi}
                    onChangeText={setUpi}
                    style={{ flex: 1, fontFamily: fonts.sans, fontSize: 13.5, color: theme.ink }}
                    autoCapitalize="none"
                  />
                </View>
                <Row gap={6} style={{ marginTop: 8 }}>
                  <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: theme.success }} />
                  <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans }}>
                    Demo payment — no money is debited.
                  </AppText>
                </Row>
              </View>
            ) : (
              <View style={{ marginTop: 14, gap: 10 }}>
                <TextInput
                  placeholder="4111 1111 1111 1111"
                  placeholderTextColor={theme.muted}
                  style={{
                    height: 46, borderWidth: 1, borderColor: theme.line, borderRadius: 12, paddingHorizontal: 12,
                    fontFamily: fonts.sans, color: theme.ink, backgroundColor: theme.surface, fontSize: 13,
                  }}
                />
                <Row gap={10}>
                  <TextInput
                    placeholder="MM / YY"
                    placeholderTextColor={theme.muted}
                    style={{
                      flex: 1, height: 46, borderWidth: 1, borderColor: theme.line, borderRadius: 12,
                      paddingHorizontal: 12, fontFamily: fonts.sans, color: theme.ink, backgroundColor: theme.surface, fontSize: 13,
                    }}
                  />
                  <TextInput
                    placeholder="CVV"
                    placeholderTextColor={theme.muted}
                    secureTextEntry
                    style={{
                      width: 90, height: 46, borderWidth: 1, borderColor: theme.line, borderRadius: 12,
                      paddingHorizontal: 12, fontFamily: fonts.sans, color: theme.ink, backgroundColor: theme.surface, fontSize: 13,
                    }}
                  />
                </Row>
              </View>
            )}

            <Button label={paying ? 'Processing…' : `Pay ${sheet ? inr(sheet.amount / 100) : ''}`} onPress={payNow} loading={paying} style={{ marginTop: 18 }} icon={<Lock size={14} color="#fff" />} />
            <Row gap={5} justify="center" style={{ marginTop: 10 }}>
              <Lock size={10} color={theme.muted} />
              <AppText style={{ fontSize: 9.5, color: theme.muted, fontFamily: fonts.sans }}>
                PCI-DSS compliant · AquaNest never stores your card
              </AppText>
            </Row>
          </View>
        </View>
      </Modal>
    </View>
  );
}
