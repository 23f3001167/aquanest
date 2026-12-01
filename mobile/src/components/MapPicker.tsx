import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator, Image, Modal, PanResponder, Pressable, ScrollView, TextInput, View,
} from 'react-native';
import * as Location from 'expo-location';
import { MapPin, Navigation, Search, X } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { AppText, Button, Row } from './ui';
import { fonts, radius, spacing } from '../theme';

const TILE = 256;
const Z = 16;

const lon2tile = (lon: number, z = Z) => ((lon + 180) / 360) * 2 ** z;
const lat2tile = (lat: number, z = Z) => {
  const r = (lat * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z;
};
const tile2lon = (x: number, z = Z) => (x / 2 ** z) * 360 - 180;
const tile2lat = (y: number, z = Z) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI;

export type PickedPlace = {
  lat: number;
  lng: number;
  line1: string;
  city: string;
  state: string;
  pincode: string;
};

type Suggestion = { display_name: string; lat: string; lon: string; address?: any };

function TileMap({
  center, onMove, height = 230,
}: { center: { lat: number; lng: number }; onMove: (next: { lat: number; lng: number }) => void; height?: number }) {
  const [size, setSize] = useState({ w: 320, h: height });
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const start = useRef({ x: 0, y: 0 });

  const cx = lon2tile(center.lng);
  const cy = lat2tile(center.lat);

  const responder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
      onPanResponderGrant: () => {
        start.current = { x: 0, y: 0 };
      },
      onPanResponderMove: (_, g) => setDrag({ x: start.current.x + g.dx, y: start.current.y + g.dy }),
      onPanResponderRelease: (_, g) => {
        const nx = lon2tile(center.lng) - g.dx / TILE;
        const ny = lat2tile(center.lat) - g.dy / TILE;
        setDrag({ x: 0, y: 0 });
        onMove({ lat: Math.max(-85, Math.min(85, tile2lat(ny))), lng: tile2lon(nx) });
      },
    }),
  ).current;

  const tiles = useMemo(() => {
    const left = cx - size.w / 2 / TILE;
    const top = cy - size.h / 2 / TILE;
    const list: { key: string; x: number; y: number; left: number; top: number }[] = [];
    for (let tx = Math.floor(left) - 1; tx <= Math.ceil(left) + 1; tx += 1) {
      for (let ty = Math.floor(top) - 1; ty <= Math.ceil(top) + 1; ty += 1) {
        list.push({
          key: `${tx}-${ty}`,
          x: tx,
          y: ty,
          left: (tx - cx) * TILE + size.w / 2,
          top: (ty - cy) * TILE + size.h / 2,
        });
      }
    }
    return list;
  }, [cx, cy, size]);

  return (
    <View
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: height })}
      style={{ height, borderRadius: radius.md, overflow: 'hidden', backgroundColor: '#E0E8E8' }}
      {...responder.panHandlers}
    >
      {tiles.map((t) => (
        <Image
          key={t.key}
          source={{ uri: `https://tile.openstreetmap.org/${Z}/${t.x}/${t.y}.png` }}
          style={{ position: 'absolute', left: t.left + drag.x, top: t.top + drag.y, width: TILE, height: TILE }}
        />
      ))}
      <View pointerEvents="none" style={{ position: 'absolute', left: '50%', top: '50%', marginLeft: -15, marginTop: -30 }}>
        <MapPin size={30} color="#0E7C6B" fill="#0E7C6B" />
      </View>
      <View style={{
        position: 'absolute', right: 6, bottom: 6, backgroundColor: 'rgba(255,255,255,0.86)',
        paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
      }}>
        <AppText style={{ fontSize: 8.5, color: '#33474F' }}>© OpenStreetMap</AppText>
      </View>
    </View>
  );
}

