import React, { useEffect, useRef } from 'react';
import {
  ActivityIndicator, Animated, Modal, Pressable, ScrollView, StyleSheet, Text,
  TextInput, TextInputProps, View, ViewStyle, StyleProp, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { fonts, radius, shadow, spacing } from '../theme';

type TextVariant = 'display' | 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'label' | 'price';
type TextProps = {
  children?: React.ReactNode;
  variant?: TextVariant;
  color?: string;
  style?: any;
  numberOfLines?: number;
  center?: boolean;
};

export function AppText({ children, variant = 'body', color, style, numberOfLines, center }: TextProps) {
  const { theme } = useApp();
  const map: Record<TextVariant, any> = {
    display: { fontFamily: fonts.serifBold, fontSize: 38, lineHeight: 42, letterSpacing: -1 },
    h1: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 34, letterSpacing: -0.6 },
    h2: { fontFamily: fonts.serif, fontSize: 21, lineHeight: 27, letterSpacing: -0.3 },
    h3: { fontFamily: fonts.sansSemi, fontSize: 16, lineHeight: 22 },
    body: { fontFamily: fonts.sans, fontSize: 14.5, lineHeight: 21 },
    small: { fontFamily: fonts.sans, fontSize: 12.5, lineHeight: 18 },
    label: {
      fontFamily: fonts.sansSemi, fontSize: 10.5, lineHeight: 14,
      letterSpacing: 1.4, textTransform: 'uppercase',
    },
    price: { fontFamily: fonts.sansBold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  };
  return (
    <Text
      numberOfLines={numberOfLines}
      style={[map[variant], { color: color || theme.ink }, center && { textAlign: 'center' }, style]}
    >
      {children}
    </Text>
  );
}

export function Screen({
  children, scroll = true, padded = true, style, refreshControl,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  padded?: boolean;
  style?: ViewStyle;
  refreshControl?: React.ReactElement;
}) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  const body = (
    <View style={[{ paddingHorizontal: padded ? spacing.lg : 0, flexGrow: 1 }, style]}>{children}</View>
  );
  if (!scroll) {
    return <View style={{ flex: 1, backgroundColor: theme.bg, paddingTop: insets.top * 0.2 }}>{body}</View>;
  }
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingBottom: 42 + insets.bottom, paddingTop: 6 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={refreshControl}
    >
      {body}
    </ScrollView>
  );
}

export function Row({
  children, gap = 8, style, align = 'center', justify,
}: {
  children: React.ReactNode; gap?: number; style?: StyleProp<ViewStyle>;
  align?: ViewStyle['alignItems']; justify?: ViewStyle['justifyContent'];
}) {
  return <View style={[{ flexDirection: 'row', alignItems: align, justifyContent: justify, gap }, style]}>{children}</View>;
}

export function Divider({ style }: { style?: ViewStyle }) {
  const { theme } = useApp();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: theme.line }, style]} />;
}

type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: 'primary' | 'dark' | 'ghost' | 'outline' | 'danger';
  size?: 'md' | 'lg' | 'sm';
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  full?: boolean;
};

