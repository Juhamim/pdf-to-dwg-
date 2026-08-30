import { describe, it, expect } from 'vitest';
import { cleanupGeometry, DEFAULT_CLEANUP_OPTIONS } from '@vectorcad/cad-core/src/cleanup';
import type { CadLine, CadCircle } from '@vectorcad/shared-types';

function makeLine(id: string, sx: number, sy: number, ex: number, ey: number, layer: string = '0'): CadLine {
  return {
    id,
    type: 'line',
    layer,
    confidence: 1,
    source: 'vector',
    start: { x: sx, y: sy },
    end: { x: ex, y: ey },
  };
}

describe('Geometry Cleanup', () => {
  it('deduplicates identical lines', () => {
    const opts = { ...DEFAULT_CLEANUP_OPTIONS, joinFragments: false, detectCircles: false, mergeOverlapping: false };
    const entities = [
      makeLine('a', 0, 0, 10, 0),
      makeLine('b', 0, 0, 10, 0),
      makeLine('c', 0, 0, 10, 0),
    ];
    const result = cleanupGeometry(entities, opts);
    expect(result.stats.duplicatesRemoved).toBe(2);
    expect(result.entities.length).toBe(1);
  });

  it('removes tiny segments', () => {
    const opts = { ...DEFAULT_CLEANUP_OPTIONS, joinFragments: false, detectCircles: false, mergeOverlapping: false };
    const entities = [
      makeLine('a', 0, 0, 10, 0),
      makeLine('b', 0, 0, 0.001, 0),
    ];
    const result = cleanupGeometry(entities, opts);
    expect(result.stats.tinySegmentsRemoved).toBe(1);
    expect(result.entities.length).toBe(1);
  });

  it('preserves non-overlapping lines', () => {
    const opts = { ...DEFAULT_CLEANUP_OPTIONS, joinFragments: false, detectCircles: false, mergeOverlapping: false };
    const entities = [
      makeLine('a', 0, 0, 100, 0),
      makeLine('b', 0, 10, 100, 10),
      makeLine('c', 0, 20, 100, 20),
    ];
    const result = cleanupGeometry(entities, opts);
    expect(result.entities.length).toBe(3);
  });

  it('joins connected fragments into polyline', () => {
    const opts = { ...DEFAULT_CLEANUP_OPTIONS, detectCircles: false, mergeOverlapping: false };
    const entities = [
      makeLine('a', 0, 0, 5, 0),
      makeLine('b', 5, 0, 10, 0),
      makeLine('c', 10, 0, 15, 0),
    ];
    const result = cleanupGeometry(entities, opts);
    expect(result.stats.segmentsJoined).toBeGreaterThanOrEqual(1);
  });

  it('detects circles from segments', () => {
    const entities: CadLine[] = [];
    const n = 20;
    for (let i = 0; i < n; i++) {
      const a1 = (i / n) * Math.PI * 2;
      const a2 = ((i + 1) / n) * Math.PI * 2;
      entities.push(makeLine(
        `seg-${i}`,
        50 + 25 * Math.cos(a1), 50 + 25 * Math.sin(a1),
        50 + 25 * Math.cos(a2), 50 + 25 * Math.sin(a2),
      ));
    }
    const opts = {
      ...DEFAULT_CLEANUP_OPTIONS,
      joinFragments: false,
      mergeOverlapping: false,
      tolerance: 0.5,
    };
    const result = cleanupGeometry(entities, opts);
    const circles = result.entities.filter(e => e.type === 'circle');
    expect(circles.length).toBeGreaterThanOrEqual(1);
  });
});
