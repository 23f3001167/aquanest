import React, { useState } from 'react';
import { View, ScrollView, Pressable, Share, Switch, Clipboard } from 'react-native';
import {
  Bell, MapPin, Gift, Moon, Store, LogOut, ChevronRight, Copy, ShieldCheck, HelpCircle, BadgeCheck,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';
import { AppText, Badge, Button, Card, Field, Row, Sheet } from '../components/ui';
import { fonts, radius, shadow, spacing } from '../theme';
import { initials } from '../lib/format';

export default function ProfileScreen({ navigation }: any) {
  const { theme, user, mode, toggleTheme, signOut, unread, addresses, toast, refreshUser, token } = useApp();
  const insets = useSafeAreaInsets();
  const [applyOpen, setApplyOpen] = useState(false);
  const [business, setBusiness] = useState('');
  const [gstin, setGstin] = useState('');
  const [city, setCity] = useState(user?.city || '');
  const [busy, setBusy] = useState(false);

  const isDealer = user?.role === 'dealer';
  const approved = user?.dealerStatus === 'approved';

  const copyCode = () => {
    if (!user?.referralCode) return;
    Clipboard.setString(user.referralCode);
    toast('Referral code copied.', 'success');
  };

  const applyDealer = async () => {
    if (!business || !city) {
      toast('Business name and city are required.', 'error');
      return;
    }
    setBusy(true);
    try {
      await api('/dealer/apply', { method: 'POST', token, body: { businessName: business, gstin, city } });
      await refreshUser();
      setApplyOpen(false);
      toast('Application sent. We verify dealer accounts within a day.', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 6, paddingBottom: 30 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ paddingHorizontal: spacing.lg }}>
        <AppText variant="label" color={theme.muted}>Account</AppText>
        <AppText variant="h1" style={{ fontSize: 27 }}>Profile.</AppText>

        <Card style={{ marginTop: 16, padding: 16 }}>
          <Row gap={14}>
            <View style={{
              width: 56, height: 56, borderRadius: 28, backgroundColor: theme.copperSoft,
              alignItems: 'center', justifyContent: 'center',
            }}>
              <AppText style={{ fontFamily: fonts.serifBold, fontSize: 20, color: theme.copperDark }}>
                {initials(user?.name)}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h3">{user?.name}</AppText>
              <AppText style={{ fontSize: 11.5, color: theme.muted, fontFamily: fonts.sans }}>{user?.email}</AppText>
              <Row gap={5} style={{ marginTop: 5 }}>
                <Badge
                  label={approved ? 'Dealer · wholesale' : isDealer ? `Dealer · ${user?.dealerStatus}` : 'Customer'}
                  tone={approved ? 'success' : isDealer ? 'warning' : 'neutral'}
                />
                {user?.city ? <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans }}>{user.city}</AppText> : null}
              </Row>
            </View>
          </Row>
        </Card>

        <Card style={{ marginTop: 12, padding: 16, backgroundColor: theme.forest }}>
          <Row justify="space-between">
            <View>
              <AppText variant="label" color="#B9DDE3" style={{ fontSize: 8.5 }}>Your referral code</AppText>
              <AppText variant="h2" color="#FFFFFF" style={{ letterSpacing: 2, marginTop: 2 }}>
                {user?.referralCode || '—'}
              </AppText>
            </View>
            <Pressable onPress={copyCode} style={{
              width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(255,255,255,0.14)',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Copy size={15} color="#FFFFFF" />
            </Pressable>
          </Row>
          <AppText style={{ fontSize: 10.5, color: '#B9DDE3', fontFamily: fonts.sans, marginTop: 8 }}>
            Friends get 5% off their first order. You earn ₹250 credit after their delivery.
          </AppText>
          <Pressable
            onPress={() => Share.share({
              message: `We buy our water purifier spares from AquaNest. Use my code ${user?.referralCode} for 5% off: https://aquanest.in`,
            })}
            style={{ marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 5 }}
          >
            <Gift size={12} color="#FFFFFF" />
            <AppText style={{ fontSize: 10.5, color: '#FFFFFF', fontFamily: fonts.sansSemi }}>Share invite</AppText>
          </Pressable>
        </Card>

        {!isDealer || !approved ? (
          <Pressable
            onPress={() => setApplyOpen(true)}
            style={{
              marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 12,
              backgroundColor: theme.copperSoft, borderRadius: radius.lg, padding: 14,
            }}
          >
            <Store size={18} color={theme.copperDark} />
            <View style={{ flex: 1 }}>
              <AppText variant="h3" style={{ fontSize: 12.5, color: theme.copperDark }}>
                {isDealer ? 'Application under review' : 'Become a dealer'}
              </AppText>
              <AppText style={{ fontSize: 10.5, color: theme.copperDark, fontFamily: fonts.sans }}>
                {isDealer ? 'We will notify you once approved.' : 'Wholesale pricing, up to 30% off retail.'}
              </AppText>
            </View>
            {!isDealer ? <ChevronRight size={15} color={theme.copperDark} /> : null}
          </Pressable>
        ) : null}

        <View style={{ marginTop: 22 }}>
          <AppText variant="label" color={theme.muted} style={{ marginBottom: 8 }}>Preferences</AppText>
          <Card padded={false}>
            <MenuRow
              icon={<MapPin size={16} color={theme.copper} />}
              label="Saved addresses"
              hint={`${addresses.length} saved`}
              onPress={() => navigation.navigate('AddressForm')}
            />
            <MenuRow
              icon={<Bell size={16} color={theme.copper} />}
              label="Notifications"
              hint={unread ? `${unread} unread` : 'All caught up'}
              onPress={() => navigation.navigate('Notifications')}
            />
            <MenuRow
              icon={<Moon size={16} color={theme.copper} />}
              label="Dark mode"
              right={
                <Switch
                  value={mode === 'dark'}
                  onValueChange={toggleTheme}
                  trackColor={{ true: theme.copper, false: theme.line }}
                  thumbColor="#FFFFFF"
                />
              }
            />
            <MenuRow
              icon={<ShieldCheck size={16} color={theme.copper} />}
              label="Warranty & invoices"
              hint="12 months active"
              onPress={() => toast('Invoices are emailed with every order.')}
            />
            <MenuRow
              icon={<HelpCircle size={16} color={theme.copper} />}
              label="Help & support"
              hint="Mon–Sat, 9–7"
              onPress={() => toast('Call 020 4100 2211 or reply to any order email.')}
              last
            />
          </Card>
        </View>

        <Button
          label="Sign out"
          variant="outline"
          onPress={async () => {
            await signOut();
            navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
          }}
          style={{ marginTop: 22 }}
          icon={<LogOut size={15} color={theme.ink} />}
        />

        <View style={{ alignItems: 'center', marginTop: 18, gap: 4 }}>
          <AppText style={{ fontSize: 9.5, color: theme.muted, fontFamily: fonts.sans }}>AquaNest · version 1.0.0 (build 12)</AppText>
          <AppText style={{ fontSize: 9, color: theme.muted, fontFamily: fonts.sans }}>Made in Pune · support@aquanest.in</AppText>
        </View>
      </View>

      <Sheet visible={applyOpen} onClose={() => setApplyOpen(false)} title="Dealer application">
        <AppText variant="small" color={theme.muted} style={{ marginBottom: 14 }}>
          We check your GSTIN and business address before enabling wholesale prices.
        </AppText>
        <Field label="Business name" value={business} onChangeText={setBusiness} placeholder="Kulkarni Aqua Traders" />
        <Field label="GSTIN" value={gstin} onChangeText={setGstin} placeholder="27AAKPK4421L1ZP" autoCapitalize="characters" />
        <Field label="City" value={city} onChangeText={setCity} placeholder="Pune" />
        <Button label="Send application" onPress={applyDealer} loading={busy} />
      </Sheet>
    </ScrollView>
  );
}

function MenuRow({
  icon, label, hint, onPress, right, last,
}: { icon: React.ReactNode; label: string; hint?: string; onPress?: () => void; right?: React.ReactNode; last?: boolean }) {
  const { theme } = useApp();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      style={{
        flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 13,
        borderBottomWidth: last ? 0 : 1, borderBottomColor: theme.line,
      }}
    >
      <View style={{
        width: 32, height: 32, borderRadius: 10, backgroundColor: theme.surfaceMuted,
        alignItems: 'center', justifyContent: 'center',
      }}>{icon}</View>
      <AppText variant="small" style={{ flex: 1, fontFamily: fonts.sansMedium, fontSize: 13 }}>{label}</AppText>
      {hint ? <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans }}>{hint}</AppText> : null}
      {right || <ChevronRight size={15} color={theme.muted} />}
    </Pressable>
  );
}
