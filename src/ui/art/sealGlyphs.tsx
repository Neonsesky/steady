import type { ComponentChildren } from 'preact';

/**
 * 24 glyphs for the seals, drawn in a 40 x 40 box centred on the origin.
 * Line only; the Seal component supplies the foil and the deboss.
 */

const r1 = (n: number) => Math.round(n * 10) / 10;

/** A frond: a curved stem with paired leaflets that shorten toward the tip. */
function frond(p0: [number, number], p1: [number, number], p2: [number, number], pairs: number, len: number): string {
  const at = (t: number) => {
    const u = 1 - t;
    const x = u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0];
    const y = u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1];
    const dx = 2 * u * (p1[0] - p0[0]) + 2 * t * (p2[0] - p1[0]);
    const dy = 2 * u * (p1[1] - p0[1]) + 2 * t * (p2[1] - p1[1]);
    const l = Math.hypot(dx, dy) || 1;
    return { x, y, dx: dx / l, dy: dy / l };
  };
  let d = `M${p0[0]} ${p0[1]}Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`;
  for (let i = 0; i < pairs; i++) {
    const t = 0.18 + (i * 0.74) / Math.max(1, pairs - 1);
    const a = at(t);
    const L = len * (1 - t * 0.6);
    for (const s of [1, -1]) {
      // leaflet direction: tangent rotated by 55deg either way
      const c = Math.cos((55 * Math.PI) / 180);
      const sn = Math.sin((55 * Math.PI) / 180) * s;
      const vx = a.dx * c - a.dy * sn;
      const vy = a.dx * sn + a.dy * c;
      d += `M${r1(a.x)} ${r1(a.y)}l${r1(vx * L)} ${r1(vy * L)}`;
    }
  }
  return d;
}

const leaf = (s = 1) => `M0 ${17 * s}C${-13 * s} ${11 * s} ${-14 * s} ${-7 * s} 0 ${-17 * s}C${14 * s} ${-7 * s} ${13 * s} ${11 * s} 0 ${17 * s}Z`;

const bloom = (cx: number, cy: number, r: number, n: number, rot = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = rot + (i * 360) / n;
    return (
      <ellipse
        key={i}
        cx="0"
        cy={-r}
        rx={r * 0.36}
        ry={r * 0.62}
        transform={`translate(${cx} ${cy}) rotate(${a})`}
      />
    );
  });