export function Button({
  label, onPress, variant = 'primary', size = 'md', icon, loading, disabled, style, full = true,
}: ButtonProps) {
  const { theme } = useApp();
  const palette = {
    primary: { bg: theme.copper, fg: '#FFFFFF', border: 'transparent' },
    dark: { bg: theme.ink, fg: theme.bg, border: 'transparent' },
    ghost: { bg: 'transparent', fg: theme.copper, border: 'transparent' },
    outline: { bg: 'transparent', fg: theme.ink, border: theme.line },
    danger: { bg: theme.dangerSoft, fg: theme.danger, border: 'transparent' },
  }[variant];
  const heights = { sm: 38, md: 48, lg: 54 }[size];
  const [scale] = React.useState(new Animated.Value(1));
  const press = (to: number) =>
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 40, bounciness: 0 }).start();

  return (
    <Animated.View style={[{ transform: [{ scale }] }, full && { alignSelf: 'stretch' }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={() => press(0.975)}
        onPressOut={() => press(1)}
        disabled={disabled || loading}
        style={{
          height: heights,
          borderRadius: radius.md,
          backgroundColor: palette.bg,
          borderWidth: variant === 'outline' ? 1 : 0,
          borderColor: palette.border,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'row',
          gap: 8,
          opacity: disabled ? 0.45 : 1,
          paddingHorizontal: 18,
        }}
      >
        {loading ? (
          <ActivityIndicator color={palette.fg} size="small" />
        ) : (
          <>
            {icon}
            <Text style={{ fontFamily: fonts.sansSemi, fontSize: size === 'sm' ? 13 : 14.5, color: palette.fg }}>
              {label}
            </Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function IconButton({
  children, onPress, size = 42, style, badge,
}: {
  children: React.ReactNode; onPress?: () => void; size?: number; style?: ViewStyle; badge?: number;
}) {
  const { theme } = useApp();
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={{
        width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, ...style,
      }}
    >
      {children}
      {badge ? (
        <View style={{
          position: 'absolute', top: -3, right: -3, minWidth: 17, height: 17, paddingHorizontal: 4,
          borderRadius: 9, backgroundColor: theme.copper, alignItems: 'center', justifyContent: 'center',
        }}>
          <Text style={{ color: '#fff', fontSize: 9.5, fontFamily: fonts.sansBold }}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Card({
  children, style, onPress, padded = true,
}: {
  children: React.ReactNode; style?: ViewStyle; onPress?: () => void; padded?: boolean;
}) {
  const { theme } = useApp();
  const base: ViewStyle = {
    backgroundColor: theme.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: theme.line,
    padding: padded ? spacing.lg : 0, ...shadow(theme, 0.8),
  };
  if (!onPress) return <View style={[base, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.94 }]}>
      {children}
    </Pressable>
  );
}

export function Badge({
  label, tone = 'neutral', style,
}: { label: string; tone?: 'neutral' | 'copper' | 'success' | 'warning' | 'danger'; style?: ViewStyle }) {
  const { theme } = useApp();
  const tones = {
    neutral: { bg: theme.surfaceMuted, fg: theme.inkSoft },
    copper: { bg: theme.copperSoft, fg: theme.copperDark },
    success: { bg: theme.successSoft, fg: theme.success },
    warning: { bg: theme.warningSoft, fg: theme.warning },
    danger: { bg: theme.dangerSoft, fg: theme.danger },
  }[tone];
  return (
    <View style={[{
      backgroundColor: tones.bg, paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill,
      alignSelf: 'flex-start',
    }, style]}>
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: 10.5, color: tones.fg, letterSpacing: 0.2 }}>{label}</Text>
    </View>
  );
}

export function Field({
  label, error, icon, style, inputStyle, right, ...props
}: TextInputProps & { label?: string; error?: string; icon?: React.ReactNode; inputStyle?: any; right?: React.ReactNode }) {
  const { theme } = useApp();
  const [focused, setFocused] = React.useState(false);
  return (
    <View style={{ gap: 6, marginBottom: 14 }}>
      {label ? <AppText variant="label" color={theme.muted}>{label}</AppText> : null}
      <View style={{
        flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: theme.surface,
        borderRadius: radius.md, borderWidth: 1, borderColor: error ? theme.danger : focused ? theme.copper : theme.line,
        paddingHorizontal: 14, minHeight: 50,
      }}>
        {icon}
        <TextInput
          {...props}
          onFocus={(e) => { setFocused(true); props.onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); props.onBlur?.(e); }}
          placeholderTextColor={theme.muted}
          style={[{
            flex: 1, fontFamily: fonts.sans, fontSize: 14.5, color: theme.ink, paddingVertical: 12,
          }, inputStyle]}
        />
        {right}
      </View>
      {error ? <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: theme.danger }}>{error}</Text> : null}
    </View>
  );
}

export function SectionHeader({
  title, action, onAction, style,
}: { title: string; action?: string; onAction?: () => void; style?: ViewStyle }) {
  const { theme } = useApp();
  return (
    <Row justify="space-between" align="flex-end" style={[{ marginBottom: 12 }, style]}>
      <AppText variant="h2">{title}</AppText>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Text style={{ fontFamily: fonts.sansSemi, fontSize: 12.5, color: theme.copper }}>{action}</Text>
        </Pressable>
      ) : null}
    </Row>
  );
}

