import { useLanguage } from '@/i18n';
import { router } from 'expo-router';
import { Button } from 'heroui-native/button';
import { Card } from 'heroui-native/card';
import { Input } from 'heroui-native/input';
import { Label } from 'heroui-native/label';
import { TextField } from 'heroui-native/text-field';
import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import Animated, {
  FadeInDown,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useWallet } from './session';

const paths = {
  language: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-8 9 0 18 8-9 0-18',
  home: 'M3 10 12 3l9 7v10H15v-6H9v6H3Z',
  wallet: 'M20 8V6H5a2 2 0 0 1 0-4h12v4M3 4v15q0 2 2 2h15v-5m1-6h-5a3 3 0 0 0 0 6h5Z',
  plus: 'M12 5v14M5 12h14',
  chart: 'M4 20v-7h3v7zm7 0V4h3v16zm7 0V9h3v11z',
  ai: 'M10 3q1 9 9 10-8 1-9 9-1-8-8-9 7-1 8-10ZM19 2v6m-3-3h6',
  bank: 'M2 9l10-6 10 6ZM5 12v6m7-6v6m7-6v6M3 21h18',
  credit: 'M2 5h20v14H2ZM2 10h20M5 15h4',
  cash: 'M2 5h20v14H2ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.1M19 12h.1',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  eye: 'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  lock: 'M5 10h14v11H5ZM8 10V7a4 4 0 1 1 8 0v3',
  account: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
  theme: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18ZM12 3v18',
  income: 'M19 5 5 19M18 19H5V6',
  expense: 'M5 19 19 5M6 5h13v13',
  payment: 'M3 8h17l-4-4M21 16H4l4 4',
  drive: 'M8 3h8l7 13-4 5H5l-4-5ZM8 3l7 13m1-13L6 21m-5-5h22',
};
export type SymbolName = keyof typeof paths | 'ewallet';
export function Icon({
  name,
  color,
  size = 22,
}: {
  name: SymbolName;
  color: string;
  size?: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d={paths[name === 'ewallet' ? 'wallet' : name]}
        stroke={color}
        strokeWidth={1.85}
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="none"
      />
    </Svg>
  );
}
export const line = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const;
export function T({
  children,
  color,
  size = 15,
  bold = false,
  selectable = false,
}: {
  children: ReactNode;
  color?: string;
  size?: number;
  bold?: boolean;
  selectable?: boolean;
}) {
  const { c } = useWallet();
  return (
    <Text
      selectable={selectable}
      style={{
        fontSize: size,
        lineHeight: Math.ceil(size * 1.4),
        color: color ?? c.ink,
        fontFamily: bold ? 'InterBold' : 'Inter',
        letterSpacing: -size * 0.025,
        flexShrink: 1,
      }}
    >
      {children}
    </Text>
  );
}
export function Rise({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <Animated.View
      entering={FadeInDown.duration(310).delay(delay).reduceMotion(ReduceMotion.System)}
      layout={LinearTransition.duration(240)}
      style={{ gap: 14 }}
    >
      {children}
    </Animated.View>
  );
}
export function Tap({
  children,
  onPress,
  style,
  label,
}: {
  children: ReactNode;
  onPress: () => void;
  style?: ViewStyle;
  label?: string;
}) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={5}
      onPress={onPress}
      onPressIn={() => {
        scale.set(withSpring(0.96, { damping: 19, stiffness: 410 }));
      }}
      onPressOut={() => {
        scale.set(withSpring(1, { damping: 13, stiffness: 350 }));
      }}
    >
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}
export function Page({
  title,
  back = false,
  action,
  children,
}: {
  title: ReactNode;
  back?: boolean;
  action?: ReactNode;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  const { c } = useWallet();
  return (
    <SafeAreaView
      edges={back ? ['top', 'bottom'] : ['top']}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            gap: 16,
            paddingHorizontal: 19,
            paddingTop: 12,
            paddingBottom: 44,
            maxWidth: 620,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <View style={[line, { minHeight: 46 }]}>
            {back && (
              <Tap
                label={t('common.back')}
                onPress={closePage}
                style={{ backgroundColor: c.panel, padding: 11, borderRadius: 24 }}
              >
                <Icon name="back" color={c.ink} />
              </Tap>
            )}
            <View style={{ flex: 1 }}>
              {typeof title === 'string' ? (
                <T bold size={22}>
                  {title}
                </T>
              ) : (
                title
              )}
            </View>
            {action}
          </View>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
export function closePage() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
export function Action({
  title,
  onPress,
  soft = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  soft?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button
      variant={soft ? 'secondary' : 'primary'}
      size="lg"
      isDisabled={disabled}
      onPress={onPress}
    >
      <Button.Label style={{ fontFamily: 'InterBold' }}>{title}</Button.Label>
    </Button>
  );
}
export function Panel({ children, color }: { children: ReactNode; color?: string }) {
  const { c } = useWallet();
  return (
    <Card style={{ backgroundColor: color ?? c.panel, borderRadius: 22, padding: 18 }}>
      <Card.Body style={{ gap: 12 }}>{children}</Card.Body>
    </Card>
  );
}
export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { c } = useWallet();
  return (
    <TextField>
      <Label>
        <Label.Text style={{ fontFamily: 'InterBold', color: c.ink }}>{label}</Label.Text>
      </Label>
      <Input
        {...props}
        style={{ fontFamily: 'Inter', color: c.ink, backgroundColor: c.panel, minHeight: 52 }}
      />
    </TextField>
  );
}
export function Section({
  title,
  link,
  onPress,
}: {
  title: string;
  link?: string;
  onPress?: () => void;
}) {
  const { c } = useWallet();
  return (
    <View style={[line, { justifyContent: 'space-between', marginTop: 5 }]}>
      <T bold size={18}>
        {title}
      </T>
      {onPress && (
        <Tap onPress={onPress} style={{ paddingVertical: 8 }}>
          <T bold color={c.mint} size={14}>
            {link}
          </T>
        </Tap>
      )}
    </View>
  );
}
export function Choices<Item extends string>({
  items,
  labelFor,
  value,
  onChange,
}: {
  items: Item[];
  labelFor?: (item: Item) => string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((item) => (
        <Button
          key={item}
          size="sm"
          variant={item === value ? 'primary' : 'secondary'}
          onPress={() => onChange(item)}
        >
          <Button.Label style={{ fontFamily: 'InterBold' }}>
            {labelFor ? labelFor(item) : item}
          </Button.Label>
        </Button>
      ))}
    </View>
  );
}
export function Row({
  title,
  sub,
  icon,
  right,
  onPress,
  negative = false,
}: {
  title: string;
  sub?: string;
  icon: SymbolName;
  right?: ReactNode;
  onPress?: () => void;
  negative?: boolean;
}) {
  const { c } = useWallet();
  const content = (
    <View style={[line, { paddingVertical: 11, borderBottomWidth: 0.6, borderColor: c.line }]}>
      <View style={{ padding: 11, borderRadius: 15, backgroundColor: negative ? c.lilac : c.tint }}>
        <Icon name={icon} color={negative ? c.purple : c.mint} />
      </View>
      <View style={{ flex: 1 }}>
        <T bold>{title}</T>
        {sub && (
          <T size={12} color={c.muted}>
            {sub}
          </T>
        )}
      </View>
      {right ?? (onPress && <Icon name="next" color={c.muted} size={17} />)}
    </View>
  );
  return onPress ? <Tap onPress={onPress}>{content}</Tap> : content;
}
