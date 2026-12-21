// Moving a tab between windows can invalidate the bitmap without changing editor state.
export function preview(draw: (canvas: HTMLCanvasElement) => void) {
  return (canvas: HTMLCanvasElement) => {
    $effect(() => draw(canvas));

    const controller = new AbortController();
    const { signal } = controller;
    let frame: number | undefined;
    function repaint() {
      if (document.hidden || frame !== undefined) return;
      frame = requestAnimationFrame(() => {
        frame = undefined;
        draw(canvas);
      });
    }

    canvas.addEventListener("contextrestored", repaint, { signal });
    document.addEventListener("visibilitychange", repaint, { signal });
    window.addEventListener("focus", repaint, { signal });
    window.addEventListener("pageshow", repaint, { signal });
    window.addEventListener("resize", repaint, { signal });
    return () => {
      controller.abort();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  };
}
