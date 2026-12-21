import type { Editor } from "./editor.svelte.ts";

export function gestures(editor: Editor) {
  const pointers = new Map<number, [number, number]>();
  function gesture() {
    const [a, b] = pointers.values();
    return b
      ? [
          (a[0] + b[0]) / 2,
          (a[1] + b[1]) / 2,
          Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
        ]
      : [...a, 1];
  }

  function move(e: PointerEvent & { currentTarget: HTMLCanvasElement }) {
    const canvas = e.currentTarget;
    if (!editor.active) return;
    if (!pointers.has(e.pointerId)) return;
    const [x, y, d] = gesture();
    pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
    const [u, v, s] = gesture(),
      w = canvas.clientWidth,
      h = canvas.clientHeight;
    editor.adjust(
      (editor.active.zoom * s) / d,
      u / w,
      v / h,
      (u - x) / w,
      (v - y) / h,
    );
  }

  function start(e: PointerEvent & { currentTarget: HTMLCanvasElement }) {
    if (!editor.active) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, [e.offsetX, e.offsetY]);
  }
  function wheel(e: WheelEvent & { currentTarget: HTMLCanvasElement }) {
    if (!editor.active) return;
    e.preventDefault();
    editor.adjust(
      editor.active.zoom * Math.exp(-e.deltaY * 0.0015),
      e.offsetX / e.currentTarget.clientWidth,
      e.offsetY / e.currentTarget.clientHeight,
    );
  }
  function key(e: KeyboardEvent) {
    const arrows: Record<string, number[]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowDown: [0, 1],
      ArrowUp: [0, -1],
    };
    const delta = arrows[e.key];
    if (delta && editor.active) {
      e.preventDefault();
      editor.adjust(
        editor.active.zoom,
        0.5,
        0.5,
        delta[0] * 0.03,
        delta[1] * 0.03,
      );
    }
  }
  return {
    start,
    move,
    wheel,
    key,
    end: (e: PointerEvent) => pointers.delete(e.pointerId),
  };
}
