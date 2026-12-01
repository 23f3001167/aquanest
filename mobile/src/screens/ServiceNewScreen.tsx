import React, { useEffect, useMemo, useState } from 'react';
import { View, ScrollView, Pressable, TextInput } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MapPin, Plus } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { Product } from '../types';
import { AppText, Button, Card, Field, Row } from '../components/ui';
import { fonts, radius, spacing } from '../theme';

const KINDS = [
  { id: 'repair', label: 'Repair' },
  { id: 'filter-change', label: 'Filter change' },
  { id: 'installation', label: 'Installation' },
  { id: 'amc', label: 'AMC visit' },
  { id: 'order-issue', label: 'Order issue' },
];
const SLOTS = ['09:00 – 11:00', '11:00 – 13:00', '14:00 – 16:00', '16:00 – 18:00'];

export default function ServiceNewScreen({ navigation, route }: any) {
  const { theme, token, user, addresses, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [kind, setKind] = useState(route?.params?.kind || 'repair');
  const [products, setProducts] = useState<Product[]>([]);
  const [productId, setProductId] = useState(route?.params?.productId);
  const [issue, setIssue] = useState('');
  const [date, setDate] = useState<string>('');
  const [slot, setSlot] = useState(SLOTS[0]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ products: Product[] }>('/catalog', { token })
      .then((d) => setProducts(d.products.filter((p) => p.category === 'purifiers' || p.category === 'dispensers')))
      .catch(() => {});
  }, [token]);

  const dates = useMemo(() => {
    return Array.from({ length: 5 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + 1 + i);
      return {
        iso: d.toISOString().slice(0, 10),
        day: d.toLocaleDateString('en-IN', { weekday: 'short' }),
        num: d.getDate(),
      };
    });
  }, []);

  useEffect(() => { if (!date && dates.length) setDate(dates[0].iso); }, [date, dates]);

  const submit = async () => {
    if (issue.trim().length < 8) {
      toast('Add a line or two about the problem.', 'error');
      return;
    }
    if (!addresses.length) {
      toast('Add a service address first.', 'error');
      navigation.navigate('AddressForm');
      return;
    }
    setBusy(true);
    try {
      await api('/service-requests', {
        method: 'POST',
        token,
        body: {
          kind, issue, preferredDate: date, slot, productId,
          address: addresses[0],
        },
      });
      toast('Request logged. Our service desk will call to confirm.', 'success');
      navigation.goBack();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const selectedAddress = addresses[0];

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
          <AppText variant="label" color={theme.muted}>Service desk</AppText>
          <AppText variant="h2">Book a visit</AppText>
        </View>
        <View style={{ width: 38 }} />
      </Row>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
        <AppText variant="label" color={theme.muted} style={{ marginTop: 8 }}>What do you need?</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 }}>
          {KINDS.map((k) => (
            <Pressable
              key={k.id}
              onPress={() => setKind(k.id)}
              style={{
                paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999,
                backgroundColor: kind === k.id ? theme.ink : theme.surface,
                borderWidth: 1, borderColor: kind === k.id ? theme.ink : theme.line,
              }}
            >
              <AppText variant="small" color={kind === k.id ? theme.bg : theme.inkSoft} style={{ fontFamily: fonts.sansSemi, fontSize: 11.5 }}>
                {k.label}
              </AppText>
            </Pressable>
          ))}
        </View>

        <AppText variant="label" color={theme.muted} style={{ marginTop: 20 }}>Which product?</AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 8 }}>
          {products.slice(0, 14).map((p) => (
            <Pressable
              key={p.id}
              onPress={() => setProductId(p.id)}
              style={{
                paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
                backgroundColor: productId === p.id ? theme.copperSoft : theme.surface,
                borderWidth: 1, borderColor: productId === p.id ? theme.copper : theme.line,
              }}
            >
              <AppText style={{ fontSize: 11, fontFamily: fonts.sansMedium, color: productId === p.id ? theme.copperDark : theme.inkSoft }}>
                {p.name.replace('AquaNest ', '')}
              </AppText>
            </Pressable>
          ))}
        </ScrollView>

        <AppText variant="label" color={theme.muted} style={{ marginTop: 12 }}>Describe the problem</AppText>
        <View style={{
          marginTop: 8, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1,
          borderColor: theme.line, padding: 12,
        }}>
          <TextInput
            value={issue}
            onChangeText={setIssue}
            placeholder="For example: TDS light is red and the flow has slowed down."
            placeholderTextColor={theme.muted}
            multiline
            numberOfLines={4}
            style={{ fontFamily: fonts.sans, fontSize: 13, color: theme.ink, minHeight: 84, textAlignVertical: 'top' }}
          />
        </View>

        <AppText variant="label" color={theme.muted} style={{ marginTop: 20 }}>Preferred day</AppText>
        <Row gap={8} style={{ marginTop: 8 }}>
          {dates.map((d) => (
            <Pressable
              key={d.iso}
              onPress={() => setDate(d.iso)}
              style={{
                flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12,
                backgroundColor: date === d.iso ? theme.ink : theme.surface,
                borderWidth: 1, borderColor: date === d.iso ? theme.ink : theme.line,
              }}
            >
              <AppText style={{ fontSize: 9.5, fontFamily: fonts.sans, color: date === d.iso ? theme.bg : theme.muted }}>{d.day}</AppText>
              <AppText style={{ fontSize: 14, fontFamily: fonts.sansSemi, color: date === d.iso ? theme.bg : theme.ink }}>{d.num}</AppText>
            </Pressable>
          ))}
        </Row>

        <AppText variant="label" color={theme.muted} style={{ marginTop: 20 }}>Time slot</AppText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
          {SLOTS.map((s) => (
            <Pressable
              key={s}
              onPress={() => setSlot(s)}
              style={{
                paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
                backgroundColor: slot === s ? theme.copperSoft : theme.surface,
                borderWidth: 1, borderColor: slot === s ? theme.copper : theme.line,
              }}
            >
              <AppText style={{ fontSize: 11, fontFamily: fonts.sansMedium, color: slot === s ? theme.copperDark : theme.inkSoft }}>{s}</AppText>
            </Pressable>
          ))}
        </View>

        <AppText variant="label" color={theme.muted} style={{ marginTop: 20 }}>Service address</AppText>
        {selectedAddress ? (
          <Card style={{ marginTop: 8, padding: 13 }}>
            <Row gap={10} align="flex-start">
              <MapPin size={15} color={theme.copper} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <AppText variant="small" style={{ fontFamily: fonts.sansSemi }}>{selectedAddress.label || 'Home'}</AppText>
                <AppText style={{ fontSize: 11, color: theme.muted, fontFamily: fonts.sans, marginTop: 2 }}>
                  {selectedAddress.line1}, {selectedAddress.city} {selectedAddress.pincode}
                </AppText>
              </View>
              <Pressable onPress={() => navigation.navigate('AddressForm')}>
                <AppText style={{ fontSize: 10.5, color: theme.copper, fontFamily: fonts.sansSemi }}>Change</AppText>
              </Pressable>
            </Row>
          </Card>
        ) : (
          <Pressable
            onPress={() => navigation.navigate('AddressForm')}
            style={{
              marginTop: 8, borderRadius: radius.md, borderWidth: 1, borderStyle: 'dashed',
              borderColor: theme.line, padding: 16, flexDirection: 'row', gap: 8, alignItems: 'center',
            }}
          >
            <Plus size={15} color={theme.copper} />
            <AppText variant="small" color={theme.copper} style={{ fontFamily: fonts.sansSemi }}>Add a service address</AppText>
          </Pressable>
        )}

        <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans, marginTop: 12 }}>
          Visits are free within warranty. Out-of-warranty repairs are quoted before work starts.
        </AppText>
      </ScrollView>

      <View style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.tabBar,
        borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: spacing.lg,
        paddingTop: 12, paddingBottom: insets.bottom + 12,
      }}>
        <Button label="Request a technician" onPress={submit} loading={busy} />
      </View>
    </View>
  );
}
