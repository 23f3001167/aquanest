import React, { useEffect, useRef, useState } from 'react';
import { View, Pressable, ScrollView, Animated, Platform } from 'react-native';
import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { ShoppingBag, Star, ChevronRight, Truck, ShieldCheck, MapPin, Minus, Plus } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { Product } from '../types';
import { AppText, Badge, Button, Card, IconButton, Row, SectionHeader } from '../components/ui';
import { ProductCard, StatusPill } from '../components/ProductCard';
import { Lightbox } from '../components/Lightbox';
import { productImage } from '../assets/products';
import { fonts, radius, shadow, spacing } from '../theme';
import { inr, pct } from '../lib/format';

export default function ProductScreen({ navigation, route }: any) {
  const { theme, token, cartCount, addToCart, toast, user } = useApp();
  const insets = useSafeAreaInsets();
  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [qty, setQty] = useState(1);
  const [zoom, setZoom] = useState(false);
  const [pin, setPin] = useState('');
  const [pinResult, setPinResult] = useState('');
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    (async () => {
      try {
        const data = await api<{ product: Product; related: Product[] }>(`/products/${route.params.id}`, { token });
        setProduct(data.product);
        setRelated(data.related);
        setQty(data.product.moq > 1 && user?.role === 'dealer' ? data.product.moq : 1);
        Animated.timing(fade, { toValue: 1, duration: 380, useNativeDriver: true }).start();
      } catch {
        toast('Could not load this product.', 'error');
      }
    })();
  }, [route.params.id, token, fade, toast, user?.role]);

  if (!product) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
        <AppText center color={theme.muted} style={{ marginTop: 80 }}>Loading…</AppText>
      </View>
    );
  }

  const wholesale = user?.role === 'dealer' && user?.dealerStatus === 'approved';
  const minQty = user?.role === 'dealer' ? product.moq : 1;
  const off = pct(product.mrp, product.price);

  const add = (buyNow = false) => {
    addToCart(product, qty);
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (buyNow) {
      navigation.navigate('Cart');
    } else {
      toast(`${qty} × ${product.name} added to bag.`, 'success');
    }
  };

  const checkPin = () => {
    if (!/^\d{6}$/.test(pin)) {
      setPinResult('Enter a valid 6-digit pin code.');
      return;
    }
    const days = 2 + (Number(pin.slice(-1)) % 3);
    const date = new Date();
    date.setDate(date.getDate() + days);
    setPinResult(`Delivery by ${date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · Free above ₹4,999`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top }}>
      <View style={{
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        paddingHorizontal: spacing.lg, paddingVertical: 8,
      }}>
        <Pressable
          onPress={() => navigation.goBack()}
          style={{
            width: 38, height: 38, borderRadius: 19, backgroundColor: theme.surface,
            borderWidth: 1, borderColor: theme.line, alignItems: 'center', justifyContent: 'center',
          }}
        >
          <AppText style={{ fontSize: 18, marginTop: -2 }}>←</AppText>
        </Pressable>
        <AppText variant="label" color={theme.muted}>{product.category}</AppText>
        <IconButton onPress={() => navigation.navigate('Cart')} badge={cartCount}>
          <ShoppingBag size={18} color={theme.ink} />
        </IconButton>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        <Pressable
          onPress={() => setZoom(true)}
          style={{
            marginHorizontal: spacing.lg, backgroundColor: theme.surfaceMuted, borderRadius: 24,
            height: 300, overflow: 'hidden', justifyContent: 'center',
          }}
        >
          <Image source={productImage(product.photo)} style={{ width: '100%', height: '100%' }} contentFit="contain" transition={250} />
          <View style={{ position: 'absolute', top: 12, left: 12 }}>
            {product.badge ? <Badge label={product.badge} tone="copper" /> : null}
          </View>
          <View style={{
            position: 'absolute', bottom: 12, right: 12, backgroundColor: 'rgba(0,0,0,0.45)',
            paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999,
          }}>
            <AppText style={{ color: '#fff', fontSize: 9.5, fontFamily: fonts.sansMedium }}>Tap to zoom</AppText>
          </View>
        </Pressable>

        <Animated.View style={{ opacity: fade, paddingHorizontal: spacing.lg, paddingTop: 18 }}>
          <Row justify="space-between" align="flex-start">
            <View style={{ flex: 1, paddingRight: 10 }}>
              <AppText variant="h1" style={{ fontSize: 26 }}>{product.name}</AppText>
              <AppText variant="small" color={theme.muted} style={{ marginTop: 3 }}>{product.subtitle} · {product.type}</AppText>
            </View>
            <Row gap={4} style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, paddingHorizontal: 8, paddingVertical: 5, borderRadius: 10 }}>
              <Star size={11} color={theme.copper} fill={theme.copper} />
              <AppText style={{ fontSize: 11.5, fontFamily: fonts.sansSemi }}>{product.rating}</AppText>
              <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans }}>({product.reviews})</AppText>
            </Row>
          </Row>

          <Row gap={10} style={{ marginTop: 14, alignItems: 'flex-end' }}>
            <AppText variant="h1" style={{ fontSize: 26 }}>{inr(product.price)}</AppText>
            {!wholesale && product.mrp > product.price ? (
              <>
                <AppText variant="small" color={theme.muted} style={{ textDecorationLine: 'line-through', marginBottom: 4 }}>
                  {inr(product.mrp)}
                </AppText>
                <Badge label={`${off}% off`} tone="success" style={{ marginBottom: 5 }} />
              </>
            ) : null}
          </Row>
          {wholesale ? (
            <AppText variant="small" color={theme.success} style={{ marginTop: 2 }}>
              Dealer rate · retail {inr(product.mrp)} · minimum {product.moq} units
            </AppText>
          ) : (
            <AppText variant="small" color={theme.muted} style={{ marginTop: 2 }}>
              Inclusive of all taxes · free installation in Pune
            </AppText>
          )}

          <Row gap={7} style={{ marginTop: 14, flexWrap: 'wrap' }}>
            <Badge label={`${product.warranty} warranty`} tone="neutral" />
            <Badge label={product.stock > 10 ? 'In stock' : `Only ${product.stock} left`} tone={product.stock > 10 ? 'success' : 'warning'} />
            <Badge label={product.capacity ? `${product.capacity} capacity` : product.type} tone="neutral" />
          </Row>

          <Card style={{ marginTop: 18, padding: 14 }}>
            <Row gap={10} align="flex-start">
              <Truck size={17} color={theme.copper} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <AppText variant="h3" style={{ fontSize: 13 }}>Delivery & installation</AppText>
                <Row gap={8} style={{ marginTop: 8 }}>
                  <View style={{
                    flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, height: 40,
                    borderWidth: 1, borderColor: theme.line, borderRadius: 10, paddingHorizontal: 10,
                    backgroundColor: theme.bg,
                  }}>
                    <MapPin size={14} color={theme.muted} />
                    <PinInput value={pin} onChange={setPin} theme={theme} />
                  </View>
                  <Pressable
                    onPress={checkPin}
                    style={{ paddingHorizontal: 14, height: 40, borderRadius: 10, backgroundColor: theme.ink, justifyContent: 'center' }}
                  >
                    <AppText style={{ color: theme.bg, fontFamily: fonts.sansSemi, fontSize: 12 }}>Check</AppText>
                  </Pressable>
                </Row>
                {pinResult ? (
                  <AppText variant="small" color={pinResult.startsWith('Enter') ? theme.danger : theme.success} style={{ marginTop: 8, fontSize: 11.5 }}>
                    {pinResult}
                  </AppText>
                ) : (
                  <AppText variant="small" color={theme.muted} style={{ marginTop: 6, fontSize: 11 }}>
                    Free doorstep installation by an AquaNest technician.
                  </AppText>
                )}
              </View>
            </Row>
          </Card>

          <View style={{ marginTop: 22 }}>
            <AppText variant="h2">Why people pick it</AppText>
            <View style={{ gap: 9, marginTop: 10 }}>
              {product.highlights.map((h) => (
                <Row key={h} gap={9} align="flex-start">
                  <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: theme.copper, marginTop: 7 }} />
                  <AppText variant="body" color={theme.inkSoft} style={{ flex: 1, fontSize: 13.5 }}>{h}</AppText>
                </Row>
              ))}
            </View>
          </View>

          <AppText variant="body" color={theme.inkSoft} style={{ marginTop: 16, lineHeight: 22 }}>
            {product.description}
          </AppText>

          <View style={{ marginTop: 22 }}>
            <AppText variant="h2">Specifications</AppText>
            <View style={{ marginTop: 10, borderTopWidth: 1, borderColor: theme.line }}>
              {product.specs.map(([k, v], i) => (
                <Row key={k} justify="space-between" style={{
                  paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: theme.line,
                }}>
                  <AppText variant="small" color={theme.muted}>{k}</AppText>
                  <AppText variant="small" style={{ fontFamily: fonts.sansMedium, maxWidth: '62%', textAlign: 'right' }}>{v}</AppText>
                </Row>
              ))}
            </View>
          </View>

          <Row gap={8} style={{ marginTop: 18 }}>
            <ShieldCheck size={15} color={theme.success} />
            <AppText variant="small" color={theme.muted} style={{ flex: 1, fontSize: 11 }}>
              Genuine AquaNest part. Service records stay against your account.
            </AppText>
          </Row>
        </Animated.View>

        {related.length ? (
          <View style={{ marginTop: 26 }}>
            <View style={{ paddingHorizontal: spacing.lg }}>
              <SectionHeader title="Pairs well with" />
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 12 }}>
              {related.map((p) => (
                <ProductCard key={p.id} product={p} width={160} onPress={() => navigation.push('Product', { id: p.id })} />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </ScrollView>

      <View style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.tabBar,
        borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: spacing.lg,
        paddingTop: 12, paddingBottom: insets.bottom + 12, flexDirection: 'row', gap: 10,
      }}>
        <View style={{
          flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderColor: theme.line,
          borderRadius: radius.md, paddingHorizontal: 10, height: 52,
        }}>
          <Pressable onPress={() => setQty((q) => Math.max(minQty, q - 1))} hitSlop={6} disabled={qty <= minQty}>
            <Minus size={15} color={qty <= minQty ? theme.muted : theme.ink} />
          </Pressable>
          <AppText style={{ fontFamily: fonts.sansSemi, minWidth: 20, textAlign: 'center' }}>{qty}</AppText>
          <Pressable onPress={() => setQty((q) => Math.min(product.stock, q + 1))} hitSlop={6}>
            <Plus size={15} color={theme.ink} />
          </Pressable>
        </View>
        <Pressable
          onPress={() => add(false)}
          style={{
            flex: 1, height: 52, borderRadius: radius.md, borderWidth: 1.5, borderColor: theme.ink,
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <AppText style={{ fontFamily: fonts.sansSemi, fontSize: 13.5, color: theme.ink }}>Add to bag</AppText>
        </Pressable>
        <Pressable
          onPress={() => add(true)}
          style={{
            flex: 1, height: 52, borderRadius: radius.md, backgroundColor: theme.copper,
            alignItems: 'center', justifyContent: 'center',
          }}
        >
          <AppText style={{ fontFamily: fonts.sansSemi, fontSize: 13.5, color: '#FFFFFF' }}>Buy now</AppText>
        </Pressable>
      </View>

      <Lightbox visible={zoom} source={productImage(product.photo)} onClose={() => setZoom(false)} />
    </View>
  );
}

function PinInput({ value, onChange, theme }: { value: string; onChange: (v: string) => void; theme: any }) {
  const { TextInput } = require('react-native');
  return (
    <TextInput
      value={value}
      onChangeText={(t: string) => onChange(t.replace(/\D/g, '').slice(0, 6))}
      keyboardType="number-pad"
      placeholder="Delivery pin code"
      placeholderTextColor={theme.muted}
      style={{ flex: 1, fontFamily: fonts.sans, fontSize: 12.5, color: theme.ink, paddingVertical: 0 }}
    />
  );
}
