import { describe, expect, it } from 'vitest';
import { DEFAULT_HABITS, DEFAULT_SETTINGS, SYNCED_SETTINGS } from 'src/core/defaults';

describe('defaults', () => {
  it('ships the 8 PLAN habits in order with the right ids', () => {
    expect(DEFAULT_HABITS.map((h) => h.id)).toEqual(['sleep', 'water', 'steps', 'move', 'nourish', 'guasha', 'read', 'journal']);
    expect(DEFAULT_HABITS.map((h) => h.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
  });
  it('gentleKeep is on exactly sleep, water, read, journal', () => {
    expect(DEFAULT_HABITS.filter((h) => h.gentleKeep).map((h) => h.id).sort()).toEqual(['journal', 'read', 'sleep', 'water']);
  });
  it('targets: min never exceeds full, labels are non-empty', () => {
    for (const h of DEFAULT_HABITS) {
      expect(h.minTarget).toBeLessThanOrEqual(h.fullTarget);
      expect(h.fullLabel.length).toBeGreaterThan(2);
      expect(h.minLabel.length).toBeGreaterThan(2);
      expect(h.archived).toBe(false);
      expect(h.deleted).toBe(false);
    }
  });
  it('units: water ml, sleep minutes, steps count', () => {
    const by = Object.fromEntries(DEFAULT_HABITS.map((h) => [h.id, h]));
    expect(by.water).toMatchObject({ kind: 'volume', fullTarget: 2500, minTarget: 1500 });
    expect(by.sleep).toMatchObject({ kind: 'duration', fullTarget: 420, minTarget: 360 });
    expect(by.steps).toMatchObject({ kind: 'count', fullTarget: 10000, minTarget: 5000 });
    expect(by.read).toMatchObject({ kind: 'count', unit: 'pages', fullTarget: 10, minTarget: 1 });
    expect(by.move.kind).toBe('check');
    expect(by.journal.kind).toBe('check');
  });
  it('settings default to not onboarded with no start date', () => {
    expect(DEFAULT_SETTINGS.onboarded).toBe(false);
    expect(DEFAULT_SETTINGS.startDate).toBeNull();
    expect(DEFAULT_SETTINGS.weekStartsOn).toBe(1);
  });
  it('never syncs the connection secrets', () => {
    expect(SYNCED_SETTINGS).not.toContain('syncKey');
    expect(SYNCED_SETTINGS).not.toContain('syncUrl');
    expect(SYNCED_SETTINGS).not.toContain('lastSyncAt');
    expect(SYNCED_SETTINGS).toContain('startDate');
  });
});
