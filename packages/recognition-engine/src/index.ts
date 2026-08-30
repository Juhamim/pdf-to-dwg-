import type { CadEntity, CadDimension, CadLine, CadText, Vec2 } from '@vectorcad/shared-types';
import { distanceBetween, normalizeVec2, crossVec2, midpoint } from '@vectorcad/shared-types';

export interface RecognitionResult {
  type: string;
  confidence: number;
  bbox: { x: number; y: number; width: number; height: number };
  geometry: CadEntity[];
  layer: string;
  metadata?: Record<string, unknown>;
}

export interface DimensionPattern {
  type: 'horizontal' | 'vertical' | 'aligned' | 'radial' | 'diameter';
  lines: CadLine[];
  text?: CadText;
  confidence: number;
}

export function detectDimensions(entities: CadEntity[]): DimensionPattern[] {
  const lines = entities.filter((e): e is CadLine => e.type === 'line');
  const texts = entities.filter((e): e is CadText => e.type === 'text');
  const patterns: DimensionPattern[] = [];

  for (let i = 0; i < lines.length; i++) {
    for (let j = i + 1; j < lines.length; j++) {
      const line1 = lines[i];
      const line2 = lines[j];

      const isParallel =
        Math.abs(crossVec2(
          normalizeVec2({ x: line1.end.x - line1.start.x, y: line1.end.y - line1.start.y }),
          normalizeVec2({ x: line2.end.x - line2.start.x, y: line2.end.y - line2.start.y })
        )) < 0.1;

      if (!isParallel) continue;

      const len1 = distanceBetween(line1.start, line1.end);
      const len2 = distanceBetween(line2.start, line2.end);

      if (Math.abs(len1 - len2) > Math.max(len1, len2) * 0.3) continue;

      const mid = midpoint(line1.start, line2.start);
      const nearbyText = texts.find(t =>
        distanceBetween(t.position, mid) < Math.max(len1, len2)
      );

      const isHorizontal = Math.abs(line1.end.y - line1.start.y) < Math.abs(line1.end.x - line1.start.x) * 0.3;
      const isVertical = Math.abs(line1.end.x - line1.start.x) < Math.abs(line1.end.y - line1.start.y) * 0.3;

      let dimType: DimensionPattern['type'] = 'aligned';
      if (isHorizontal) dimType = 'horizontal';
      else if (isVertical) dimType = 'vertical';

      patterns.push({
        type: dimType,
        lines: [line1, line2],
        text: nearbyText,
        confidence: 0.5 + (nearbyText ? 0.3 : 0) + (isHorizontal || isVertical ? 0.1 : 0),
      });
    }
  }

  return patterns;
}

export function detectTextBlocks(entities: CadEntity[]): RecognitionResult[] {
  const texts = entities.filter((e): e is CadText => e.type === 'text');
  const results: RecognitionResult[] = [];

  const clusters: CadText[][] = [];
  const used = new Set<number>();

  for (let i = 0; i < texts.length; i++) {
    if (used.has(i)) continue;
    const cluster = [texts[i]];
    used.add(i);

    for (let j = i + 1; j < texts.length; j++) {
      if (used.has(j)) continue;
      const lastInCluster = cluster[cluster.length - 1];
      if (distanceBetween(lastInCluster.position, texts[j].position) < 100) {
        cluster.push(texts[j]);
        used.add(j);
      }
    }

    if (cluster.length >= 2) {
      clusters.push(cluster);
    }
  }

  for (const cluster of clusters) {
    const xs = cluster.map(t => t.position.x);
    const ys = cluster.map(t => t.position.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const maxX = Math.max(...xs);
    const maxY = Math.max(...ys);

    const content = cluster.map(t => t.content).join(' ');

    results.push({
      type: 'text-block',
      confidence: 0.9,
      bbox: { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
      geometry: cluster,
      layer: cluster[0].layer,
      metadata: { content },
    });
  }

  return results;
}

export function detectTitleBlock(entities: CadEntity[]): RecognitionResult | null {
  const texts = entities.filter((e): e is CadText => e.type === 'text');
  if (texts.length === 0) return null;

  const textsWithSize = texts.filter(t => t.height > 10);
  if (textsWithSize.length === 0) return null;

  const xs = textsWithSize.map(t => t.position.x);
  const ys = textsWithSize.map(t => t.position.y);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);

  const titleBlockTexts = textsWithSize.filter(t =>
    t.position.x > maxX * 0.6 && t.position.y > maxY * 0.6
  );

  if (titleBlockTexts.length === 0) return null;

  return {
    type: 'titleblock',
    confidence: 0.7,
    bbox: {
      x: Math.min(...titleBlockTexts.map(t => t.position.x)),
      y: Math.min(...titleBlockTexts.map(t => t.position.y)),
      width: Math.max(...titleBlockTexts.map(t => t.position.x)) - Math.min(...titleBlockTexts.map(t => t.position.x)),
      height: Math.max(...titleBlockTexts.map(t => t.position.y)) - Math.min(...titleBlockTexts.map(t => t.position.y)),
    },
    geometry: titleBlockTexts,
    layer: 'A-ANNO',
    metadata: { content: titleBlockTexts.map(t => t.content).join(' ') },
  };
}