export const sealGlyphs: Record<string, () => ComponentChildren> = {
  // first steady day: one pressed leaf
  'first-steady': () => (
    <>
      <path d={leaf()} />
      <path d="M0 17V-9M0 8L-6.5 2.5M0 8L6.5 2.5M0 0L-5.5-5M0 0L5.5-5" />
    </>
  ),
  // seven in a row: seven stems in a line
  'seven-row': () => (
    <>
      <path d="M-18 13H18" />
      {[-3, -2, -1, 0, 1, 2, 3].map((i) => (
        <g key={i}>
          <path d={`M${i * 5.6} 13V-3`} />
          <ellipse cx={i * 5.6} cy="-8.5" rx="2.2" ry="5" />
        </g>
      ))}
    </>
  ),
  // fortnight fern
  fortnight: () => <path d={frond([-7, 18], [-14, -2], [8, -18], 7, 8.5)} />,
  // thirty strong: tree rings
  'thirty-strong': () => (
    <>
      <path d="M0-16C9-16 16-9 16 0C16 9 9 16 0 16C-9 16-16 9-16 0C-16-9-9-16 0-16Z" />
      <path d="M0-10.5C6-10.5 10.5-6 10.5 0C10.5 6 6 10.5 0 10.5C-6 10.5-10.5 6-10.5 0C-10.5-6-6-10.5 0-10.5Z" />
      <path d="M0-5C3-5 5-3 5 0C5 3 3 5 0 5C-3 5-5 3-5 0C-5-3-3-5 0-5Z" />
      <path d="M5 0L16-1.5" />
    </>
  ),
  // hydrated week: water lily on a ripple
  'hydrated-week': () => (
    <>
      <path d="M0 10C-5 2 -4 -8 0 -15C4 -8 5 2 0 10Z" />
      <path d="M0 10C-8 8-15 2-17-5C-9-4-3 0 0 10Z" />
      <path d="M0 10C8 8 15 2 17-5C9-4 3 0 0 10Z" />
      <path d="M-18 13.5q4.5-3 9 0t9 0t9 0t9 0" />
      <path d="M-11 18.5q3-2 6 0t6 0t6 0" />
    </>
  ),
  // early riser: sun on the horizon
  'early-riser': () => (
    <>
      <path d="M-18 11H18M-9 11A9 9 0 0 1 9 11" />
      <path d="M0-4V-10M-12.5-1L-16.5-5M12.5-1L16.5-5M-17 5.5H-14M14 5.5H17" />
      <path d="M-8 16H8" />
    </>
  ),
  // steps: a pair of footprints
  'steps-100k': () => (
    <g transform="translate(-17 -17) scale(1.42)">
      <path d="M8 4.4c1.8 0 2.9 1.8 2.9 4 0 1.7-.7 2.6-.7 4.2H6.2c0-1.6-1.2-2.5-1.2-4.2 0-2.2 1.2-4 3-4z" />
      <path d="M6.4 15.2h3.6v1.2a1.8 1.8 0 0 1-3.6 0z" />
      <path d="M16 7c1.8 0 3 1.8 3 4 0 1.7-1.2 2.6-1.2 4.2h-4c0-1.6-.7-2.5-.7-4.2 0-2.2 1-4 2.9-4z" />
      <path d="M13.8 17.8h3.6V19a1.8 1.8 0 0 1-3.6 0z" />
    </g>
  ),
  // long way round: a winding trail
  'steps-500k': () => (
    <>
      <path d="M-14 16C4 16-12 4 2 3S16-8 11-15" strokeDasharray="0.1 5.2" />
      <circle cx="-14" cy="16" r="2" />
      <path d="M11-15l0 0M8-18L11-11 15-17Z" />
    </>
  ),
  // soft day: a feather
  'first-gentle': () => (
    <>
      <path d="M16-15C-3-17-14-8-15 6l-2 10 10-2C8 12 17 2 16-15Z" />
      <path d="M-14 15L5-5M-5 8H4" />
    </>
  ),
  // welcome back: a return arrow around a small leaf
  comeback: () => (
    <>
      <path d="M13-12A17 17 0 1 0 17 3" />
      <path d="M17-15L13-12 10-17" transform="translate(0 0)" />
      <path d="M0 9C-7 5-7-5 0-9C7-5 7 5 0 9Z" />
      <path d="M0 9V-6" />
    </>
  ),
  // second wind: three gusts
  'second-wind': () => (
    <>
      <path d="M-17-7H3.5a4 4 0 1 0-4-4" />
      <path d="M-17 1H11.5a4.5 4.5 0 1 1-4.5 4.5" />
      <path d="M-17 9H-1.5a3.8 3.8 0 1 1-3.8 3.8" />
    </>
  ),
  // pressed pages: an open book
  bookworm: () => (
    <>
      <path d="M0-9C-4-12-10-13-17-12V10C-10 9-4 10 0 13 4 10 10 9 17 10V-12C10-13 4-12 0-9Z" />
      <path d="M0-9V13M-12-5H-6M-12 1H-6M6-5H12M6 1H12" />
    </>
  ),
  // glow ritual: the stone and a little warmth above it
  'glow-ritual': () => (
    <>
      <g transform="translate(-17 -7) scale(1.42)">
        <path d="M3.4 13.2c0-4 4.2-7.6 8.6-7.6s8.6 3.6 8.6 7.6c0 2.1-1.5 3.2-3.1 3.2s-2.2-1.5-3.8-1.5h-3.4c-1.6 0-2.2 1.5-3.8 1.5-1.6 0-3.1-1.1-3.1-3.2z" />
      </g>
      <path d="M0-9V-15M-9-7L-12-12M9-7L12-12" />
    </>
  ),
  // ten pages: a leaf of paper with lines
  'ten-entries': () => (
    <>
      <path d="M-10-16H5l7 7V16H-10Z" />
      <path d="M5-16V-9H12" />
      <path d="M-5-2H7M-5 4H7M-5 10H1" />
    </>
  ),
  // thirty reflections: a hand mirror
  'thirty-reflections': () => (
    <>
      <circle cx="0" cy="-5" r="11" />
      <path d="M0 6V17M-4 17H4" />
      <path d="M-5.5-10a6.5 6.5 0 0 1 4-3" />
    </>
  ),
  // full bloom: a single open flower
  'perfect-day': () => (
    <>
      {bloom(0, 0, 14, 8, 22.5)}
      <circle cx="0" cy="0" r="3.4" />
    </>
  ),
  // whole garden: a bed of three
  'perfect-week': () => (
    <>
      <path d="M-18 15H18" />
      <path d="M-10 15V4M0 15V-1M10 15V4" />
      <circle cx="-10" cy="0.5" r="3.6" />
      <circle cx="0" cy="-5" r="4.2" />
      <circle cx="10" cy="0.5" r="3.6" />
      <path d="M-10 11C-15 11-16 7-15 5 M10 11C15 11 16 7 15 5" />
    </>
  ),
  // roots taken
  'chapter-1': () => (
    <>
      <path d="M-18-2H18" />
      <path d="M0-2V-12" />
      <path d="M0-10C-6-10-9-14-9-17C-3-16 0-13 0-10ZM0-10C6-10 9-14 9-17C3-16 0-13 0-10Z" />
      <path d="M0-2C-1 5 3 10-2 17M-1 4L-9 8M1 9L9 12M-1.6 12L-7 15" />
    </>
  ),
  // rhythm found: a steady wave
  'chapter-2': () => (
    <>
      <path d="M-18 0q4.5-13 9 0t9 0t9 0t9 0" />
      <circle cx="-9" cy="10" r="1" />
      <circle cx="0" cy="10" r="1" />
      <circle cx="9" cy="10" r="1" />
    </>
  ),
  // strength held: a cairn
  'chapter-3': () => (
    <>
      <path d="M-15 17C-17 11-11 6 0 6S17 11 15 17Z" />
      <path d="M-10 6C-12 0-7-4 0-4S12 0 10 6" />
      <path d="M-5.5-4C-6.5-8-3-11.5 0-11.5S6.5-8 5.5-4" />
      <circle cx="0" cy="-15.5" r="1.8" />
    </>
  ),
  // bloom opened: a tulip
  'chapter-4': () => (
    <>
      <path d="M0 17V3" />
      <path d="M-9-15C-9-5-5 3 0 3C5 3 9-5 9-15L4.5-10L0-16L-4.5-10Z" />
      <path d="M0 13C-8 13-11 8-11 4C-5 5-1 8 0 13Z" />
    </>
  ),
  // steady kept: a wreath of leaves
  'chapter-5': () => (
    <>
      {Array.from({ length: 11 }, (_, i) => (
        <ellipse key={i} cx="0" cy="-13.5" rx="3" ry="5.4" transform={`rotate(${i * (360 / 11) + 8})`} />
      ))}
      <circle cx="0" cy="0" r="2.4" />
    </>
  ),
  // halfway: a circle, half hatched
  halfway: () => (
    <>
      <circle cx="0" cy="0" r="15" />
      <path d="M0-15V15M-5-14.2V14.2M-10-11.2V11.2" />
    </>
  ),
  // steady level: the whole specimen in small
  'steady-level': () => (
    <>
      <path d="M0 17V-3" />
      {bloom(0, -9, 8.5, 6, 0)}
      <circle cx="0" cy="-9" r="2.2" />
      <path d="M0 11C-8 11-12 5-12 1C-5 2-1 6 0 11ZM0 7C8 7 12 1 12-3C5-2 1 2 0 7Z" />
    </>
  ),
};

export const SEAL_IDS = Object.keys(sealGlyphs);
