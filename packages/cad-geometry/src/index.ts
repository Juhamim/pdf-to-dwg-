import {
  Vec2, BBox, Transform,
  IDENTITY_TRANSFORM, transformPoint, composeTransforms, invertTransform,
  bboxFromPoints, bboxUnion, distanceBetween, midpoint,
  normalizeVec2, crossVec2, dotVec2, angleBetween, areCollinear, arePointsClose,
  lerp, lerpVec2,
} from '@vectorcad/shared-types';

export type { Vec2, BBox, Transform };
export {
  IDENTITY_TRANSFORM, transformPoint, composeTransforms, invertTransform,
  bboxFromPoints, bboxUnion, distanceBetween, midpoint,
  normalizeVec2, crossVec2, dotVec2, angleBetween, areCollinear, arePointsClose,
  lerp, lerpVec2,
};

export function projectPointOnLine(point: Vec2, lineStart: Vec2, lineEnd: Vec2): Vec2 {
  const d = { x: lineEnd.x - lineStart.x, y: lineEnd.y - lineStart.y };
  const lenSq = d.x * d.x + d.y * d.y;
  if (lenSq < 1e-12) return { ...lineStart };
  const t = Math.max(0, Math.min(1, ((point.x - lineStart.x) * d.x + (point.y - lineStart.y) * d.y) / lenSq));
  return { x: lineStart.x + t * d.x, y: lineStart.y + t * d.y };
}

export function pointToLineDistance(point: Vec2, lineStart: Vec2, lineEnd: Vec2): number {
  const proj = projectPointOnLine(point, lineStart, lineEnd);
  return distanceBetween(point, proj);
}

export function segmentsAreClose(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2, tolerance: number): boolean {
  return (
    pointToLineDistance(a1, b1, b2) < tolerance ||
    pointToLineDistance(a2, b1, b2) < tolerance ||
    pointToLineDistance(b1, a1, a2) < tolerance ||
    pointToLineDistance(b2, a1, a2) < tolerance
  );
}

export function linesAreCollinear(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2, tolerance: number): boolean {
  const d1 = normalizeVec2({ x: a2.x - a1.x, y: a2.y - a1.y });
  const d2 = normalizeVec2({ x: b2.x - b1.x, y: b2.y - b1.y });
  const parallel = Math.abs(Math.abs(dotVec2(d1, d2)) - 1) < tolerance;
  if (!parallel) return false;
  const cross = crossVec2(d1, { x: b1.x - a1.x, y: b1.y - a1.y });
  return Math.abs(cross) < tolerance;
}

export function linesOverlap(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2, tolerance: number): boolean {
  if (!linesAreCollinear(a1, a2, b1, b2, tolerance)) return false;
  const dir = normalizeVec2({ x: a2.x - a1.x, y: a2.y - a1.y });
  const projA1 = dotVec2(a1, dir);
  const projA2 = dotVec2(a2, dir);
  const projB1 = dotVec2(b1, dir);
  const projB2 = dotVec2(b2, dir);
  const aMin = Math.min(projA1, projA2);
  const aMax = Math.max(projA1, projA2);
  const bMin = Math.min(projB1, projB2);
  const bMax = Math.max(projB1, projB2);
  return aMin <= bMax + tolerance && bMin <= aMax + tolerance;
}

export function lineLineIntersection(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): Vec2 | null {
  const d1 = { x: a2.x - a1.x, y: a2.y - a1.y };
  const d2 = { x: b2.x - b1.x, y: b2.y - b1.y };
  const cross = crossVec2(d1, d2);
  if (Math.abs(cross) < 1e-12) return null;
  const t = crossVec2({ x: b1.x - a1.x, y: b1.y - a1.y }, d2) / cross;
  return { x: a1.x + t * d1.x, y: a1.y + t * d1.y };
}

export function projectPointOnCircle(point: Vec2, center: Vec2, radius: number): Vec2 {
  const dir = normalizeVec2({ x: point.x - center.x, y: point.y - center.y });
  return { x: center.x + dir.x * radius, y: center.y + dir.y * radius };
}

