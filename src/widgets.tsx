import { colorScheme, Text, View, type JSX } from 'nsh';
import { Button, Switch } from 'nsh/base';
import { host } from 'maka/host';

type Content = JSX.Element;
export const currentLocale = () =>
  (globalThis as any)[Symbol.for('maka.workbench.i18n')]?.currentLocale?.() ??
  host.systemLocale ??
  'en';
const labels = {
  'Open Maka': '打开 Maka',
  'Quit Maka': '退出 Maka',
  Reset: '重置',
  'Move left': '左移',
  'Move right': '右移',
};
export const tr = (key: keyof typeof labels) =>
  currentLocale().startsWith('zh') ? labels[key] : key;
const light = () => colorScheme() === 'light';
export const C = {
  get panel() {
    return light() ? '#f5f5f5' : '#222222';
  },
  get card() {
    return light() ? '#ffffff' : '#333333';
  },
  get text() {
    return light() ? '#181818' : '#f4f4f4';
  },
  get muted() {
    return light() ? '#555555' : '#aaaaaa';
  },
  get line() {
    return light() ? '#cccccc' : '#555555';
  },
  accent: '#387ad1',
};
export const radius = (r: number) => r;
export const lineWidth = () => 1;
export const settingsInset = 12;
export function GripDots(p: { color: string }) {
  return <Text style={{ color: p.color }}>⠿</Text>;
}
export function SettingsBody(p: { children?: Content }) {
  return <View style={{ gap: 12 }}>{p.children}</View>;
}
export function SettingsProblem(p: { message: string }) {
  return <Text style={{ color: C.text }}>{p.message}</Text>;
}
export function SettingsSection(p: {
  title: string;
  note?: string;
  trailing?: Content;
  children?: Content;
}) {
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ color: C.text, fontWeight: 'bold' }}>{p.title}</Text>
        {p.trailing}
      </View>
      <If when={!!p.note}>
        <Text style={{ color: C.muted }}>{p.note}</Text>
      </If>
      {p.children}
    </View>
  );
}
export function SettingsButton(p: {
  label: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  tone?: 'quiet';
  onPress(): void;
}) {
  return (
    <Button
      accessibilityLabel={p.accessibilityLabel ?? p.label}
      disabled={p.disabled}
      onPress={p.onPress}
      style={{ padding: 5 }}
    >
      <Text style={{ color: C.text }}>{p.label}</Text>
    </Button>
  );
}
export function SettingsSwitch(p: {
  label: string;
  accessibilityLabel?: string;
  checked: boolean;
  disabled?: boolean;
  trailing?: Content;
  onPress(): void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: settingsInset,
      }}
    >
      <Switch
        accessibilityLabel={p.accessibilityLabel ?? p.label}
        checked={p.checked}
        disabled={p.disabled}
        onChange={p.onPress}
      />
      <Text style={{ color: C.text }}>{p.label}</Text>
      {p.trailing}
    </View>
  );
}
