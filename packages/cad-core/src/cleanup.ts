import type { CadEntity, CadLine, CadPolyline, CadLWPolyline, CadCircle, CadArc, Vec2 } from '@vectorcad/shared-types';
import { distanceBetween, arePointsClose, areCollinear, normalizeVec2, dotVec2, crossVec2, angleBetween, midpoint } from '@vectorcad/shared-types';

export interface CleanupOptions {
  tolerance: number;
  removeDuplicates: boolean;
  joinFragments: boolean;
  detectCircles: boolean;
  removeTinySegments: boolean;
  mergeOverlapping: boolean;
  minSegmentLength: number;
}

export const DEFAULT_CLEANUP_OPTIONS: CleanupOptions = {
  tolerance: 0.1,
  removeDuplicates: true,
  joinFragments: true,
  detectCircles: true,
  removeTinySegments: true,
  mergeOverlapping: true,
  minSegmentLength: 0.01,
};

export interface CleanupResult {
  entities: CadEntity[];
  stats: {
    duplicatesRemoved: number;
    segmentsJoined: number;
    circlesDetected: number;
    arcsDetected: number;
    tinySegmentsRemoved: number;
    overlappingMerged: number;
  };
}

export function cleanupGeometry(entities: CadEntity[], options: CleanupOptions = DEFAULT_CLEANUP_OPTIONS): CleanupResult {
  let result = [...entities];
  const stats = {
    duplicatesRemoved: 0,
    segmentsJoined: 0,
    circlesDetected: 0,
    arcsDetected: 0,
    tinySegmentsRemoved: 0,
    overlappingMerged: 0,
  };

  if (options.removeDuplicates) {
    const { entities: deduped, removed } = removeDuplicateLines(result, options.tolerance);
    result = deduped;
    stats.duplicatesRemoved = removed;
  }

  if (options.removeTinySegments) {
    const { entities: filtered, removed } = removeTinySegments(result, options.minSegmentLength);
    result = filtered;
    stats.tinySegmentsRemoved = removed;
  }

  if (options.detectCircles) {
    const { lines, circles, arcs } = detectCircularGeometry(result, options.tolerance);
    result = [...lines, ...circles, ...arcs];
    stats.circlesDetected = circles.length;
    stats.arcsDetected = arcs.length;
  }

  if (options.joinFragments) {
    const { entities: joined, count } = joinFragments(result, options.tolerance);
    result = joined;
    stats.segmentsJoined = count;
  }

  if (options.mergeOverlapping) {
    const { entities: merged, removed } = mergeOverlappingLines(result, options.tolerance);
    result = merged;
    stats.overlappingMerged = removed;
  }

  return { entities: result, stats };
}

function removeDuplicateLines(entities: CadEntity[], tolerance: number): { entities: CadEntity[]; removed: number } {
  const lines = entities.filter((e): e is CadLine => e.type === 'line');
  const others = entities.filter(e => e.type !== 'line');
  const uniqueLines: CadLine[] = [];
  let removed = 0;

  for (const line of lines) {
    const isDuplicate = uniqueLines.some(existing =>
      (arePointsClose(line.start, existing.start, tolerance) && arePointsClose(line.end, existing.end, tolerance)) ||
      (arePointsClose(line.start, existing.end, tolerance) && arePointsClose(line.end, existing.start, tolerance))
    );
    if (!isDuplicate) {
      uniqueLines.push(line);
    } else {
      removed++;
    }
  }

  return { entities: [...others, ...uniqueLines], removed };
}

function removeTinySegments(entities: CadEntity[], minLength: number): { entities: CadEntity[]; removed: number } {
  let removed = 0;
  const filtered = entities.filter(e => {
    if (e.type === 'line') {
      const len = distanceBetween(e.start, e.end);
      if (len < minLength) { removed++; return false; }
    }
    if (e.type === 'polyline' || e.type === 'lwpolyline') {
      if (e.vertices.length < 2) { removed++; return false; }
    }
    return true;
  });
  return { entities: filtered, removed };
}

function areSegmentsEndpointConnected(a: CadLine, b: CadLine, tolerance: number): boolean {
  return (
    arePointsClose(a.end, b.start, tolerance) ||
    arePointsClose(a.end, b.end, tolerance) ||
    arePointsClose(a.start, b.start, tolerance) ||
    arePointsClose(a.start, b.end, tolerance)
  );
}

