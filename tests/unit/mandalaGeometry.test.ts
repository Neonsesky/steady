import { describe, expect, it } from 'vitest';
import {
  BLOOM_R, DAYS_PER_RING, ECHO_OFFSET, EASE, OUTER_LIMIT, PETAL_LAYERS, RINGS, STEP, arrivalDelay, flightSamples, leafPose, ringAngles, scatterPose,
} from 'src/ui/art/mandalaGeometry';
import { petalPlacements } from 'src/ui/art/FinaleBloom';

describe('mandala geometry', () => {
  it('has five rings, chapter 1 innermost, radii strictly increasing', () => {
    expect(RINGS).toHaveLength(5);
    RINGS.forEach((r, i) => {
      expect(r.n).toBe(i + 1);
      expect(r.outer).toBeGreaterThan(r.inner);
      if (i) expect(r.inner).toBeGreaterThan(RINGS[i - 1].inner);
    });
  });

  it('keeps rings clear of each other, the gold rules inside their own gap, and the bloom clear', () => {
    expect(RINGS[0].inner).toBeGreaterThan(BLOOM_R);
    RINGS.forEach((r, i) => {
      expect(r.hair).toBeGreaterThan(r.outer);
      expect(r.seeds + 4).toBeLessThan(i < 4 ? RINGS[i + 1].inner : 1000);
      if (i < 4) expect(r.outer).toBeLessThan(RINGS[i + 1].inner);
    });
    expect(RINGS[4].seeds + 4).toBeLessThanOrEqual(OUTER_LIMIT + 14);
    expect(RINGS[4].outer).toBeLessThanOrEqual(OUTER_LIMIT);
  });

  it('places 15 evenly spaced angles per ring, each ring turned off its neighbour', () => {
    RINGS.forEach((r) => {
      const a = ringAngles(r.n);
      expect(a).toHaveLength(DAYS_PER_RING);
      for (let i = 1; i < a.length; i++) expect(a[i] - a[i - 1]).toBeCloseTo(STEP, 1);
    });
    for (let i = 1; i < 5; i++) expect(RINGS[i].offset).not.toBe(RINGS[i - 1].offset);
  });

  it('puts every leaf stem foot on its ring and the echo half a step round', () => {
    for (const r of RINGS) {
      for (let i = 0; i < DAYS_PER_RING; i++) {
        const p = leafPose(r.n, i);
        expect(Math.hypot(p.x - 500, p.y - 500)).toBeCloseTo(r.inner, 0);
        const e = leafPose(r.n, i, 'echo');
        expect(e.rot - p.rot).toBeCloseTo(ECHO_OFFSET, 1);
        expect(e.scale).toBeLessThan(p.scale);
      }
    }
  });

  it('flies leaves along a curve, ends exactly on the target, and never overshoots', () => {
    const a = scatterPose(2, 4);
    const b = leafPose(2, 4);
    const s = flightSamples(a, b, 0.4, 20, 0);
    expect(s[0].pose.x).toBeCloseTo(a.x, 1);
    expect(s.at(-1)!.pose.x).toBeCloseTo(b.x, 1);
    expect(s.at(-1)!.pose.rot).toBeCloseTo(a.rot + ((((b.rot - a.rot) % 360) + 540) % 360 - 180), 1);
    // off the straight line mid-flight
    const m = s[10].pose;
    const cross = (b.x - a.x) * (m.y - a.y) - (b.y - a.y) * (m.x - a.x);
    expect(Math.abs(cross)).toBeGreaterThan(500);
    // the house ease is monotone and stays within 0..1 (no bounce)
    let prev = 0;
    for (let k = 0; k <= 100; k++) { const v = EASE(k / 100); expect(v).toBeGreaterThanOrEqual(prev - 1e-9); expect(v).toBeLessThanOrEqual(1 + 1e-9); prev = v; }
  });

  it('staggers arrivals about 40 ms apart in spiral order', () => {
    const d = Array.from({ length: 15 }, (_, i) => arrivalDelay(i, 40));
    for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThan(d[i - 1]);
    expect(d[14] / 14).toBeGreaterThan(30);
    expect(d[14] / 14).toBeLessThan(50);
  });

  it('builds the bloom from Fibonacci layers, one per chapter', () => {
    expect(PETAL_LAYERS.map((l) => l.count).sort((x, y) => x - y)).toEqual([3, 5, 8, 13, 21]);
    expect(PETAL_LAYERS.map((l) => l.chapter).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(Math.max(...PETAL_LAYERS.map((l) => l.len))).toBeLessThan(RINGS[0].inner);
    expect(petalPlacements()).toHaveLength(50);
  });
});