export function circleFromThreePoints(p1: Vec2, p2: Vec2, p3: Vec2): { center: Vec2; radius: number } | null {
  const ax = p1.x; const ay = p1.y;
  const bx = p2.x; const by = p2.y;
  const cx = p3.x; const cy = p3.y;
  const D = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by));
  if (Math.abs(D) < 1e-12) return null;
  const ux = ((ax * ax + ay * ay) * (by - cy) + (bx * bx + by * by) * (cy - ay) + (cx * cx + cy * cy) * (ay - by)) / D;
  const uy = ((ax * ax + ay * ay) * (cx - bx) + (bx * bx + by * by) * (ax - cx) + (cx * cx + cy * cy) * (bx - ax)) / D;
  const center = { x: ux, y: uy };
  const radius = distanceBetween(center, p1);
  return { center, radius };
}

export function fitCircleToPoints(points: Vec2[]): { center: Vec2; radius: number; error: number } | null {
  if (points.length < 3) return null;
  let sumX = 0, sumY = 0;
  for (const p of points) { sumX += p.x; sumY += p.y; }
  const cx = sumX / points.length;
  const cy = sumY / points.length;
  let center = { x: cx, y: cy };
  let radius = 0;
  for (const p of points) {
    radius += distanceBetween(center, p);
  }
  radius /= points.length;

  for (let iter = 0; iter < 10; iter++) {
    let dSumX = 0, dSumY = 0, denom = 0;
    for (const p of points) {
      const dx = p.x - center.x;
      const dy = p.y - center.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1e-12;
      dSumX += dx * (1 - radius / dist);
      dSumY += dy * (1 - radius / dist);
      denom += (dx * dx + dy * dy);
    }
    if (Math.abs(denom) < 1e-12) break;
    center.x += dSumX * 2 / points.length;
    center.y += dSumY * 2 / points.length;
    radius = 0;
    for (const p of points) {
      radius += distanceBetween(center, p);
    }
    radius /= points.length;
  }

  let error = 0;
  for (const p of points) {
    const diff = distanceBetween(center, p) - radius;
    error += diff * diff;
  }
  error = Math.sqrt(error / points.length);

  return { center, radius, error };
}

export function fitLineToPoints(points: Vec2[]): { start: Vec2; end: Vec2; error: number } | null {
  if (points.length < 2) return null;
  let sumX = 0, sumY = 0;
  for (const p of points) { sumX += p.x; sumY += p.y; }
  const meanX = sumX / points.length;
  const meanY = sumY / points.length;

  let ssXY = 0, ssXX = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    ssXY += dx * dy;
    ssXX += dx * dx;
  }

  let dir: Vec2;
  if (Math.abs(ssXX) > 1e-12) {
    const slope = ssXY / ssXX;
    dir = normalizeVec2({ x: 1, y: slope });
  } else {
    dir = { x: 0, y: 1 };
  }

  let minProj = Infinity, maxProj = -Infinity;
  for (const p of points) {
    const proj = dotVec2({ x: p.x - meanX, y: p.y - meanY }, dir);
    if (proj < minProj) minProj = proj;
    if (proj > maxProj) maxProj = proj;
  }

  const start = { x: meanX + dir.x * minProj, y: meanY + dir.y * minProj };
  const end = { x: meanX + dir.x * maxProj, y: meanY + dir.y * maxProj };

  let error = 0;
  for (const p of points) {
    error += pointToLineDistance(p, start, end);
  }
  error /= points.length;

  return { start, end, error };
}

export function bezierPoint(t: number, p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2): Vec2 {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

export function bezierToPolyline(
  p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2,
  segments: number = 20
): Vec2[] {
  const points: Vec2[] = [];
  for (let i = 0; i <= segments; i++) {
    points.push(bezierPoint(i / segments, p0, p1, p2, p3));
  }
  return points;
}

export function polylineArea(vertices: Vec2[]): number {
  let area = 0;
  const n = vertices.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    area += vertices[i].x * vertices[j].y;
    area -= vertices[j].x * vertices[i].y;
  }
  return Math.abs(area / 2);
}

export function isPolylineClosed(vertices: Vec2[], tolerance: number = 1e-6): boolean {
  if (vertices.length < 3) return false;
  return arePointsClose(vertices[0], vertices[vertices.length - 1], tolerance);
}