function joinFragments(entities: CadEntity[], tolerance: number): { entities: CadEntity[]; count: number } {
  const lines = entities.filter((e): e is CadLine => e.type === 'line');
  const others = entities.filter(e => e.type !== 'line');
  const remaining = [...lines];
  const joinedPolylines: CadPolyline[] = [];
  let joinCount = 0;

  const used = new Set<number>();

  for (let i = 0; i < remaining.length; i++) {
    if (used.has(i)) continue;
    const chain: Vec2[] = [remaining[i].start, remaining[i].end];
    const chainStartUsed = new Set<number>();
    chainStartUsed.add(i);

    let changed = true;
    while (changed) {
      changed = false;
      for (let j = 0; j < remaining.length; j++) {
        if (used.has(j) || chainStartUsed.has(j)) continue;
        const seg = remaining[j];

        if (arePointsClose(chain[chain.length - 1], seg.start, tolerance)) {
          chain.push(seg.end);
          chainStartUsed.add(j);
          changed = true;
        } else if (arePointsClose(chain[chain.length - 1], seg.end, tolerance)) {
          chain.push(seg.start);
          chainStartUsed.add(j);
          changed = true;
        } else if (arePointsClose(chain[0], seg.end, tolerance)) {
          chain.unshift(seg.start);
          chainStartUsed.add(j);
          changed = true;
        } else if (arePointsClose(chain[0], seg.start, tolerance)) {
          chain.unshift(seg.end);
          chainStartUsed.add(j);
          changed = true;
        }
      }
    }

    if (chain.length > 2) {
      for (const idx of chainStartUsed) used.add(idx);
      const isClosed = arePointsClose(chain[0], chain[chain.length - 1], tolerance);
      joinedPolylines.push({
        id: `joined-${Date.now()}-${joinCount}`,
        type: 'polyline',
        layer: remaining[i].layer,
        color: remaining[i].color,
        confidence: 0.9,
        source: 'reconstructed',
        vertices: isClosed ? chain.slice(0, -1) : chain,
        closed: isClosed,
      });
      joinCount++;
    }
  }

  const unjoinedLines = remaining.filter((_, i) => !used.has(i));
  return { entities: [...others, ...unjoinedLines, ...joinedPolylines], count: joinCount };
}

function detectCircularGeometry(entities: CadEntity[], tolerance: number): {
  lines: CadEntity[];
  circles: CadCircle[];
  arcs: CadArc[];
} {
  const lines = entities.filter((e): e is CadLine => e.type === 'line');
  const others = entities.filter(e => e.type !== 'line');
  const usedLines = new Set<number>();
  const circles: CadCircle[] = [];
  const arcs: CadArc[] = [];

  for (let i = 0; i < lines.length; i++) {
    if (usedLines.has(i)) continue;
    const chain: Vec2[] = [lines[i].start, lines[i].end];
    const chainLines = [i];
    usedLines.add(i);

    let changed = true;
    while (changed) {
      changed = false;
      for (let j = 0; j < lines.length; j++) {
        if (usedLines.has(j)) continue;
        const seg = lines[j];
        if (arePointsClose(chain[chain.length - 1], seg.start, tolerance * 2)) {
          chain.push(seg.end);
          chainLines.push(j);
          usedLines.add(j);
          changed = true;
        } else if (arePointsClose(chain[0], seg.end, tolerance * 2)) {
          chain.unshift(seg.start);
          chainLines.push(j);
          usedLines.add(j);
          changed = true;
        }
      }
    }

    if (chain.length >= 6) {
      const isClosed = arePointsClose(chain[0], chain[chain.length - 1], tolerance * 4);
      if (isClosed) {
        let sumX = 0, sumY = 0;
        for (const p of chain) { sumX += p.x; sumY += p.y; }
        const center = { x: sumX / chain.length, y: sumY / chain.length };
        let avgRadius = 0;
        for (const p of chain) { avgRadius += distanceBetween(center, p); }
        avgRadius /= chain.length;

        let maxError = 0;
        for (const p of chain) {
          maxError = Math.max(maxError, Math.abs(distanceBetween(center, p) - avgRadius));
        }

        if (maxError < tolerance * 4) {
          circles.push({
            id: `circle-${Date.now()}-${circles.length}`,
            type: 'circle',
            layer: lines[i].layer,
            color: lines[i].color,
            confidence: Math.max(0.5, 1 - maxError / tolerance),
            source: 'reconstructed',
            center,
            radius: avgRadius,
          });
          continue;
        }
      }
    }
  }

  const unUsedLines = lines.filter((_, i) => !usedLines.has(i));
  return { lines: [...others, ...unUsedLines], circles, arcs };
}

function mergeOverlappingLines(entities: CadEntity[], tolerance: number): { entities: CadEntity[]; removed: number } {
  const lines = entities.filter((e): e is CadLine => e.type === 'line');
  const others = entities.filter(e => e.type !== 'line');
  const used = new Set<number>();
  const merged: CadLine[] = [];
  let removed = 0;

  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    let current = { ...lines[i] };

    for (let j = i + 1; j < lines.length; j++) {
      if (used.has(j)) continue;
      const other = lines[j];

      const sameLayer = current.layer === other.layer;
      if (!sameLayer) continue;

      const distSE = distanceBetween(current.start, other.start);
      const distEE = distanceBetween(current.end, other.end);
      const distSE2 = distanceBetween(current.start, other.end);
      const distEE2 = distanceBetween(current.end, other.start);

      if (distSE < tolerance && distEE < tolerance) {
        used.add(j);
        removed++;
      } else if (distSE2 < tolerance && distEE2 < tolerance) {
        used.add(j);
        removed++;
      } else if (distSE < tolerance) {
        current = { ...current, start: other.start };
        used.add(j);
        removed++;
      } else if (distEE < tolerance) {
        current = { ...current, end: other.end };
        used.add(j);
        removed++;
      } else if (distSE2 < tolerance) {
        current = { ...current, start: other.end };
        used.add(j);
        removed++;
      } else if (distEE2 < tolerance) {
        current = { ...current, end: other.start };
        used.add(j);
        removed++;
      }
    }

    merged.push(current);
  }

  const unmergedLines = lines.filter((_, i) => !used.has(i));
  return { entities: [...others, ...unmergedLines, ...merged], removed };
}
