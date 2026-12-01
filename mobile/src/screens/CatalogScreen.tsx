import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Pressable, ScrollView, TextInput, Dimensions } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Search, SlidersHorizontal, ShoppingBag, X, Check } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { Category, Product } from '../types';
import { AppText, Badge, EmptyState, Field, IconButton, Row, Sheet, Button } from '../components/ui';
import { ProductCard } from '../components/ProductCard';
import { fonts, radius, spacing } from '../theme';
import { inr } from '../lib/format';

const { width } = Dimensions.get('window');
const GAP = 12;
const CARD = (width - spacing.lg * 2 - GAP) / 2;

const RANGES = [
  { id: 'all', label: 'Any price', test: () => true },
  { id: 'a', label: 'Under ₹1,000', test: (p: number) => p < 1000 },
  { id: 'b', label: '₹1,000 – ₹5,000', test: (p: number) => p >= 1000 && p < 5000 },
  { id: 'c', label: '₹5,000 – ₹15,000', test: (p: number) => p >= 5000 && p < 15000 },
  { id: 'd', label: '₹15,000+', test: (p: number) => p >= 15000 },
];

const SORTS = [
  { id: 'featured', label: 'Featured' },
  { id: 'price-asc', label: 'Price: low to high' },
  { id: 'price-desc', label: 'Price: high to low' },
  { id: 'rating', label: 'Top rated' },
];

