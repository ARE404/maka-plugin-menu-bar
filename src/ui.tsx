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
import { cleanup, effect, host, platform, signal, Storage } from 'nsh';
import { currentLocale } from './widgets';
import { trayKey, trayLayout, type TrayLayout } from './trayLayout';
interface QuickToolInput {
  openSettings?(): void;
  openSystemPermissions?(): void;
  report(error: unknown): void;
  attach(handle: { items(): unknown[]; entries(): unknown[] }): void;
}
import { normalize, visible, type Layout } from './layout';
import { Page, loc } from './settings';
const KEY = 'maka.menu-bar.preferences';
export const activate = () => {
  const current = signal(normalize(null)),
    ready = signal(false),
    error = signal('');
  let saving = Promise.resolve();
  const tray = signal(trayLayout(null));
  if (platform.os === 'macos') {
    void Promise.all([Storage.getItem(KEY), Storage.getItem(trayKey)])
      .then(([raw, savedTray]) => {
        current.set(normalize(raw ? JSON.parse(raw) : null));
        tray.set(trayLayout(savedTray ? JSON.parse(savedTray) : null));
        ready.set(true);
      })
      .catch((e) => error.set(String(e)));
  }
  function changeTray(patch: Partial<TrayLayout>) {
    const next = trayLayout({ ...tray(), ...patch });
    tray.set(next);
    saving = saving
      .then(() => Storage.setItem(trayKey, JSON.stringify(next)))
      .catch((e) => error.set(String(e)));
  }
  function change(patch: Partial<Layout>) {
    const next = normalize({ ...current(), ...patch });
    current.set(next);
    saving = saving
      .then(() => Storage.setItem(KEY, JSON.stringify(next)))
      .then(() => error.set(''))
      .catch((e) => error.set(String(e)));
  }
  function Tool(props: { input: QuickToolInput }) {
    props.input.attach({
      items: () => [],
      entries: () => [
        {
          id: 'open',
          title: loc('Menu Bar', '菜单栏'),
          icon: 'app',
          keywords: ['菜单栏', 'menu bar', 'menubar', '状态栏'],
          run: () => props.input.openSettings?.(),
        },
        ...(props.input.openSystemPermissions
          ? [
              {
                id: 'permissions',
                title: loc('System permissions', '系统权限'),
                icon: 'app',
                keywords: ['permissions', '授权', '权限'],
                run: () => props.input.openSystemPermissions?.(),
              },
            ]
          : []),
      ],
    });
    effect(() => {
      if (!ready()) return;
      const s = current();
      void host
        .call('menuBar.configure', {
          locale: currentLocale(),
          layout: visible(s),
          rings: s.rings,
        })
        .catch((e) => error.set(String(e)));
    });
    effect(() => {
      void host
        .call('menuBar.systemItems', {
          enabled: true,
          open: false,
          english: !currentLocale().startsWith('zh'),
        })
        .catch((e) => error.set(String(e)));
    });
    effect(() => {
      if (ready())
        void host
          .call('menuBar.trayChanged', tray())
          .catch((e) => error.set(String(e)));
    });
    cleanup(() => {
      void host.call('menuBar.trayChanged', null).catch(props.input.report);
      void host
        .call('menuBar.systemItems', { enabled: false })
        .catch(props.input.report);
      void host
        .call('menuBar.configure', { locale: 'en', layout: [], rings: [] })
        .catch(props.input.report);
    });
    return null;
  }
  return {
    exports: {
      tool: {
        kind: 'view',
        contract: 'maka.quick-launcher.tool',
        render: ({ input }: { input: QuickToolInput }) =>
          platform.os === 'macos' ? <Tool input={input} /> : null,
      },
      preferences: {
        kind: 'settings',
        render: () =>
          platform.os === 'macos' ? (
            <Page
              tray={tray}
              changeTray={changeTray}
              current={current}
              change={change}
              ready={ready}
              error={error}
            />
          ) : null,
      },
    },
  };
};
