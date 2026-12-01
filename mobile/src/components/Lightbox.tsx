import React, { useRef } from 'react';
import { Animated, Modal, PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { X } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { fonts, radius } from '../theme';

/**
 * Full-screen product viewer with double-tap zoom and drag-to-pan.
 * A single tap toggles the zoom so it also works on the web build.
 */
export function Lightbox({
  visible, source, onClose,
}: { visible: boolean; source: any; onClose: () => void }) {
  const { theme } = useApp();
  const { width, height } = useWindowDimensions();
  const scale = useRef(new Animated.Value(1)).current;
  const translate = useRef(new Animated.ValueXY()).current;
  const zoomed = useRef(false);
  const last = useRef({ x: 0, y: 0 });

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => zoomed.current,
      onPanResponderGrant: () => {
        // @ts-ignore internal value access is fine for a drag offset
        last.current = { x: translate.x.__getValue(), y: translate.y.__getValue() };
      },
      onPanResponderMove: (_, g) => {
        translate.setValue({ x: last.current.x + g.dx, y: last.current.y + g.dy });
      },
    }),
  ).current;

  const toggle = () => {
    zoomed.current = !zoomed.current;
    if (!zoomed.current) translate.setValue({ x: 0, y: 0 });
    Animated.spring(scale, {
      toValue: zoomed.current ? 2.4 : 1,
      useNativeDriver: true,
      speed: 22,
      bounciness: 4,
    }).start();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(12,10,8,0.96)' }}>
        <Pressable
          onPress={onClose}
          style={{ position: 'absolute', top: 52, right: 20, zIndex: 5, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' }}
        >
          <X size={20} color="#fff" />
        </Pressable>
        <Pressable style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }} onPress={toggle}>
          <Animated.View
            {...pan.panHandlers}
            style={{
              width, height: height * 0.8,
              transform: [{ scale }, { translateX: translate.x }, { translateY: translate.y }],
            }}
          >
            <Image source={source} style={{ width: '100%', height: '100%' }} contentFit="contain" />
          </Animated.View>
        </Pressable>
        <View style={{ position: 'absolute', bottom: 44, left: 0, right: 0, alignItems: 'center' }}>
          <Pressable
            onPress={toggle}
            style={{
              backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 14, paddingVertical: 8,
              borderRadius: radius.pill,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 10.5, fontFamily: fonts.sansMedium }}>
              Tap to zoom · drag to pan
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