export default function CatalogScreen({ navigation, route }: any) {
  const { theme, token, cartCount, user } = useApp();
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>(route?.params?.category || 'all');
  const [range, setRange] = useState('all');
  const [sort, setSort] = useState('featured');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ products: Product[]; categories: Category[] }>('/catalog', { token });
      setProducts(data.products);
      setCategories(data.categories);
    } catch {
      /* keep */
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    if (route?.params?.category) setCategory(route.params.category);
  }, [route?.params?.category]);

  const list = useMemo(() => {
    const r = RANGES.find((x) => x.id === range) || RANGES[0];
    let out = products.filter((p) => (category === 'all' || p.category === category) && r.test(p.price));
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      out = out.filter((p) => `${p.name} ${p.subtitle} ${p.type} ${p.description}`.toLowerCase().includes(q));
    }
    if (sort === 'price-asc') out = [...out].sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') out = [...out].sort((a, b) => b.price - a.price);
    if (sort === 'rating') out = [...out].sort((a, b) => b.rating - a.rating);
    return out;
  }, [products, category, range, query, sort]);

  const isDealer = user?.role === 'dealer' && user?.dealerStatus === 'approved';

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 6 }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <Row justify="space-between">
          <View>
            <AppText variant="label" color={theme.muted}>The catalogue</AppText>
            <AppText variant="h1" style={{ fontSize: 26 }}>Everything for water.</AppText>
          </View>
          <IconButton onPress={() => navigation.navigate('Cart')} badge={cartCount}>
            <ShoppingBag size={18} color={theme.ink} />
          </IconButton>
        </Row>

        <Row gap={8} style={{ marginTop: 14 }}>
          <View style={{
            flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9, height: 46,
            backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line,
            borderRadius: radius.pill, paddingHorizontal: 14,
          }}>
            <Search size={15} color={theme.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search 56 products"
              placeholderTextColor={theme.muted}
              style={{ flex: 1, fontFamily: fonts.sans, fontSize: 13.5, color: theme.ink }}
              returnKeyType="search"
            />
            {query ? (
              <Pressable onPress={() => setQuery('')} hitSlop={8}>
                <X size={14} color={theme.muted} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => setFiltersOpen(true)}
            style={{
              width: 46, height: 46, borderRadius: 23, backgroundColor: theme.ink,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <SlidersHorizontal size={17} color={theme.bg} />
          </Pressable>
        </Row>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }} contentContainerStyle={{ gap: 7 }}>
          <Pressable
            onPress={() => setCategory('all')}
            style={{
              paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
              backgroundColor: category === 'all' ? theme.ink : theme.surface,
              borderWidth: 1, borderColor: category === 'all' ? theme.ink : theme.line,
            }}
          >
            <AppText variant="small" color={category === 'all' ? theme.bg : theme.inkSoft} style={{ fontFamily: fonts.sansSemi, fontSize: 12 }}>
              All
            </AppText>
          </Pressable>
          {categories.map((c) => {
            const active = category === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setCategory(c.id)}
                style={{
                  paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999,
                  backgroundColor: active ? theme.ink : theme.surface,
                  borderWidth: 1, borderColor: active ? theme.ink : theme.line,
                }}
              >
                <AppText variant="small" color={active ? theme.bg : theme.inkSoft} style={{ fontFamily: fonts.sansSemi, fontSize: 12 }}>
                  {c.name}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>

        <Row justify="space-between" style={{ marginTop: 12, marginBottom: 2 }}>
          <AppText variant="small" color={theme.muted}>{list.length} product{list.length === 1 ? '' : 's'}</AppText>
          <AppText variant="small" color={theme.inkSoft} style={{ fontFamily: fonts.sansSemi }}>
            {SORTS.find((s) => s.id === sort)?.label}
          </AppText>
        </Row>
      </View>

      {isDealer ? (
        <View style={{ marginHorizontal: spacing.lg, marginTop: 8, backgroundColor: theme.forestSoft, borderRadius: 12, padding: 10 }}>
          <AppText variant="small" color={theme.forest} style={{ fontSize: 10.5 }}>
            Wholesale rates shown. Minimum order quantities apply per SKU.
          </AppText>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingTop: 12, paddingBottom: 30 }}
        showsVerticalScrollIndicator={false}
      >
        {loading ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ width: CARD, height: 250, borderRadius: radius.lg, backgroundColor: theme.surfaceMuted }} />
            ))}
          </View>
        ) : list.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: GAP }}>
            {list.map((p) => (
              <ProductCard key={p.id} product={p} width={CARD} onPress={() => navigation.navigate('Product', { id: p.id })} />
            ))}
          </View>
        ) : (
          <EmptyState
            title="Nothing matches that yet"
            body="Try a different category or clear the filters. We stock purifiers, dispensers, pumps, filters and spares."
            action={<Button label="Clear filters" variant="outline" size="sm" onPress={() => { setQuery(''); setCategory('all'); setRange('all'); setSort('featured'); }} />}
          />
        )}
      </ScrollView>

      <Sheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filter & sort">
        <AppText variant="label" color={theme.muted}>Price</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8, marginBottom: 18 }}>
          {RANGES.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => setRange(r.id)}
              style={{
                paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
                backgroundColor: range === r.id ? theme.copperSoft : theme.surface,
                borderWidth: 1, borderColor: range === r.id ? theme.copper : theme.line,
              }}
            >
              <AppText variant="small" color={range === r.id ? theme.copperDark : theme.inkSoft} style={{ fontSize: 12 }}>
                {r.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        <AppText variant="label" color={theme.muted}>Sort by</AppText>
        <View style={{ marginTop: 6, marginBottom: 18 }}>
          {SORTS.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => setSort(s.id)}
              style={{
                flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.line,
              }}
            >
              <AppText variant="small" style={{ fontFamily: fonts.sansMedium, fontSize: 13.5 }}>{s.label}</AppText>
              {sort === s.id ? <Check size={16} color={theme.copper} /> : null}
            </Pressable>
          ))}
        </View>

        <Button label="Show results" onPress={() => setFiltersOpen(false)} />
        <Pressable onPress={() => { setRange('all'); setSort('featured'); setFiltersOpen(false); }} style={{ alignItems: 'center', marginTop: 12 }}>
          <AppText variant="small" color={theme.muted}>Reset filters</AppText>
        </Pressable>
      </Sheet>
    </View>
  );
}
