import { describe, it, expect } from 'vitest';
import {
  projectPointOnLine, pointToLineDistance, linesAreCollinear, linesOverlap,
  lineLineIntersection, circleFromThreePoints, fitCircleToPoints, fitLineToPoints,
  bezierPoint, bezierToPolyline, polylineArea, isPolylineClosed,
} from '@vectorcad/cad-geometry';

describe('Line operations', () => {
  it('projectPointOnLine', () => {
    const p = projectPointOnLine({ x: 5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 });
    expect(p.x).toBeCloseTo(5);
    expect(p.y).toBeCloseTo(0);
  });

  it('projectPointOnLine clamps at endpoints', () => {
    const p1 = projectPointOnLine({ x: -5, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 });
    expect(p1.x).toBeCloseTo(0);
    const p2 = projectPointOnLine({ x: 15, y: 5 }, { x: 0, y: 0 }, { x: 10, y: 0 });
    expect(p2.x).toBeCloseTo(10);
  });

  it('pointToLineDistance', () => {
    const d = pointToLineDistance({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 });
    expect(d).toBeCloseTo(3);
  });

  it('linesAreCollinear', () => {
    expect(linesAreCollinear({ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }, 0.1)).toBe(true);
    expect(linesAreCollinear({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: 2 }, 0.1)).toBe(false);
  });

  it('linesOverlap', () => {
    expect(linesOverlap({ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 3, y: 0 }, { x: 8, y: 0 }, 0.1)).toBe(true);
    expect(linesOverlap({ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 5, y: 0 }, { x: 8, y: 0 }, 0.1)).toBe(false);
  });

  it('lineLineIntersection', () => {
    const p = lineLineIntersection({ x: 0, y: 0 }, { x: 10, y: 10 }, { x: 10, y: 0 }, { x: 0, y: 10 });
    expect(p).not.toBeNull();
    expect(p!.x).toBeCloseTo(5);
    expect(p!.y).toBeCloseTo(5);
  });

  it('lineLineIntersection parallel', () => {
    const p = lineLineIntersection({ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 0, y: 5 }, { x: 10, y: 5 });
    expect(p).toBeNull();
  });
});

describe('Circle detection', () => {
  it('circleFromThreePoints', () => {
    const result = circleFromThreePoints(
      { x: 1, y: 0 },
      { x: 0, y: 1 },
      { x: -1, y: 0 },
    );
    expect(result).not.toBeNull();
    expect(result!.center.x).toBeCloseTo(0);
    expect(result!.center.y).toBeCloseTo(0);
    expect(result!.radius).toBeCloseTo(1);
  });

  it('fitCircleToPoints', () => {
    const points = [];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      points.push({ x: 5 + 3 * Math.cos(angle), y: 5 + 3 * Math.sin(angle) });
    }
    const result = fitCircleToPoints(points);
    expect(result).not.toBeNull();
    expect(result!.center.x).toBeCloseTo(5, 0);
    expect(result!.center.y).toBeCloseTo(5, 0);
    expect(result!.radius).toBeCloseTo(3, 0);
  });

  it('fitLineToPoints', () => {
    const points = [
      { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 4, y: 0 }, { x: 6, y: 0 },
    ];
    const result = fitLineToPoints(points);
    expect(result).not.toBeNull();
    expect(result!.start.x).toBeCloseTo(0, 0);
    expect(result!.end.x).toBeCloseTo(6, 0);
  });
});

describe('Bezier curves', () => {
  it('bezierPoint at t=0 and t=1', () => {
    const p0 = { x: 0, y: 0 };
    const p1 = { x: 2, y: 8 };
    const p2 = { x: 8, y: 8 };
    const p3 = { x: 10, y: 0 };
    const start = bezierPoint(0, p0, p1, p2, p3);
    const end = bezierPoint(1, p0, p1, p2, p3);
    expect(start.x).toBeCloseTo(0);
    expect(start.y).toBeCloseTo(0);
    expect(end.x).toBeCloseTo(10);
    expect(end.y).toBeCloseTo(0);
  });

  it('bezierToPolyline returns correct number of points', () => {
    const pts = bezierToPolyline(
      { x: 0, y: 0 }, { x: 2, y: 8 }, { x: 8, y: 8 }, { x: 10, y: 0 },
      10,
    );
    expect(pts).toHaveLength(11);
  });
});

describe('Polyline operations', () => {
  it('polylineArea of square', () => {
    const area = polylineArea([
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 },
    ]);
    expect(area).toBeCloseTo(100);
  });

  it('isPolylineClosed', () => {
    expect(isPolylineClosed([
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 0, y: 0 },
    ])).toBe(true);
    expect(isPolylineClosed([
      { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 },
    ])).toBe(false);
  });
});
