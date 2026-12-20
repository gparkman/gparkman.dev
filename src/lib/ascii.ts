export const FIELD = " .:-=+";
// colour groups, drawn one at a time so fillStyle changes only twice.
const [DIM, MUTED] = [0, 1];
const FPS = 15;

type Options = {
  /** font size in px for a canvas of this CSS width. */
  font: (width: number) => number;
  /** index into FIELD for a cell (0 draws nothing); 4 and up use the brighter gray. */
  cell: (c: number, r: number, time: number) => number;
};

/** animates the canvas inside every `selector` match, across ClientRouter swaps. */
export function mountAscii(selector: string, options: Options) {
  const teardowns = new Set<() => void>();

  async function init(host: HTMLElement) {
    let stopped = false;
    let teardown = () => {
      stopped = true;
    };
    teardowns.add(() => teardown());

    const canvas = host.querySelector("canvas")!;
    const ctx = canvas.getContext("2d")!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

    const css = getComputedStyle(host);
    const colors = ["--border", "--muted"].map((name) =>
      css.getPropertyValue(name).trim(),
    );
    const mono = css.getPropertyValue("--font-mono").trim() || "monospace";

    // canvas text doesn't trigger font loading, so ask for the font by name.
    await document.fonts.load(`16px ${mono}`).catch(() => {});
    if (stopped) return;

    let cols = 0;
    let rows = 0;
    let ch = 0;
    let raf = 0;
    let last = 0;
    let time = 2;
    let visible = true;

    function layout() {
      const dpr = Math.min(devicePixelRatio || 1, 3);
      const w = host.clientWidth;
      const h = host.clientHeight;
      const font = options.font(w);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = `${font}px ${mono}`;
      ctx.textBaseline = "middle";
      // any spacing turns off ligatures, which fuse "===" into a solid bar.
      ctx.letterSpacing = "0.01px";
      const cw = ctx.measureText("M").width;
      ch = Math.round(font * 1.2);
      cols = Math.ceil(w / cw);
      rows = Math.ceil(h / ch);
    }

    function render() {
      const group = new Uint8Array(cols * rows).fill(255);
      const glyph: string[] = new Array(cols * rows);
      const used = new Uint8Array(rows * 2);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = options.cell(c, r, time);
          const g = idx >= 4 ? MUTED : DIM;
          if (idx === 0) continue;
          group[r * cols + c] = g;
          glyph[r * cols + c] = FIELD[idx];
          used[r * 2 + g] = 1;
        }
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let g = 0; g < 2; g++) {
        ctx.fillStyle = colors[g];
        for (let r = 0; r < rows; r++) {
          if (!used[r * 2 + g]) continue;
          let line = "";
          for (let c = 0; c < cols; c++) {
            const i = r * cols + c;
            line += group[i] === g ? glyph[i] : " ";
          }
          ctx.fillText(line, 0, r * ch + ch / 2);
        }
      }
    }

    function frame(now: number) {
      raf = requestAnimationFrame(frame);
      if (now - last < 1000 / FPS) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      time += dt;
      render();
    }

    function update() {
      const run = visible && !document.hidden && !motion.matches;
      if (run && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!run && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function redraw() {
      layout();
      render();
      update();
    }

    const resize = new ResizeObserver(redraw);
    const view = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    resize.observe(host);
    view.observe(host);
    document.addEventListener("visibilitychange", update);
    motion.addEventListener("change", redraw);

    teardown = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      resize.disconnect();
      view.disconnect();
      document.removeEventListener("visibilitychange", update);
      motion.removeEventListener("change", redraw);
    };
  }

  function stopAll() {
    teardowns.forEach((stop) => stop());
    teardowns.clear();
  }

  document.addEventListener("astro:page-load", () => {
    stopAll();
    document.querySelectorAll<HTMLElement>(selector).forEach(init);
  });

  document.addEventListener("astro:before-swap", stopAll);
}

/** the banner's drifting wave, as an index into FIELD. */
export function wave(c: number, r: number, time: number) {
  const w =
    0.5 +
    0.25 * Math.sin(c * 0.2 + time * 1.3) +
    0.25 * Math.sin(r * 0.42 - time * 0.8 + c * 0.09);
  return Math.min(FIELD.length - 1, Math.floor(w ** 1.5 * FIELD.length));
}
