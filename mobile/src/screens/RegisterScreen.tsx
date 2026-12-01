import React, { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { ArrowLeft, Building2, Mail, Phone, Lock, UserRound, Gift } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { AppText, Button, Field, Row } from '../components/ui';
import { fonts, radius } from '../theme';

export default function RegisterScreen({ navigation, route }: any) {
  const { theme, signUp, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [role, setRole] = useState<'customer' | 'dealer'>(route?.params?.role === 'dealer' ? 'dealer' : 'customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [business, setBusiness] = useState('');
  const [gstin, setGstin] = useState('');
  const [city, setCity] = useState('');
  const [referral, setReferral] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!name || !email || !password) {
      setError('Name, email and password are required.');
      return;
    }
    if (role === 'dealer' && (!business || !city)) {
      setError('Add your business name and city so we can verify the account.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await signUp({
        name, email, phone, password, role,
        businessName: business || undefined,
        gstin: gstin || undefined,
        city: city || undefined,
        referral: referral || undefined,
      });
      toast(role === 'dealer' ? 'Application sent. We review dealer accounts within a day.' : 'Account created. Happy hydrating!', 'success');
      navigation.reset({ index: 0, routes: [{ name: 'Tabs' }] });
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 22, paddingBottom: 44 }}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable onPress={() => navigation.goBack()} style={{ width: 40, height: 40, justifyContent: 'center' }}>
        <ArrowLeft size={21} color={theme.ink} />
      </Pressable>

      <AppText variant="h1" style={{ marginTop: 14 }}>Join AquaNest.</AppText>
      <AppText variant="body" color={theme.muted} style={{ marginTop: 6 }}>
        One account for shopping, service visits and warranty records.
      </AppText>

      <View style={{
        flexDirection: 'row', backgroundColor: theme.surfaceMuted, padding: 4, borderRadius: radius.md,
        marginTop: 22, marginBottom: 18,
      }}>
        {(['customer', 'dealer'] as const).map((r) => (
          <Pressable
            key={r}
            onPress={() => setRole(r)}
            style={{
              flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: 'center',
              backgroundColor: role === r ? theme.surface : 'transparent',
            }}
          >
            <AppText variant="small" color={role === r ? theme.ink : theme.muted} style={{ fontFamily: fonts.sansSemi }}>
              {r === 'customer' ? 'I am a customer' : 'I am a dealer'}
            </AppText>
          </Pressable>
        ))}
      </View>

      {role === 'dealer' ? (
        <Row gap={8} style={{
          backgroundColor: theme.forestSoft, padding: 12, borderRadius: radius.md, marginBottom: 16, alignItems: 'flex-start',
        }}>
          <Building2 size={16} color={theme.forest} style={{ marginTop: 2 }} />
          <AppText variant="small" color={theme.forest} style={{ flex: 1, fontSize: 11.5 }}>
            Dealer accounts are verified by our team. Once approved you will see wholesale pricing and bulk minimums.
          </AppText>
        </Row>
      ) : null}

      <Field label="Full name" value={name} onChangeText={setName} placeholder="Rohit Sharma" icon={<UserRound size={16} color={theme.muted} />} />
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="you@example.com" icon={<Mail size={16} color={theme.muted} />} />
      <Field label="Mobile" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 98220 00000" icon={<Phone size={16} color={theme.muted} />} />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters" icon={<Lock size={16} color={theme.muted} />} />

      {role === 'dealer' ? (
        <>
          <Field label="Business name" value={business} onChangeText={setBusiness} placeholder="Kulkarni Aqua Traders" icon={<Building2 size={16} color={theme.muted} />} />
          <Field label="GSTIN (optional)" value={gstin} onChangeText={setGstin} autoCapitalize="characters" placeholder="27AAKPK4421L1ZP" />
          <Field label="City" value={city} onChangeText={setCity} placeholder="Pune" />
        </>
      ) : null}

      <Field label="Referral code (optional)" value={referral} onChangeText={setReferral} autoCapitalize="characters" placeholder="ROHIT6734" icon={<Gift size={16} color={theme.muted} />} />

      {error ? (
        <AppText variant="small" color={theme.danger} style={{ marginBottom: 10 }}>{error}</AppText>
      ) : null}

      <Button label={role === 'dealer' ? 'Apply for a dealer account' : 'Create account'} onPress={submit} loading={busy} />

      <Pressable onPress={() => navigation.navigate('Login')} style={{ alignItems: 'center', marginTop: 18 }}>
        <AppText variant="small" color={theme.muted}>
          Already have an account? <AppText variant="small" color={theme.copper} style={{ fontFamily: fonts.sansSemi }}>Sign in</AppText>
        </AppText>
      </Pressable>
      <View style={{ height: insets.bottom }} />
    </ScrollView>
  );
}
