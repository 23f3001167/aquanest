import React, { useCallback, useMemo, useState } from 'react';
import { View, Pressable, ScrollView, Dimensions, RefreshControl } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import {
  Bell, ShoppingBag, Search, ArrowRight, ShieldCheck, Wrench, Truck, BadgeIndianRupee,
  Store, TrendingUp, Package, Clock,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { Category, Order, Product } from '../types';
import { AppText, Badge, Button, Card, IconButton, Row, SectionHeader } from '../components/ui';
import { ProductCard, StatusPill } from '../components/ProductCard';
import { productImage } from '../assets/products';
import { fonts, radius, shadow, spacing } from '../theme';
import { greeting, inr } from '../lib/format';

const { width } = Dimensions.get('window');

export default function HomeScreen({ navigation }: any) {
  const { theme, user, token, cartCount, unread, refreshNotifications } = useApp();
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ products: Product[]; categories: Category[] }>('/catalog', { token });
      setProducts(data.products);
      setCategories(data.categories);
      if (token) {
        const mine = await api<{ orders: Order[] }>('/orders', { token });
        setOrders(mine.orders);
      }
    } catch {
      /* the screen keeps whatever it already had */
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); refreshNotifications(); }, [load, refreshNotifications]));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const isDealer = user?.role === 'dealer' && user?.dealerStatus === 'approved';
  const featured = products.find((p) => p.id === 'pure-7') || products[0];
  const bestsellers = useMemo(
    () => products.filter((p) => p.badge === 'Bestseller' || p.rating >= 4.6).slice(0, 6),
    [products],
  );

  const dealerStats = useMemo(() => {
    const active = orders.filter((o) => !['delivered', 'cancelled'].includes(o.status)).length;
    const units = orders.reduce((n, o) => n + o.items.reduce((s, i) => s + i.qty, 0), 0);
    const value = orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0);
    return { active, units, value };
  }, [orders]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingBottom: 32 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.copper} />}
    >
      <View style={{ paddingTop: insets.top + 2, paddingHorizontal: spacing.lg }}>
        <Row justify="space-between">
          <View>
            <AppText style={{ fontFamily: fonts.serifBold, fontSize: 18, letterSpacing: 1.2 }}>AQUANEST</AppText>
            <AppText variant="label" color={theme.muted} style={{ fontSize: 8 }}>
              {isDealer ? 'Wholesale partner' : 'Water, delivered right'}
            </AppText>
          </View>
          <Row gap={8}>
            <IconButton onPress={() => navigation.navigate('Notifications')} badge={unread}>
              <Bell size={18} color={theme.ink} strokeWidth={1.8} />
            </IconButton>
            <IconButton onPress={() => navigation.navigate('Cart')} badge={cartCount}>
              <ShoppingBag size={18} color={theme.ink} strokeWidth={1.8} />
            </IconButton>
          </Row>
        </Row>

        <View style={{ marginTop: 18 }}>
          <AppText variant="small" color={theme.muted}>{greeting()}, {user?.name?.split(' ')[0] || 'there'}</AppText>
          <AppText variant="h1" style={{ marginTop: 2 }}>
            {isDealer ? 'Your trade counter.' : 'Clean water,\nno guesswork.'}
          </AppText>
        </View>
      </View>

      {isDealer ? (
        <View style={{ paddingHorizontal: spacing.lg, marginTop: 16 }}>
          <Card style={{ padding: 16, backgroundColor: theme.forest, borderColor: theme.forest }}>
            <Row justify="space-between">
              <View>
                <AppText variant="label" color="#B9DDE3" style={{ fontSize: 8.5 }}>{user?.businessName || 'Dealer account'}</AppText>
                <AppText variant="h2" color="#FFFFFF" style={{ marginTop: 2 }}>{user?.city || 'Pune'}</AppText>
              </View>
              <Badge label="Wholesale live" tone="success" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }} />
            </Row>
            <Row gap={20} style={{ marginTop: 14 }}>
              {[
                { label: 'Active orders', value: String(dealerStats.active) },
                { label: 'Units bought', value: String(dealerStats.units) },
                { label: 'Lifetime value', value: inr(dealerStats.value) },
              ].map((s) => (
                <View key={s.label} style={{ flex: 1 }}>
                  <AppText variant="h3" color="#FFFFFF" style={{ fontSize: 15 }}>{s.value}</AppText>
                  <AppText style={{ fontSize: 9, color: '#B9DDE3', fontFamily: fonts.sans }}>{s.label}</AppText>
                </View>
              ))}
            </Row>
          </Card>
        </View>
      ) : null}

      <View style={{ paddingHorizontal: spacing.lg, marginTop: 16 }}>
        <Pressable
          onPress={() => navigation.navigate('Tabs', { screen: 'Shop' })}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.surface,
            borderRadius: radius.pill, paddingHorizontal: 16, height: 48, borderWidth: 1, borderColor: theme.line,
          }}
        >
          <Search size={16} color={theme.muted} />
          <AppText variant="small" color={theme.muted} style={{ flex: 1 }}>
            Search purifiers, filters, spares…
          </AppText>
          <View style={{ backgroundColor: theme.bgAlt, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 }}>
            <AppText style={{ fontSize: 9, color: theme.inkSoft, fontFamily: fonts.sansSemi }}>{products.length || 56} items</AppText>
          </View>
        </Pressable>
      </View>

      {featured ? (
        <View style={{ paddingHorizontal: spacing.lg, marginTop: 18 }}>
          <LinearGradient
            colors={theme.mode === 'dark' ? ['#16272E', '#0C1519'] : ['#E3EEEF', '#D3E4E6']}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={{ borderRadius: 26, padding: 18, overflow: 'hidden', ...shadow(theme, 1) }}
          >
            <Row justify="space-between" align="flex-start">
              <View style={{ flex: 1 }}>
                <Badge label={isDealer ? 'Wholesale · 26% off MRP' : 'Editor’s pick'} tone="copper" />
                <AppText variant="h1" style={{ fontSize: 24, marginTop: 10 }}>{featured.name}</AppText>
                <AppText variant="small" color={theme.inkSoft} style={{ marginTop: 2 }}>{featured.subtitle}</AppText>
                <Row gap={8} style={{ marginTop: 10 }}>
                  <AppText variant="price">{inr(featured.price)}</AppText>
                  {!isDealer ? (
                    <AppText variant="small" color={theme.muted} style={{ textDecorationLine: 'line-through' }}>{inr(featured.mrp)}</AppText>
                  ) : null}
                </Row>
                <Pressable
                  onPress={() => navigation.navigate('Product', { id: featured.id })}
                  style={{
                    marginTop: 14, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
                    backgroundColor: theme.ink, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999,
                  }}
                >
                  <AppText style={{ color: theme.bg, fontFamily: fonts.sansSemi, fontSize: 12 }}>View product</AppText>
                  <ArrowRight size={13} color={theme.bg} />
                </Pressable>
              </View>
              <Image
                source={productImage(featured.photo)}
                style={{ width: 132, height: 158, marginRight: -18, marginTop: -4 }}
                contentFit="contain"
                transition={200}
              />
            </Row>
          </LinearGradient>
        </View>
      ) : null}

      <View style={{ paddingHorizontal: spacing.lg, marginTop: 20 }}>
        <Row justify="space-between">
          {[
            { icon: <ShieldCheck size={15} color={theme.copper} />, a: 'Genuine', b: 'spares' },
            { icon: <Wrench size={15} color={theme.copper} />, a: '48-hr', b: 'service' },
            { icon: <Truck size={15} color={theme.copper} />, a: 'Free', b: 'shipping' },
            { icon: <BadgeIndianRupee size={15} color={theme.copper} />, a: 'COD', b: 'available' },
          ].map((f) => (
            <View key={f.b} style={{ alignItems: 'center', gap: 4, width: (width - 48) / 4 }}>
              {f.icon}
              <AppText style={{ fontSize: 9.5, color: theme.inkSoft, fontFamily: fonts.sansSemi }}>{f.a}</AppText>
              <AppText style={{ fontSize: 8.5, color: theme.muted, fontFamily: fonts.sans }}>{f.b}</AppText>
            </View>
          ))}
        </Row>
      </View>

      <View style={{ marginTop: 26 }}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionHeader title="Shop by category" action="All products" onAction={() => navigation.navigate('Tabs', { screen: 'Shop' })} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 10 }}>
          {categories.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => navigation.navigate('Tabs', { screen: 'Shop', params: { category: c.id } })}
              style={{
                width: 116, backgroundColor: theme.surface, borderRadius: 18, padding: 8,
                borderWidth: 1, borderColor: theme.line, ...shadow(theme, 0.5),
              }}
            >
              <View style={{ height: 84, borderRadius: 12, backgroundColor: theme.surfaceMuted, overflow: 'hidden' }}>
                <Image
                  source={productImage(categories.find((x) => x.id === c.id)?.photo)}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="contain"
                />
              </View>
              <AppText variant="h3" style={{ fontSize: 12, marginTop: 7 }}>{c.name}</AppText>
              <AppText style={{ fontSize: 9, color: theme.muted, fontFamily: fonts.sans }} numberOfLines={1}>
                {c.tagline}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={{ marginTop: 26 }}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <SectionHeader title={isDealer ? 'Fast movers' : 'Loved by 12,000 homes'} action="See all" onAction={() => navigation.navigate('Tabs', { screen: 'Shop' })} />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 12 }}>
          {bestsellers.map((p) => (
            <ProductCard key={p.id} product={p} width={165} onPress={() => navigation.navigate('Product', { id: p.id })} />
          ))}
        </ScrollView>
      </View>

      <View style={{ paddingHorizontal: spacing.lg, marginTop: 26 }}>
        <Pressable
          onPress={() => navigation.navigate('Tabs', { screen: 'Service' })}
          style={{
            backgroundColor: theme.ink, borderRadius: 22, padding: 18,
            flexDirection: 'row', alignItems: 'center', gap: 14,
          }}
        >
          <View style={{
            width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.12)',
            alignItems: 'center', justifyContent: 'center',
          }}>
            <Wrench size={20} color={theme.bg} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="h3" color={theme.bg}>Something not right?</AppText>
            <AppText style={{ fontSize: 11.5, color: theme.bg, opacity: 0.7, fontFamily: fonts.sans, marginTop: 2 }}>
              Book a technician — most visits happen within 48 hours.
            </AppText>
          </View>
          <ArrowRight size={18} color={theme.bg} />
        </Pressable>
      </View>

      {isDealer ? (
        <View style={{ paddingHorizontal: spacing.lg, marginTop: 22 }}>
          <SectionHeader title="Recent wholesale orders" action="View all" onAction={() => navigation.navigate('Tabs', { screen: 'Orders' })} />
          <View style={{ gap: 10 }}>
            {orders.slice(0, 2).map((o) => (
              <Card key={o.id} onPress={() => navigation.navigate('OrderDetail', { id: o.id })} style={{ padding: 14 }}>
                <Row justify="space-between">
                  <View>
                    <AppText variant="h3" style={{ fontSize: 13 }}>{o.number}</AppText>
                    <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans }}>
                      {o.items.length} lines · {o.items.reduce((n, i) => n + i.qty, 0)} units
                    </AppText>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 4 }}>
                    <StatusPill status={o.status} />
                    <AppText variant="h3" style={{ fontSize: 13 }}>{inr(o.total)}</AppText>
                  </View>
                </Row>
              </Card>
            ))}
          </View>
        </View>
      ) : (
        <View style={{ paddingHorizontal: spacing.lg, marginTop: 22 }}>
          <Pressable
            onPress={() => navigation.navigate('Profile')}
            style={{
              flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: theme.forestSoft,
              borderRadius: 18, padding: 16,
            }}
          >
            <Store size={18} color={theme.forest} />
            <View style={{ flex: 1 }}>
              <AppText variant="h3" color={theme.forest} style={{ fontSize: 13 }}>Run a shop or a service business?</AppText>
              <AppText style={{ fontSize: 11, color: theme.forest, opacity: 0.8, fontFamily: fonts.sans }}>
                Apply for wholesale pricing — up to 30% off retail.
              </AppText>
            </View>
            <ArrowRight size={16} color={theme.forest} />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 22 }}>
            <Package size={12} color={theme.muted} />
            <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans }}>
              56 SKUs in stock · dispatched from Pune
            </AppText>
          </View>
        </View>
      )}
    </ScrollView>
  );
}
