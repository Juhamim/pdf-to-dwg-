import { describe, it, expect } from 'vitest';
import {
  Vec2, BBox, Transform,
  IDENTITY_TRANSFORM, transformPoint, composeTransforms, invertTransform,
  bboxFromPoints, bboxUnion, distanceBetween, midpoint,
  normalizeVec2, crossVec2, dotVec2, areCollinear, arePointsClose,
  lerp, lerpVec2,
} from '@vectorcad/shared-types';

describe('Vec2 and geometry primitives', () => {
  it('distanceBetween two points', () => {
    expect(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 })).toBeCloseTo(5);
    expect(distanceBetween({ x: 0, y: 0 }, { x: 0, y: 0 })).toBe(0);
  });

  it('midpoint of two points', () => {
    const m = midpoint({ x: 0, y: 0 }, { x: 10, y: 20 });
    expect(m.x).toBe(5);
    expect(m.y).toBe(10);
  });

  it('normalizeVec2', () => {
    const n = normalizeVec2({ x: 3, y: 4 });
    expect(n.x).toBeCloseTo(0.6);
    expect(n.y).toBeCloseTo(0.8);
  });

  it('normalizeVec2 zero vector', () => {
    const n = normalizeVec2({ x: 0, y: 0 });
    expect(n.x).toBe(0);
    expect(n.y).toBe(0);
  });

  it('dotVec2', () => {
    expect(dotVec2({ x: 1, y: 0 }, { x: 0, y: 1 })).toBe(0);
    expect(dotVec2({ x: 1, y: 0 }, { x: 1, y: 0 })).toBe(1);
  });

  it('crossVec2', () => {
    expect(crossVec2({ x: 1, y: 0 }, { x: 0, y: 1 })).toBe(1);
    expect(crossVec2({ x: 1, y: 0 }, { x: 1, y: 0 })).toBe(0);
  });

  it('areCollinear', () => {
    expect(areCollinear({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 })).toBe(true);
    expect(areCollinear({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 3 })).toBe(false);
  });

  it('arePointsClose', () => {
    expect(arePointsClose({ x: 0, y: 0 }, { x: 0.001, y: 0.001 }, 0.01)).toBe(true);
    expect(arePointsClose({ x: 0, y: 0 }, { x: 1, y: 1 }, 0.01)).toBe(false);
  });

  it('lerp', () => {
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(0, 10, 1)).toBe(10);
  });

  it('lerpVec2', () => {
    const v = lerpVec2({ x: 0, y: 0 }, { x: 10, y: 20 }, 0.5);
    expect(v.x).toBe(5);
    expect(v.y).toBe(10);
  });
});

describe('BBox operations', () => {
  it('bboxFromPoints', () => {
    const bb = bboxFromPoints([
      { x: 1, y: 2 },
      { x: 5, y: 8 },
      { x: -1, y: 3 },
    ]);
    expect(bb).toEqual({ minX: -1, minY: 2, maxX: 5, maxY: 8 });
  });

  it('bboxFromPoints empty', () => {
    const bb = bboxFromPoints([]);
    expect(bb).toEqual({ minX: 0, minY: 0, maxX: 0, maxY: 0 });
  });

  it('bboxUnion', () => {
    const a: BBox = { minX: 0, minY: 0, maxX: 10, maxY: 10 };
    const b: BBox = { minX: 5, minY: 5, maxX: 15, maxY: 20 };
    const u = bboxUnion(a, b);
    expect(u).toEqual({ minX: 0, minY: 0, maxX: 15, maxY: 20 });
  });
});

describe('Transform operations', () => {
  it('IDENTITY_TRANSFORM does not change points', () => {
    const p = transformPoint(IDENTITY_TRANSFORM, { x: 5, y: 10 });
    expect(p.x).toBe(5);
    expect(p.y).toBe(10);
  });

  it('composeTransforms', () => {
    const t1: Transform = { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 };
    const t2: Transform = { a: 1, b: 0, c: 0, d: 1, e: 10, f: 20 };
    const composed = composeTransforms(t1, t2);
    const p = transformPoint(composed, { x: 1, y: 1 });
    expect(p.x).toBeCloseTo(12);
    expect(p.y).toBeCloseTo(22);
  });

  it('invertTransform', () => {
    const t: Transform = { a: 2, b: 1, c: -1, d: 3, e: 5, f: 7 };
    const inv = invertTransform(t);
    const composed = composeTransforms(t, inv);
    const p = transformPoint(composed, { x: 3, y: 4 });
    expect(p.x).toBeCloseTo(3);
    expect(p.y).toBeCloseTo(4);
  });
});
