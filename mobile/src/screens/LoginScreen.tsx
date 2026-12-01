import React, { useState } from 'react';
import { View, Pressable, ScrollView } from 'react-native';
import { Mail, Lock, Eye, EyeOff, ArrowLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { AppText, Button, Field, Row } from '../components/ui';
import { fonts } from '../theme';

export default function LoginScreen({ navigation }: any) {
  const { theme, signIn, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (override?: { email: string; password: string }) => {
    const mail = override?.email ?? email;
    const pass = override?.password ?? password;
    if (!mail || !pass) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const user = await signIn(mail, pass);
      toast(`Welcome back, ${user.name.split(' ')[0]}.`, 'success');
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
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingHorizontal: 22, paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled"
    >
      <Pressable onPress={() => navigation.goBack()} style={{ width: 40, height: 40, justifyContent: 'center' }}>
        <ArrowLeft size={21} color={theme.ink} />
      </Pressable>

      <AppText variant="h1" style={{ marginTop: 18 }}>Welcome back.</AppText>
      <AppText variant="body" color={theme.muted} style={{ marginTop: 6 }}>
        Sign in to track orders, book service or see wholesale rates.
      </AppText>

      <View style={{ marginTop: 28 }}>
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="you@example.com"
          icon={<Mail size={16} color={theme.muted} />}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!show}
          placeholder="••••••••"
          icon={<Lock size={16} color={theme.muted} />}
          error={error}
          onSubmitEditing={() => submit()}
          right={
            <Pressable onPress={() => setShow((s) => !s)} hitSlop={10}>
              {show ? <EyeOff size={17} color={theme.muted} /> : <Eye size={17} color={theme.muted} />}
            </Pressable>
          }
        />
      </View>

      <Button label="Sign in" onPress={() => submit()} loading={busy} style={{ marginTop: 6 }} />

      <Row justify="center" gap={4} style={{ marginTop: 18 }}>
        <AppText variant="small" color={theme.muted}>New here?</AppText>
        <Pressable onPress={() => navigation.navigate('Register')}>
          <AppText variant="small" color={theme.copper} style={{ fontFamily: fonts.sansSemi }}>Create an account</AppText>
        </Pressable>
      </Row>
    </ScrollView>
  );
}
