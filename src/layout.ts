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
export const metrics = ['cpu', 'memory', 'disk', 'battery'] as const;
export type Metric = (typeof metrics)[number];
export const slots = [
  'group',
  'cpu',
  'memory',
  'disk',
  'battery',
  'trio',
] as const;
export type Slot = (typeof slots)[number];
export type Layout = {
  shown: Metric[];
  rings: Metric[];
  enabled: boolean;
  collapse: boolean;
  order: Slot[];
};
function allowed<T extends string>(raw: unknown, keys: readonly T[]): T[] {
  return Array.isArray(raw)
    ? [...new Set(raw.filter((v): v is T => keys.includes(v)))]
    : [];
}
export function normalize(raw: unknown): Layout {
  const value = (raw ?? {}) as Record<string, unknown>;
  const shown = Array.isArray(value.shown)
    ? allowed(value.shown, metrics)
    : metrics.filter((id) => value[id] === true);
  const rings = allowed(value.rings, shown).slice(0, 3);
  const order = allowed(value.order, slots);
  return {
    shown,
    rings,
    enabled: rings.length === 3 && value.enabled === true,
    collapse: (value.collapse ?? value.group) === true,
    order: [...order, ...slots.filter((id) => !order.includes(id))],
  };
}
export function visible(s: Layout) {
  return s.order.filter((id) =>
    id === 'group'
      ? s.collapse
      : id === 'trio'
        ? s.enabled
        : s.shown.includes(id) && !(s.enabled && s.rings.includes(id)),
  );
}
export function move<T>(items: T[], id: T, to: number) {
  const from = items.indexOf(id);
  if (from < 0 || to < 0 || to >= items.length) return items;
  const result = items.slice();
  result.splice(from, 1);
  result.splice(to, 0, id);
  return result;
}