export function EmptyState({
  title, body, icon, action,
}: { title: string; body: string; icon?: React.ReactNode; action?: React.ReactNode }) {
  const { theme } = useApp();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 48, gap: 10 }}>
      {icon ? (
        <View style={{
          width: 64, height: 64, borderRadius: 32, backgroundColor: theme.copperSoft,
          alignItems: 'center', justifyContent: 'center', marginBottom: 4,
        }}>{icon}</View>
      ) : null}
      <AppText variant="h3" center>{title}</AppText>
      <AppText variant="small" color={theme.muted} center style={{ maxWidth: 280 }}>{body}</AppText>
      {action ? <View style={{ marginTop: 10 }}>{action}</View> : null}
    </View>
  );
}

export function Stepper({
  value, onChange, min = 1, max = 99, compact,
}: { value: number; onChange: (v: number) => void; min?: number; max?: number; compact?: boolean }) {
  const { theme } = useApp();
  const size = compact ? 28 : 34;
  const btn = (label: string, disabled: boolean, delta: number) => (
    <Pressable
      disabled={disabled}
      onPress={() => onChange(value + delta)}
      style={{
        width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center',
        backgroundColor: disabled ? theme.surfaceMuted : theme.bgAlt, opacity: disabled ? 0.5 : 1,
      }}
    >
      <Text style={{ fontFamily: fonts.sansSemi, fontSize: compact ? 15 : 17, color: theme.ink }}>{label}</Text>
    </Pressable>
  );
  return (
    <Row gap={compact ? 8 : 12}>
      {btn('−', value <= min, -1)}
      <AppText variant="h3" style={{ minWidth: compact ? 18 : 24, textAlign: 'center' }}>{value}</AppText>
      {btn('+', value >= max, 1)}
    </Row>
  );
}

export function Sheet({
  visible, onClose, children, title,
}: { visible: boolean; onClose: () => void; children: React.ReactNode; title?: string }) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: theme.overlay }} onPress={onClose} />
      <View style={{
        backgroundColor: theme.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26,
        paddingHorizontal: spacing.lg, paddingTop: 16, paddingBottom: 20 + insets.bottom,
        maxHeight: '88%', marginTop: -30,
      }}>
        <View style={{
          width: 42, height: 4, borderRadius: 3, backgroundColor: theme.line, alignSelf: 'center', marginBottom: 14,
        }} />
        <Row justify="space-between" style={{ marginBottom: 12 }}>
          {title ? <AppText variant="h2">{title}</AppText> : <View />}
          <IconButton size={34} onPress={onClose}><X size={17} color={theme.ink} /></IconButton>
        </Row>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function Toasts() {
  const { toasts, theme, dismissToast } = useApp();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 96, gap: 8 }}>
      {toasts.map((t) => (
        <Pressable
          key={t.id}
          onPress={() => dismissToast(t.id)}
          style={{
            backgroundColor: t.tone === 'error' ? theme.danger : t.tone === 'success' ? theme.forest : theme.ink,
            borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 16,
            flexDirection: 'row', alignItems: 'center', gap: 10, ...shadow(theme, 1),
          }}
        >
          <Text style={{ color: '#FFFFFF', fontFamily: fonts.sansMedium, fontSize: 13.5, flex: 1 }}>{t.message}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function useFadeIn(delay = 0) {
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(value, { toValue: 1, duration: 420, delay, useNativeDriver: true }).start();
  }, [delay, value]);
  return {
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
  };
}
