/*
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */
import { cleanup, host, signal, Text, View, type ViewRef } from 'nsh';
import { createToolbarDragController, type ToolbarDragPreview } from './drag';
import {
  GripDots,
  SettingsBody,
  SettingsButton,
  SettingsProblem,
  SettingsSection,
  SettingsSwitch,
  settingsInset,
  C,
  lineWidth,
  radius,
  currentLocale,
  tr,
} from './widgets';
import { metrics, move, slots, type Layout, type Slot } from './layout';
import { trayLayout, type TrayLayout, type Command } from './trayLayout';
export const loc = (en: string, zh: string) =>
  currentLocale().startsWith('zh') ? zh : en;
const name = (id: Slot) =>
  ({
    group: loc('Collapsible icons', '图标折叠区'),
    cpu: 'CPU',
    memory: loc('Memory', '内存'),
    disk: loc('Startup disk', '启动盘'),
    battery: loc('Battery', '电量'),
    trio: loc('Ring group', '圆环组'),
  })[id];
function Track<T extends Slot>(props: {
  items: T[];
  change(items: T[]): void;
  rings?: boolean;
}) {
  const selected = signal<T | null>(null);
  const preview = signal<ToolbarDragPreview<T> | null>(null);
  const refs = new Map<T, ViewRef>();
  let track: ViewRef | null = null;
  const drag = createToolbarDragController<T>({
    onPreview: preview.set,
    onCommit: (id, index) =>
      props.change(
        move(
          props.items,
          id,
          index - (index > props.items.indexOf(id) ? 1 : 0),
        ),
      ),
  });
  cleanup(() => drag.cancel());
  async function measure() {
    const [box, ...boxes] = await Promise.all([
      track?.measure(),
      ...props.items.map((id) => refs.get(id)?.measure()),
    ]);
    if (!box || boxes.some((b) => !b)) return null;
    return {
      left: box.pagePosition.x,
      top: box.pagePosition.y,
      width: box.bounds.size.width,
      height: box.bounds.size.height,
      spacer: null,
      slots: boxes.map((b) => ({
        left: b!.pagePosition.x,
        width: b!.bounds.size.width,
      })),
    };
  }
  const index = () =>
    selected() === null ? -1 : props.items.indexOf(selected()!);
  const step = (d: number) => {
    if (selected()) props.change(move(props.items, selected()!, index() + d));
  };
  return (
    <View
      style={{ paddingHorizontal: settingsInset, paddingVertical: 12, gap: 8 }}
    >
      <View
        ref={(r) => {
          track = r;
        }}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          minHeight: 44,
          padding: 6,
          gap: 4,
          backgroundColor: C.panel,
          borderWidth: lineWidth(),
          borderColor: C.line,
          borderRadius: radius(14),
        }}
      >
        <Each<T> of={props.items} key={(id: T) => id}>
          {(item) => {
            const id = item();
            return (
              <View
                role="button"
                accessibilityLabel={name(id)}
                ref={(r) => {
                  if (r) refs.set(id, r);
                  else refs.delete(id);
                }}
                onPress={() => selected.set(id)}
                onMoveShouldSetResponder={(_e, g) => Math.hypot(g.dx, g.dy) > 4}
                onResponderTerminationRequest={() => false}
                onResponderGrant={(e) => {
                  selected.set(id);
                  drag.start(id, props.items.indexOf(id), e, measure());
                  return true;
                }}
                onResponderMove={(e) => drag.move(e)}
                onResponderRelease={(e) => drag.release(e)}
                onResponderTerminate={() => drag.cancel()}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                  paddingHorizontal: 5,
                  height: 30,
                  minWidth: 0,
                  flexShrink: 1,
                  borderWidth: lineWidth(),
                  borderColor: selected() === id ? C.accent : C.line,
                  backgroundColor: C.card,
                  borderRadius: radius(8),
                  cursor: 'grab',
                }}
              >
                <GripDots color={C.muted} />
                <Text style={{ fontSize: 12, color: C.text, flexShrink: 1 }}>
                  {name(id)}
                </Text>
              </View>
            );
          }}
        </Each>
        <If when={preview() !== null}>
          <View
            style={[
              {
                position: 'absolute',
                top: 4,
                bottom: 4,
                left: preview()?.indicatorX ?? 0,
                width: 2,
                backgroundColor: C.accent,
              },
              { pointerEvents: 'none' },
            ]}
          />
        </If>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        <SettingsButton
          label={tr('Move left')}
          tone="quiet"
          disabled={index() <= 0}
          onPress={() => step(-1)}
        />
        <SettingsButton
          label={tr('Move right')}
          tone="quiet"
          disabled={index() < 0 || index() >= props.items.length - 1}
          onPress={() => step(1)}
        />
      </View>
    </View>
  );
}
interface TrayProps {
  tray(): TrayLayout;
  changeTray(patch: Partial<TrayLayout>): void;
  ready(): boolean;
}
function Management(props: TrayProps) {
  const prefs = props.tray,
    change = props.changeTray,
    ready = props.ready;
  const failure = signal('');
  const command = (id: Command) =>
    id === 'open'
      ? tr('Open Maka')
      : id === 'quit'
        ? tr('Quit Maka')
        : loc('Hide window', '隐藏窗口');
  return (
    <>
      <SettingsSection title={loc('System menu bar', '系统菜单栏')}>
        <View
          style={{
            paddingHorizontal: settingsInset,
            paddingVertical: 8,
            alignItems: 'flex-start',
          }}
        >
          <SettingsButton
            label={loc('Arrange items & Deck', '编排系统项目与 Deck')}
            onPress={() =>
              void host
                .call('menuBar.systemItems', {
                  enabled: true,
                  open: true,
                  english: !currentLocale().startsWith('zh'),
                })
                .catch((e) => failure.set(String(e)))
            }
          />
        </View>
      </SettingsSection>
      <SettingsSection
        title={loc('Maka icon menu', 'Maka 图标菜单')}
        trailing={
          <SettingsButton
            label={tr('Reset')}
            tone="quiet"
            disabled={!ready()}
            onPress={() => change(trayLayout(null))}
          />
        }
      >
        <If when={ready()}>
          <SettingsSwitch
            label={loc('Click icon to open menu', '点按图标打开菜单')}
            checked={prefs().primary}
            onPress={() => change({ primary: !prefs().primary })}
          />
          <Each<Command> of={prefs().order} key={(id: Command) => id}>
            {(item) => {
              const id = item();
              return (
                <SettingsSwitch
                  label={command(id)}
                  checked={prefs().shown.includes(id)}
                  disabled={
                    prefs().shown.length === 1 && prefs().shown.includes(id)
                  }
                  onPress={() =>
                    change({
                      shown: prefs().shown.includes(id)
                        ? prefs().shown.filter((c) => c !== id)
                        : [...prefs().shown, id],
                      primary: true,
                    })
                  }
                  trailing={
                    <View style={{ flexDirection: 'row', gap: 4 }}>
                      {[-1, 1].map((d) => (
                        <SettingsButton
                          label={d < 0 ? '↑' : '↓'}
                          accessibilityLabel={
                            command(id) + (d < 0 ? ' ↑' : ' ↓')
                          }
                          tone="quiet"
                          disabled={
                            d < 0
                              ? prefs().order[0] === id
                              : prefs().order.at(-1) === id
                          }
                          onPress={() =>
                            change({
                              order: move(
                                prefs().order,
                                id,
                                prefs().order.indexOf(id) + d,
                              ),
                              primary: true,
                            })
                          }
                        />
                      ))}
                    </View>
                  }
                />
              );
            }}
          </Each>
        </If>
      </SettingsSection>
      <If when={!!failure()}>
        <SettingsProblem message={failure()} />
      </If>
    </>
  );
}
export function Page(
  props: TrayProps & {
    current(): Layout;
    change(p: Partial<Layout>): void;
    error(): string;
    ready(): boolean;
  },
) {
  const s = props.current,
    change = props.change;
  return (
    <SettingsBody>
      <Management
        tray={props.tray}
        changeTray={props.changeTray}
        ready={props.ready}
      />
      <If when={!!props.error()}>
        <SettingsProblem message={props.error()} />
      </If>
      <If when={props.ready()}>
        <SettingsSection
          title={loc('Menu bar items', '菜单栏项目')}
          note={loc(
            'Command-drag icons left of │, then click the chevron.',
            '按住 ⌘ 将图标拖到 │ 左侧，点击箭头折叠或展开。',
          )}
        >
          <SettingsSwitch
            label={name('group')}
            checked={s().collapse}
            onPress={() => change({ collapse: !s().collapse })}
          />
          <Each<(typeof metrics)[number]> of={metrics} key={(id: string) => id}>
            {(item) => {
              const id = item();
              return (
                <SettingsSwitch
                  label={name(id)}
                  checked={s().shown.includes(id)}
                  onPress={() =>
                    change({
                      shown: s().shown.includes(id)
                        ? s().shown.filter((x) => x !== id)
                        : [...s().shown, id],
                    })
                  }
                />
              );
            }}
          </Each>
        </SettingsSection>
        <SettingsSection
          title={name('trio')}
          note={loc(
            'Choose three visible metrics, ordered outer to inner.',
            '从已显示指标中选择三项，从外到内排列。',
          )}
        >
          <Each<(typeof metrics)[number]>
            of={s().shown}
            key={(id: string) => id}
          >
            {(item) => {
              const id = item();
              return (
                <SettingsSwitch
                  label={name(id)}
                  accessibilityLabel={name('trio') + ' · ' + name(id)}
                  checked={s().rings.includes(id)}
                  disabled={!s().rings.includes(id) && s().rings.length === 3}
                  onPress={() =>
                    change({
                      rings: s().rings.includes(id)
                        ? s().rings.filter((x) => x !== id)
                        : [...s().rings, id],
                    })
                  }
                />
              );
            }}
          </Each>
          <Track items={s().rings} change={(rings) => change({ rings })} />
          <SettingsSwitch
            label={loc('Enable ring group', '启用圆环组')}
            checked={s().enabled}
            disabled={s().rings.length !== 3}
            onPress={() => change({ enabled: !s().enabled })}
          />
        </SettingsSection>
        <SettingsSection
          title={loc('Menu bar order', '菜单栏顺序')}
          note={loc(
            'Arrange Maka items from left to right. Hidden positions are remembered.',
            '从左到右排列 Maka 项目，隐藏后仍保留位置。',
          )}
          trailing={
            <SettingsButton
              label={tr('Reset')}
              tone="quiet"
              onPress={() => change({ order: [...slots] })}
            />
          }
        >
          <Track items={s().order} change={(order) => change({ order })} />
        </SettingsSection>
      </If>
    </SettingsBody>
  );
}
