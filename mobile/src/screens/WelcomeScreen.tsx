import React from 'react';
import { View, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Image } from 'expo-image';
import { ShieldCheck, Droplets, Truck } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { AppText, Button, Row } from '../components/ui';
import { productImage } from '../assets/products';
import { fonts, radius, shadow } from '../theme';
import { inr } from '../lib/format';

export default function WelcomeScreen({ navigation }: any) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top + 14 }}>
      <Row justify="space-between" style={{ paddingHorizontal: 22 }}>
        <View>
          <AppText style={{ fontFamily: fonts.serifBold, fontSize: 20, letterSpacing: 1.5, color: theme.ink }}>
            AQUANEST
          </AppText>
          <AppText variant="label" color={theme.muted} style={{ fontSize: 8.5 }}>Water care · since 2019</AppText>
        </View>
        <View style={{
          borderWidth: 1, borderColor: theme.line, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5,
        }}>
          <AppText variant="label" color={theme.muted} style={{ fontSize: 8.5 }}>Pune, IN</AppText>
        </View>
      </Row>

      <View style={{ paddingHorizontal: 22, marginTop: 34 }}>
        <AppText variant="display" style={{ fontSize: 44, lineHeight: 48 }}>
          Water,{'\n'}perfected.
        </AppText>
        <AppText variant="body" color={theme.inkSoft} style={{ marginTop: 12, maxWidth: 300 }}>
          Purifiers, dispensers and spares built for Indian water — installed by people who answer the phone.
        </AppText>
      </View>

      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 22, marginVertical: 10 }}>
        <LinearGradient
          colors={['#1B3A42', '#16272E']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ borderRadius: 28, padding: 20, overflow: 'hidden', ...shadow(theme, 1.4) }}
        >
          <View style={{ flexDirection: 'row' }}>
            <View style={{ flex: 1, justifyContent: 'space-between' }}>
              <View>
                <AppText variant="label" color="#D2E2E4" style={{ fontSize: 8.5 }}>The everyday pick</AppText>
                <AppText variant="h2" color="#FFFFFF" style={{ marginTop: 4 }}>Pure 7</AppText>
                <AppText variant="small" color="#C3DEE2" style={{ marginTop: 2 }}>RO + UV + UF · 7 litres</AppText>
              </View>
              <View style={{ marginTop: 16 }}>
                <AppText variant="small" color="#C3DEE2" style={{ fontSize: 10 }}>Starting at</AppText>
                <AppText variant="h2" color="#FFFFFF">{inr(8499)}</AppText>
              </View>
            </View>
            <Image
              source={productImage('pure-7.jpg')}
              style={{ width: 140, height: 150, marginRight: -16, marginTop: -6 }}
              contentFit="contain"
            />
          </View>
          <Row gap={6} style={{ marginTop: 14 }}>
            {['7-stage', 'Mineral+', '1 yr warranty'].map((t) => (
              <View key={t} style={{
                borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', borderRadius: 999,
                paddingHorizontal: 9, paddingVertical: 4,
              }}>
                <AppText style={{ fontSize: 9.5, color: '#E6EEEF', fontFamily: fonts.sansMedium }}>{t}</AppText>
              </View>
            ))}
          </Row>
        </LinearGradient>
      </View>

      <View style={{ paddingHorizontal: 22, gap: 14 }}>
        <Row gap={18}>
          {[
            { icon: <ShieldCheck size={16} color={theme.copper} />, label: 'Genuine spares' },
            { icon: <Droplets size={16} color={theme.copper} />, label: 'Free installation' },
            { icon: <Truck size={16} color={theme.copper} />, label: '48-hr service' },
          ].map((f) => (
            <Row key={f.label} gap={6}>
              {f.icon}
              <AppText variant="small" color={theme.inkSoft} style={{ fontSize: 11 }}>{f.label}</AppText>
            </Row>
          ))}
        </Row>

        <Button label="Create an account" onPress={() => navigation.navigate('Register')} />
        <Pressable onPress={() => navigation.navigate('Login')} style={{ alignItems: 'center', paddingVertical: 6 }}>
          <AppText variant="small" color={theme.inkSoft}>
            Already with us? <AppText variant="small" color={theme.copper} style={{ fontFamily: fonts.sansSemi }}>Sign in</AppText>
          </AppText>
        </Pressable>
      </View>
      <View style={{ height: insets.bottom + 18 }} />
    </View>
  );
}
