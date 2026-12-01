import React from 'react';
import { Image } from 'expo-image';
import { Pressable, View, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { productImage } from '../assets/products';
import { inr, pct } from '../lib/format';
import { Product } from '../types';
import { radius, shadow, spacing, fonts, statusTone } from '../theme';
import { AppText, Badge, Row } from './ui';

export function ProductCard({ product, onPress, width }: { product: Product; onPress: () => void; width?: number }) {
  const { theme, user } = useApp();
  const off = pct(product.mrp, product.price);
  const wholesale = user?.role === 'dealer' && user.dealerStatus === 'approved';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        width, backgroundColor: theme.surface, borderRadius: radius.lg, overflow: 'hidden',
        borderWidth: 1, borderColor: theme.line, opacity: pressed ? 0.95 : 1, ...shadow(theme, 0.7),
      })}
    >
      <View style={{ backgroundColor: theme.surfaceMuted, aspectRatio: 1 }}>
        <Image
          source={productImage(product.photo)}
          style={{ width: '100%', height: '100%' }}
          contentFit="contain"
          transition={240}
        />
        {product.badge ? (
          <View style={{ position: 'absolute', top: 8, left: 8 }}>
            <Badge label={product.badge} tone={product.badge === 'Bestseller' ? 'copper' : 'success'} />
          </View>
        ) : null}
        {off > 0 && !wholesale ? (
          <View style={{
            position: 'absolute', top: 8, right: 8, backgroundColor: theme.ink, borderRadius: 999,
            paddingHorizontal: 7, paddingVertical: 3,
          }}>
            <AppText variant="small" color={theme.bg} style={{ fontFamily: fonts.sansBold, fontSize: 10 }}>
              {off}% off
            </AppText>
          </View>
        ) : null}
      </View>
      <View style={{ padding: 12, gap: 4 }}>
        <AppText variant="h3" numberOfLines={1} style={{ fontSize: 14.5 }}>{product.name}</AppText>
        <AppText variant="small" color={theme.muted} numberOfLines={1} style={{ fontSize: 11.5 }}>
          {product.subtitle}
        </AppText>
        <Row justify="space-between" style={{ marginTop: 5 }}>
          <View>
            <AppText variant="price" style={{ fontSize: 15.5 }}>{inr(product.price)}</AppText>
            {!wholesale && product.mrp > product.price ? (
              <AppText variant="small" color={theme.muted} style={{ fontSize: 10.5, textDecorationLine: 'line-through' }}>
                {inr(product.mrp)}
              </AppText>
            ) : null}
            {wholesale && product.dealerPrice ? (
              <AppText variant="small" color={theme.success} style={{ fontSize: 10 }}>wholesale</AppText>
            ) : null}
          </View>
          <Row gap={3} style={{ backgroundColor: theme.surfaceMuted, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 8 }}>
            <Star size={9.5} color={theme.copper} fill={theme.copper} />
            <AppText variant="small" style={{ fontSize: 10, fontFamily: fonts.sansSemi }}>{product.rating}</AppText>
          </Row>
        </Row>
      </View>
    </Pressable>
  );
}

export function StatusPill({ status, label }: { status: string; label?: string }) {
  const { theme } = useApp();
  const tone = statusTone(theme, status);
  return (
    <View style={{ backgroundColor: tone.bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 }}>
      <AppText variant="small" color={tone.fg} style={{ fontFamily: fonts.sansSemi, fontSize: 10.5, textTransform: 'capitalize' }}>
        {label || status.replace('_', ' ')}
      </AppText>
    </View>
  );
}

export function AppHeader({
  title, subtitle, onBack, right, compact,
}: {
  title?: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode; compact?: boolean;
}) {
  const { theme } = useApp();
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'center', gap: 12,
      paddingHorizontal: spacing.lg, paddingTop: 10, paddingBottom: compact ? 8 : 12,
      backgroundColor: theme.bg,
    }}>
      {onBack ? (
        <Pressable
          onPress={onBack}
          hitSlop={10}
          style={{
            width: 38, height: 38, borderRadius: 19, backgroundColor: theme.surface,
            borderWidth: 1, borderColor: theme.line, alignItems: 'center', justifyContent: 'center',
          }}
        >
          <AppText style={{ fontSize: 18, marginTop: -2, fontFamily: fonts.sansMedium }}>←</AppText>
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        {subtitle ? <AppText variant="label" color={theme.muted}>{subtitle}</AppText> : null}
        {title ? <AppText variant={compact ? 'h3' : 'h2'}>{title}</AppText> : null}
      </View>
      {right}
    </View>
  );
}
