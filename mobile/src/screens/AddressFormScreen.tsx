import React, { useState } from 'react';
import { View, ScrollView, Pressable } from 'react-native';
import { MapPin, Navigation } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { AppText, Button, Field, Row } from '../components/ui';
import { MapPicker, PickedPlace } from '../components/MapPicker';
import { fonts, radius, spacing } from '../theme';

export default function AddressFormScreen({ navigation }: any) {
  const { theme, user, saveAddress, toast } = useApp();
  const insets = useSafeAreaInsets();
  const [label, setLabel] = useState('Home');
  const [line1, setLine1] = useState('');
  const [line2, setLine2] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [pincode, setPincode] = useState('');
  const [phone, setPhone] = useState(user?.phone || '');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [mapOpen, setMapOpen] = useState(false);

  const onPick = (place: PickedPlace) => {
    setCoords({ lat: place.lat, lng: place.lng });
    if (place.line1) setLine1(place.line1);
    if (place.city) setCity(place.city);
    if (place.state) setState(place.state);
    if (place.pincode) setPincode(place.pincode.replace(/\s/g, '').slice(0, 6));
    setMapOpen(false);
    toast('Location pinned. Check the house number before saving.', 'success');
  };

  const save = () => {
    if (!line1 || !city || !/^\d{6}$/.test(pincode) || !phone) {
      toast('Street, city, six-digit pin code and phone are needed.', 'error');
      return;
    }
    saveAddress({ label, line1, line2, city, state, pincode, phone, ...(coords || {}) });
    toast('Address saved.', 'success');
    navigation.goBack();
  };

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
          <AppText variant="label" color={theme.muted}>Delivery</AppText>
          <AppText variant="h2">New address</AppText>
        </View>
        <View style={{ width: 38 }} />
      </Row>

      <ScrollView contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={() => setMapOpen(true)}
          style={{
            marginTop: 8, borderRadius: radius.lg, borderWidth: 1, borderColor: theme.line,
            backgroundColor: theme.surface, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12,
          }}
        >
          <View style={{
            width: 40, height: 40, borderRadius: 14, backgroundColor: theme.copperSoft,
            alignItems: 'center', justifyContent: 'center',
          }}>
            <MapPin size={18} color={theme.copper} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="h3" style={{ fontSize: 13 }}>
              {coords ? 'Location pinned' : 'Pin on the map'}
            </AppText>
            <AppText style={{ fontSize: 10.5, color: theme.muted, fontFamily: fonts.sans }}>
              {coords ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : 'Street and pin code fill in automatically'}
            </AppText>
          </View>
          <Navigation size={15} color={theme.copper} />
        </Pressable>

        <AppText variant="label" color={theme.muted} style={{ marginTop: 20, marginBottom: 8 }}>Save as</AppText>
        <Row gap={8}>
          {['Home', 'Office', 'Shop'].map((l) => (
            <Pressable
              key={l}
              onPress={() => setLabel(l)}
              style={{
                paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999,
                backgroundColor: label === l ? theme.ink : theme.surface,
                borderWidth: 1, borderColor: label === l ? theme.ink : theme.line,
              }}
            >
              <AppText style={{ fontSize: 11.5, fontFamily: fonts.sansSemi, color: label === l ? theme.bg : theme.inkSoft }}>{l}</AppText>
            </Pressable>
          ))}
        </Row>

        <View style={{ marginTop: 16 }}>
          <Field label="Flat / house, street" value={line1} onChangeText={setLine1} placeholder="402, Lotus Residency, Baner Road" />
          <Field label="Landmark (optional)" value={line2} onChangeText={setLine2} placeholder="Near Balewadi Stadium" />
          <Row gap={10}>
            <View style={{ flex: 1 }}>
              <Field label="City" value={city} onChangeText={setCity} placeholder="Pune" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Pin code" value={pincode} onChangeText={(t) => setPincode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="411045" />
            </View>
          </Row>
          <Field label="State" value={state} onChangeText={setState} placeholder="Maharashtra" />
          <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 98220 00000" />
        </View>
        <AppText style={{ fontSize: 10, color: theme.muted, fontFamily: fonts.sans }}>
          We use this number only for delivery and service calls.
        </AppText>
      </ScrollView>

      <View style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: theme.tabBar,
        borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: spacing.lg,
        paddingTop: 12, paddingBottom: insets.bottom + 12,
      }}>
        <Button label="Save address" onPress={save} />
      </View>

      <MapPicker
        visible={mapOpen}
        onClose={() => setMapOpen(false)}
        initial={coords}
        onPick={onPick}
      />
    </View>
  );
}
