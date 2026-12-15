/**
 * Wallpaper: the mandala, flattened to a 1290 x 2796 PNG (iPhone Pro Max) with her name and the book's
 * year small at the bottom. The live SVG leans on CSS variables and a stylesheet, which a standalone
 * image cannot see, so every painted property is copied onto the clone as an attribute first.
 */
const W = 1290;
const H = 2796;

const PAINT = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset', 'opacity', 'display', 'stop-color'] as const;

function inline(src: Element, dst: Element) {
  const cs = getComputedStyle(src);
  const parts: string[] = [];
  for (const k of PAINT) {
    const v = cs.getPropertyValue(k);
    if (v) parts.push(`${k}:${v}`);
  }
  if (parts.length) dst.setAttribute('style', parts.join(';'));
  const a = src.children;
  const b = dst.children;
  for (let i = 0; i < a.length; i++) if (b[i]) inline(a[i], b[i]);
}

function standalone(svg: SVGSVGElement): string {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  inline(svg, clone);
  clone.removeAttribute('class');
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', '1000');
  clone.setAttribute('height', '1000');
  clone.removeAttribute('style');
  return new XMLSerializer().serializeToString(clone);
}

const load = (url: string) =>
  new Promise<HTMLImageElement>((ok, fail) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => fail(new Error('mandala image failed to load'));
    img.src = url;
  });

export interface WallpaperText { name: string; footer: string }

export async function renderWallpaper(svg: SVGSVGElement, text: WallpaperText): Promise<Blob> {
  // Land every running animation on its final frame so the picture is the finished one.
  svg.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch { /* infinite or idle */ } });
  const url = URL.createObjectURL(new Blob([standalone(svg)], { type: 'image/svg+xml' }));
  try {
    const img = await load(url);
    const root = getComputedStyle(document.documentElement);
    const paper = root.getPropertyValue('--paper').trim() || '#f4efe4';
    const ink = root.getPropertyValue('--ink').trim() || '#2a2b25';
    const muted = root.getPropertyValue('--muted').trim() || '#7a766a';
    const sans = getComputedStyle(document.body).fontFamily || 'sans-serif';
    const serif = root.getPropertyValue('--font-display').trim() || 'serif';

    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const g = c.getContext('2d');
    if (!g) throw new Error('no canvas');
    g.fillStyle = paper;
    g.fillRect(0, 0, W, H);
    const v = g.createRadialGradient(W / 2, H * 0.46, W * 0.35, W / 2, H * 0.46, H * 0.62);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(60,50,30,0.10)');
    g.fillStyle = v;
    g.fillRect(0, 0, W, H);

    const size = W * 1.02;
    g.drawImage(img, (W - size) / 2, H * 0.46 - size / 2, size, size);

    g.textAlign = 'center';
    g.fillStyle = ink;
    g.font = `400 54px ${serif}`;
    g.fillText(text.name, W / 2, H - 250);
    g.fillStyle = muted;
    g.font = `400 36px ${sans}`;
    g.fillText(text.footer, W / 2, H - 190);

    return await new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error('toBlob failed'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Share sheet where files can be shared (phones: Save Image is one tap away), else a plain download. */
export async function deliverWallpaper(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (typeof nav.share === 'function' && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return 'downloaded';
}
