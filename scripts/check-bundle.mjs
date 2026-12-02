// Exercise the exported UI module against a recording NSH boundary.
// The Page input is observed at the same component boundary as the settings renderer.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate as tick } from 'node:timers/promises';
import vm from 'node:vm';
const bundle = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const code = Buffer.from(
  bundle.files.find((f) => f.path === 'ui.js').content,
  'base64',
).toString();
const calls = [],
  effects = new Set(),
  disposers = [],
  storage = new Map();
let page,
  handle,
  permissionOpened = false;
const noop = () => {};
const modules = {
  'nsh:rt': {
    append: noop,
    bindProp: noop,
    component: (fn, p) => (fn.name === 'Page' ? (page = p) : fn(p)),
    cond: noop,
    each: noop,
    element: noop,
    insert: noop,
    prop: noop,
    setup: noop,
    text: noop,
  },
  nsh: {
    Storage: {
      getItem: async (k) => storage.get(k) ?? null,
      setItem: async (k, v) => {
        storage.set(k, v);
      },
    },
    cleanup: (fn) => disposers.push(fn),
    colorScheme: () => 'light',
    effect: (fn) => {
      effects.add(fn);
      fn();
    },
    host: {
      call: async (op, payload) => {
        assert.ok(
          [
            'menuBar.configure',
            'menuBar.systemItems',
            'menuBar.trayChanged',
          ].includes(op),
        );
        calls.push([op, payload]);
      },
    },
    platform: { os: 'macos' },
    signal: (value) => {
      const get = () => value;
      get.set = (next) => {
        if (value !== next) {
          value = next;
          effects.forEach((fn) => fn());
        }
      };
      return get;
    },
  },
  'nsh/base': { Button: noop, Switch: noop },
  'maka/host': { host: { systemLocale: 'en' } },
};
const mod = new vm.SourceTextModule(code);
await mod.link(
  (id) =>
    new vm.SyntheticModule(Object.keys(modules[id]), function () {
      for (const [key, value] of Object.entries(modules[id]))
        this.setExport(key, value);
    }),
);
await mod.evaluate();
const mount = () => {
  const { tool, preferences } = mod.namespace.activate().exports;
  tool.render({
    input: {
      attach: (h) => {
        handle = h;
      },
      report: (e) => {
        throw e;
      },
      openSystemPermissions: () => {
        permissionOpened = true;
      },
    },
  });
  preferences.render();
};
const unmount = () => {
  effects.clear();
  disposers.splice(0).forEach((dispose) => dispose());
};
const last = (op) =>
  calls.filter(([name]) => name === 'menuBar.' + op).at(-1)?.[1];
mount();
assert.equal(page.ready(), false);
await tick();
assert.equal(page.ready(), true);
assert.equal(page.error(), '');
assert.deepEqual(last('configure').layout, []);
assert.equal(last('systemItems').enabled, true);
assert.deepEqual(last('trayChanged'), {
  order: ['open', 'quit', 'hide'],
  shown: ['open', 'quit'],
  primary: false,
});
handle
  .entries()
  .find((e) => e.id === 'permissions')
  .run();
assert.ok(permissionOpened);
const custom = {
  order: ['hide', 'open', 'quit'],
  shown: ['hide'],
  primary: true,
};
page.changeTray(custom);
await tick();
assert.deepEqual(last('trayChanged'), custom);
unmount();
assert.equal(last('trayChanged'), null);
assert.equal(last('systemItems').enabled, false);
assert.deepEqual(last('configure').rings, []);
mount();
await tick();
assert.deepEqual(last('trayChanged'), custom);
unmount();
mount();
unmount();
await tick();
assert.equal(last('trayChanged'), null);
console.log(
  'PASS: empty storage ready false → true, permission action, configure/systemItems, tray edit, restore, saved layout on remount, unmount during read',
);
