import React, { useCallback, useState } from 'react';
import { View, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Wrench, Droplets, Settings2, CalendarCheck, ArrowRight, Clock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { ServiceRequest } from '../types';
import { AppText, Badge, Button, Card, EmptyState, Row } from '../components/ui';
import { StatusPill } from '../components/ProductCard';
import { fonts, radius, spacing } from '../theme';
import { shortDate } from '../lib/format';

const KINDS = [
  { id: 'repair', label: 'Repair', icon: <Wrench size={18} color="#0E7C6B" />, copy: 'Noise, leak or low flow' },
  { id: 'filter-change', label: 'Filter change', icon: <Droplets size={18} color="#0E7C6B" />, copy: 'Annual consumables' },
  { id: 'installation', label: 'Installation', icon: <Settings2 size={18} color="#0E7C6B" />, copy: 'New unit or relocation' },
  { id: 'amc', label: 'AMC', icon: <CalendarCheck size={18} color="#0E7C6B" />, copy: 'Yearly care plan' },
];

export default function ServiceScreen({ navigation }: any) {
  const { theme, token, user } = useApp();
  const insets = useSafeAreaInsets();
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api<{ requests: ServiceRequest[] }>('/service-requests', { token });
      setRequests(data.requests);
    } catch {
      /* keep */
    }
  }, [token]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: 26 }}
      showsVerticalScrollIndicator={false}
      refreshControl={<RefreshControl refreshing={refreshing} tintColor={theme.copper} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} />}
    >
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppText variant="label" color={theme.muted}>After-sales</AppText>
        <AppText variant="h1" style={{ fontSize: 27 }}>Service desk.</AppText>
        <AppText variant="body" color={theme.muted} style={{ marginTop: 4, maxWidth: 300 }}>
          Real technicians, not a chatbot. Most Pune visits happen within 48 hours.
        </AppText>
      </View>

      <View style={{ paddingHorizontal: spacing.lg, marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {KINDS.map((k) => (
          <Card
            key={k.id}
            onPress={() => navigation.navigate('ServiceNew', { kind: k.id })}
            style={{ width: '48%', padding: 14 }}
          >
            <View style={{
              width: 36, height: 36, borderRadius: 12, backgroundColor: theme.copperSoft,
              alignItems: 'center', justifyContent: 'center', marginBottom: 10,
            }}>{k.icon}</View>
            <AppText variant="h3" style={{ fontSize: 13 }}>{k.label}</AppText>
            <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans, marginTop: 2 }}>{k.copy}</AppText>
          </Card>
        ))}
      </View>

      <View style={{ paddingHorizontal: spacing.lg, marginTop: 22 }}>
        <Row justify="space-between" style={{ marginBottom: 10 }}>
          <AppText variant="h2" style={{ fontSize: 19 }}>Your requests</AppText>
          {requests.length ? <Badge label={`${requests.length} total`} /> : null}
        </Row>

        {!requests.length ? (
          <EmptyState
            title="Nothing open right now"
            body="When you book a visit, the technician’s name and slot appear here."
            icon={<Wrench size={24} color={theme.copper} />}
          />
        ) : (
          <View style={{ gap: 10 }}>
            {requests.map((r) => (
              <Card key={r.id} style={{ padding: 14 }}>
                <Row justify="space-between" align="flex-start">
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Row gap={6}>
                      <AppText variant="h3" style={{ fontSize: 12.5, textTransform: 'capitalize' }}>{r.kind.replace('-', ' ')}</AppText>
                      <StatusPill status={r.status} />
                    </Row>
                    <AppText style={{ fontSize: 11.5, color: theme.inkSoft, fontFamily: fonts.sans, marginTop: 4 }} numberOfLines={2}>
                      {r.issue}
                    </AppText>
                    <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans, marginTop: 5 }}>
                      {r.productName ? `${r.productName} · ` : ''}Raised {shortDate(r.created_at)}
                    </AppText>
                  </View>
                  <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: theme.surfaceMuted, alignItems: 'center', justifyContent: 'center' }}>
                    <Clock size={15} color={theme.inkSoft} />
                  </View>
                </Row>
                {r.technician ? (
                  <View style={{ marginTop: 10, backgroundColor: theme.successSoft, borderRadius: 10, padding: 9 }}>
                    <AppText style={{ fontSize: 10.5, color: theme.success, fontFamily: fonts.sansMedium }}>
                      {r.technician} assigned · {r.preferred_date || 'slot to confirm'} {r.slot || ''}
                    </AppText>
                  </View>
                ) : null}
              </Card>
            ))}
          </View>
        )}

        <Pressable
          onPress={() => navigation.navigate('ServiceNew', { kind: 'repair' })}
          style={{
            marginTop: 18, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line,
            borderRadius: radius.lg, padding: 16,
          }}
        >
          <View style={{ flex: 1 }}>
            <AppText variant="h3" style={{ fontSize: 13 }}>Need something else?</AppText>
            <AppText style={{ fontSize: 11, color: theme.muted, fontFamily: fonts.sans }}>Describe it and we will call you back.</AppText>
          </View>
          <ArrowRight size={17} color={theme.copper} />
        </Pressable>
      </View>
    </ScrollView>
  );
}