export function MapPicker({
  visible, onClose, initial, onPick,
}: {
  visible: boolean;
  onClose: () => void;
  initial?: { lat?: number; lng?: number } | null;
  onPick: (place: PickedPlace) => void;
}) {
  const { theme, toast } = useApp();
  const [center, setCenter] = useState({
    lat: initial?.lat || 18.5204,
    lng: initial?.lng || 73.8567,
  });
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Suggestion[]>([]);
  const [busy, setBusy] = useState(false);
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    if (visible && initial?.lat && initial?.lng) setCenter({ lat: initial.lat, lng: initial.lng });
  }, [visible, initial?.lat, initial?.lng]);

  const locate = useCallback(async () => {
    setBusy(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        toast('Location permission is off. Search for your area instead.', 'error');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setCenter({ lat: position.coords.latitude, lng: position.coords.longitude });
    } catch {
      toast('Could not read your location. Search for the area instead.', 'error');
    } finally {
      setBusy(false);
    }
  }, [toast]);

  const search = async () => {
    if (query.trim().length < 3) return;
    setBusy(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=6&q=${encodeURIComponent(query)}`,
        { headers: { 'Accept-Language': 'en-IN' } },
      );
      setResults(await res.json());
    } catch {
      toast('Address search is unavailable right now.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setResolving(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${center.lat}&lon=${center.lng}`,
        { headers: { 'Accept-Language': 'en-IN' } },
      );
      const data = await res.json();
      const a = data.address || {};
      const line1 = [a.house_number, a.road || a.neighbourhood || a.suburb].filter(Boolean).join(', ') ||
        String(data.display_name || '').split(',').slice(0, 2).join(',');
      onPick({
        lat: center.lat,
        lng: center.lng,
        line1: line1 || '',
        city: a.city || a.town || a.village || a.county || '',
        state: a.state || '',
        pincode: a.postcode || '',
      });
    } catch {
      onPick({ lat: center.lat, lng: center.lng, line1: '', city: '', state: '', pincode: '' });
    } finally {
      setResolving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: 54, paddingHorizontal: spacing.lg }}>
        <Row justify="space-between" style={{ marginBottom: 12 }}>
          <View>
            <AppText variant="label" color={theme.muted}>Delivery address</AppText>
            <AppText variant="h2">Pin your location</AppText>
          </View>
          <Pressable onPress={onClose} style={{
            width: 38, height: 38, borderRadius: 19, backgroundColor: theme.surface,
            borderWidth: 1, borderColor: theme.line, alignItems: 'center', justifyContent: 'center',
          }}>
            <X size={18} color={theme.ink} />
          </Pressable>
        </Row>

        <Row gap={8} style={{ marginBottom: 10 }}>
          <View style={{
            flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: theme.surface,
            borderWidth: 1, borderColor: theme.line, borderRadius: radius.md, paddingHorizontal: 12, height: 46,
          }}>
            <Search size={15} color={theme.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={search}
              returnKeyType="search"
              placeholder="Area, street or landmark"
              placeholderTextColor={theme.muted}
              style={{ flex: 1, fontFamily: fonts.sans, fontSize: 13.5, color: theme.ink }}
            />
          </View>
          <Pressable onPress={search} style={{
            height: 46, paddingHorizontal: 14, borderRadius: radius.md, backgroundColor: theme.ink,
            alignItems: 'center', justifyContent: 'center',
          }}>
            {busy ? <ActivityIndicator color={theme.bg} size="small" /> : (
              <AppText variant="small" color={theme.bg} style={{ fontFamily: fonts.sansSemi }}>Search</AppText>
            )}
          </Pressable>
        </Row>

        {results.length ? (
          <ScrollView style={{ maxHeight: 150, marginBottom: 8 }} keyboardShouldPersistTaps="handled">
            {results.map((r) => (
              <Pressable
                key={`${r.lat}-${r.lon}`}
                onPress={() => {
                  setCenter({ lat: Number(r.lat), lng: Number(r.lon) });
                  setResults([]);
                  setQuery(r.display_name.split(',')[0]);
                }}
                style={{
                  paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.line,
                  flexDirection: 'row', gap: 8, alignItems: 'center',
                }}
              >
                <MapPin size={13} color={theme.copper} />
                <AppText variant="small" numberOfLines={1} style={{ flex: 1 }}>{r.display_name}</AppText>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <TileMap center={center} onMove={setCenter} />

        <Row justify="space-between" style={{ marginTop: 8 }}>
          <AppText variant="small" color={theme.muted}>
            {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
          </AppText>
          <Pressable onPress={locate} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            <Navigation size={13} color={theme.copper} />
            <AppText variant="small" color={theme.copper} style={{ fontFamily: fonts.sansSemi }}>
              Use my location
            </AppText>
          </Pressable>
        </Row>

        <AppText variant="small" color={theme.muted} style={{ marginTop: 10 }}>
          Drag the map so the pin sits on your building. The street and pin code are filled in for you.
        </AppText>

        <Button
          label={resolving ? 'Reading address…' : 'Confirm this location'}
          onPress={confirm}
          loading={resolving}
          style={{ marginTop: 16 }}
        />
      </View>
    </Modal>
  );
}
