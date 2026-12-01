import React, { useState } from 'react';
import { View, Pressable, ScrollView, TextInput } from 'react-native';
import { Image } from 'expo-image';
import { X, ShoppingBag, Gift, ArrowRight, Truck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { AppText, Badge, Button, Card, EmptyState, Row } from '../components/ui';
import { StatusPill } from '../components/ProductCard';
import { productImage } from '../assets/products';
import { fonts, radius, spacing } from '../theme';
import { inr } from '../lib/format';

export default function CartScreen({ navigation }: any) {
  const { theme, cart, cartCount, subtotal, shipping, discount, total, referral, applyReferral, setQty, removeFromCart, user, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState(referral);
  const isDealer = user?.role === 'dealer' && user?.dealerStatus === 'approved';
  const freeAt = isDealer ? 25000 : 4999;
  const remaining = Math.max(0, freeAt - (subtotal - discount));
  const progress = Math.min(1, (subtotal - discount) / freeAt);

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
          <AppText variant="label" color={theme.muted}>Step 1 of 2</AppText>
          <AppText variant="h2">Your bag</AppText>
        </View>
        <View style={{ width: 38 }} />
      </Row>

      {!cart.length ? (
        <EmptyState
          title="Your bag is empty"
          body="Add a purifier, a filter set or a spare — everything ships from our Pune warehouse."
          icon={<ShoppingBag size={26} color={theme.copper} />}
          action={<Button label="Browse the catalogue" onPress={() => navigation.navigate('Tabs', { screen: 'Shop' })} />}
        />
      ) : (
        <>
          <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 190 }} showsVerticalScrollIndicator={false}>
            <View style={{ backgroundColor: isDealer ? theme.forestSoft : theme.copperSoft, borderRadius: 14, padding: 12, marginBottom: 14 }}>
              <Row justify="space-between">
                <Row gap={7}>
                  <Truck size={14} color={isDealer ? theme.forest : theme.copperDark} />
                  <AppText variant="small" color={isDealer ? theme.forest : theme.copperDark} style={{ fontSize: 11.5 }}>
                    {remaining === 0 ? 'Free shipping unlocked' : `Add ${inr(remaining)} more for free shipping`}
                  </AppText>
                </Row>
                <AppText variant="small" color={isDealer ? theme.forest : theme.copperDark} style={{ fontSize: 11 }}>
                  {Math.round(progress * 100)}%
                </AppText>
              </Row>
              <View style={{ height: 4, backgroundColor: 'rgba(0,0,0,0.08)', borderRadius: 2, marginTop: 8 }}>
                <View style={{
                  height: 4, width: `${Math.max(6, progress * 100)}%`, borderRadius: 2,
                  backgroundColor: isDealer ? theme.forest : theme.copper,
                }} />
              </View>
            </View>

            <View style={{ gap: 10 }}>
              {cart.map((line) => (
                <Card key={line.product.id} style={{ padding: 12 }}>
                  <Row gap={12} align="flex-start">
                    <Pressable
                      onPress={() => navigation.navigate('Product', { id: line.product.id })}
                      style={{ width: 78, height: 78, borderRadius: 12, backgroundColor: theme.surfaceMuted, padding: 4 }}
                    >
                      <Image source={productImage(line.product.photo)} style={{ width: '100%', height: '100%' }} contentFit="contain" />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                      <Row justify="space-between" align="flex-start">
                        <View style={{ flex: 1, paddingRight: 8 }}>
                          <AppText variant="h3" style={{ fontSize: 13.5 }} numberOfLines={1}>{line.product.name}</AppText>
                          <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans }} numberOfLines={1}>
                            {line.product.subtitle}
                          </AppText>
                        </View>
                        <Pressable onPress={() => removeFromCart(line.product.id)} hitSlop={10}>
                          <X size={15} color={theme.muted} />
                        </Pressable>
                      </Row>
                      {isDealer ? (
                        <AppText style={{ fontSize: 9.5, color: theme.success, fontFamily: fonts.sans, marginTop: 3 }}>
                          Wholesale · min {line.product.moq} units
                        </AppText>
                      ) : null}
                      <Row justify="space-between" style={{ marginTop: 8 }}>
                        <View style={{
                          flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.bgAlt,
                          borderRadius: 999, paddingHorizontal: 10, height: 30,
                        }}>
                          <Pressable
                            onPress={() => setQty(line.product.id, line.qty - 1)}
                            disabled={line.qty <= (isDealer ? line.product.moq : 1)}
                            hitSlop={6}
                          >
                            <AppText style={{
                              fontSize: 15,
                              color: line.qty <= (isDealer ? line.product.moq : 1) ? theme.muted : theme.ink,
                            }}>−</AppText>
                          </Pressable>
                          <AppText style={{ fontFamily: fonts.sansSemi, fontSize: 12.5 }}>{line.qty}</AppText>
                          <Pressable onPress={() => setQty(line.product.id, Math.min(line.product.stock, line.qty + 1))} hitSlop={6}>
                            <AppText style={{ fontSize: 15 }}>+</AppText>
                          </Pressable>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <AppText variant="price" style={{ fontSize: 15 }}>{inr(line.product.price * line.qty)}</AppText>
                          {line.qty > 1 ? (
                            <AppText style={{ fontSize: 9.5, color: theme.muted, fontFamily: fonts.sans }}>
                              {inr(line.product.price)} each
                            </AppText>
                          ) : null}
                        </View>
                      </Row>
                    </View>
                  </Row>
                </Card>
              ))}
            </View>

            <Card style={{ marginTop: 14, padding: 14 }}>
              <Row gap={8}>
                <Gift size={16} color={theme.copper} />
                <AppText variant="h3" style={{ fontSize: 13 }}>Referral code</AppText>
              </Row>
              <AppText variant="small" color={theme.muted} style={{ fontSize: 11, marginTop: 3 }}>
                A friend’s code gives you 5% off, up to ₹750.
              </AppText>
              <Row gap={8} style={{ marginTop: 10 }}>
                <View style={{
                  flex: 1, height: 40, borderRadius: 10, borderWidth: 1, borderColor: theme.line,
                  paddingHorizontal: 10, justifyContent: 'center', backgroundColor: theme.bg,
                }}>
                  <TextInput
                    value={code}
                    onChangeText={(t) => setCode(t.toUpperCase())}
                    placeholder="ROHIT6734"
                    placeholderTextColor={theme.muted}
                    style={{ fontFamily: fonts.sans, fontSize: 12.5, color: theme.ink }}
                    autoCapitalize="characters"
                  />
                </View>
                <Pressable
                  onPress={() => {
                    if (code.length < 5) { toast('That code looks too short.', 'error'); return; }
                    applyReferral(code);
                    toast('Referral applied at checkout.', 'success');
                  }}
                  style={{ paddingHorizontal: 16, height: 40, borderRadius: 10, backgroundColor: theme.ink, justifyContent: 'center' }}
                >
                  <AppText style={{ color: theme.bg, fontFamily: fonts.sansSemi, fontSize: 12 }}>Apply</AppText>
                </Pressable>
              </Row>
            </Card>

            <Card style={{ marginTop: 14, padding: 16 }}>
              <AppText variant="h3" style={{ fontSize: 13 }}>Order summary</AppText>
              <SummaryRow label="Subtotal" value={inr(subtotal)} theme={theme} />
              {discount ? <SummaryRow label="Referral discount" value={`− ${inr(discount)}`} theme={theme} accent={theme.success} /> : null}
              <SummaryRow label="Shipping" value={shipping ? inr(shipping) : 'Free'} theme={theme} />
              <View style={{ height: 1, backgroundColor: theme.line, marginVertical: 10 }} />
              <Row justify="space-between">
                <AppText variant="h3" style={{ fontSize: 14 }}>Total</AppText>
                <AppText variant="price" style={{ fontSize: 18 }}>{inr(total)}</AppText>
              </Row>
              <AppText style={{ fontSize: 9.5, color: theme.muted, fontFamily: fonts.sans, marginTop: 4 }}>
                Inclusive of GST · {cartCount} item{cartCount > 1 ? 's' : ''}
              </AppText>
            </Card>
          </ScrollView>

          <View style={{
            position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.tabBar,
            borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: spacing.lg,
            paddingTop: 12, paddingBottom: insets.bottom + 12,
          }}>
            <Row justify="space-between" style={{ marginBottom: 10 }}>
              <AppText variant="small" color={theme.muted}>Payable</AppText>
              <AppText variant="price" style={{ fontSize: 19 }}>{inr(total)}</AppText>
            </Row>
            <Button label="Continue to checkout" onPress={() => navigation.navigate('Checkout')} icon={<ArrowRight size={16} color="#fff" />} />
          </View>
        </>
      )}
    </View>
  );
}

function SummaryRow({ label, value, theme, accent }: { label: string; value: string; theme: any; accent?: string }) {
  return (
    <Row justify="space-between" style={{ marginTop: 8 }}>
      <AppText variant="small" color={theme.muted} style={{ fontSize: 12 }}>{label}</AppText>
      <AppText variant="small" color={accent || theme.inkSoft} style={{ fontFamily: fonts.sansMedium, fontSize: 12 }}>{value}</AppText>
    </Row>
  );
}
