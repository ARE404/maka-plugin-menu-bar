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
export type SlotBounds = { left: number; width: number };
export type ToolbarDragPoint = { pageX: number; pageY: number };

export type MeasuredToolbarTrack = {
  left: number;
  top: number;
  width: number;
  height: number;
  slots: SlotBounds[];
  spacer: SlotBounds | null;
};

export type ToolbarDragPreview<T extends string> = {
  widget: T;
  targetIndex: number;
  indicatorX: number;
  overSpacer: boolean;
};

const DROP_TRACK_SLOP_X = 16;
const DROP_TRACK_SLOP_Y = 24;

function isInsideDropTrack(
  point: ToolbarDragPoint,
  track: MeasuredToolbarTrack,
): boolean {
  return (
    point.pageX >= track.left - DROP_TRACK_SLOP_X &&
    point.pageX <= track.left + track.width + DROP_TRACK_SLOP_X &&
    point.pageY >= track.top - DROP_TRACK_SLOP_Y &&
    point.pageY <= track.top + track.height + DROP_TRACK_SLOP_Y
  );
}

export function computeDropSlot(
  clientX: number,
  trackLeft: number,
  trackWidth: number,
  items: readonly SlotBounds[],
): { index: number; indicatorX: number } {
  let index = items.length;
  let indicatorX = Math.max(0, trackWidth - 2);
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    if (clientX < item.left + item.width / 2) {
      return { index: i, indicatorX: Math.max(0, item.left - trackLeft - 2) };
    }
    indicatorX = Math.min(
      Math.max(0, trackWidth - 2),
      item.left + item.width - trackLeft + 1,
    );
  }
  return { index, indicatorX };
}

export function createToolbarDragController<T extends string>(callbacks: {
  onPreview(preview: ToolbarDragPreview<T> | null): void;
  onCommit(widget: T, targetIndex: number): void;
}) {
  let generation = 0;
  let active: {
    id: number;
    widget: T;
    latestPoint: ToolbarDragPoint;
    released: boolean;
    measured: MeasuredToolbarTrack | null;
  } | null = null;

  const project = (
    widget: T,
    point: ToolbarDragPoint,
    track: MeasuredToolbarTrack,
  ): ToolbarDragPreview<T> | null => {
    if (!isInsideDropTrack(point, track)) return null;
    const { index, indicatorX } = computeDropSlot(
      point.pageX,
      track.left,
      track.width,
      track.slots,
    );
    const overSpacer =
      track.spacer !== null &&
      point.pageX >= track.spacer.left - 6 &&
      point.pageX <= track.spacer.left + track.spacer.width + 6;
    return { widget, targetIndex: index, indicatorX, overSpacer };
  };

  const commitIfReady = () => {
    if (!active || !active.released || !active.measured) return;
    const { widget, latestPoint, measured } = active;
    active = null;
    callbacks.onPreview(null);
    if (!measured.slots.length) return;
    const preview = project(widget, latestPoint, measured);
    if (preview) callbacks.onCommit(widget, preview.targetIndex);
  };

  return {
    start(
      widget: T,
      initialIndex: number,
      point: ToolbarDragPoint,
      measure: Promise<MeasuredToolbarTrack | null>,
    ) {
      const id = ++generation;
      active = {
        id,
        widget,
        latestPoint: point,
        released: false,
        measured: null,
      };
      callbacks.onPreview({
        widget,
        targetIndex: initialIndex,
        indicatorX: 0,
        overSpacer: false,
      });
      void measure
        .then((track) => {
          if (!active || active.id !== id) return;
          if (!track || !track.slots.length) {
            active = null;
            callbacks.onPreview(null);
            return;
          }
          active.measured = track;
          if (active.released) commitIfReady();
          else
            callbacks.onPreview(
              project(active.widget, active.latestPoint, track),
            );
        })
        .catch(() => {
          if (active && active.id === id) {
            active = null;
            callbacks.onPreview(null);
          }
        });
    },
    move(point: ToolbarDragPoint) {
      if (!active || active.released) return;
      active.latestPoint = point;
      if (active.measured)
        callbacks.onPreview(project(active.widget, point, active.measured));
    },
    release(point?: ToolbarDragPoint) {
      if (!active) return;
      if (point) active.latestPoint = point;
      active.released = true;
      if (active.measured) commitIfReady();
      else callbacks.onPreview(null);
    },
    cancel() {
      generation++;
      active = null;
      callbacks.onPreview(null);
    },
  };
}
