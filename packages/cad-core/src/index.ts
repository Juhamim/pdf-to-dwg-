import type {
  UniversalCadModel, CadPage, CadEntity, CadLayer,
  CadLine, CadPolyline, CadLWPolyline, CadArc, CadCircle,
  CadEllipse, CadText, CadMText, CadDimension,
  CadBlock, CadImage, BBox, ConversionQualityReport,
  ConversionStatistics, QualityIssue, DetectedScale, CadUnit,
} from '@vectorcad/shared-types';
import { bboxFromPoints, bboxUnion } from '@vectorcad/shared-types';

let entityCounter = 0;

export function generateId(): string {
  return `cad-${Date.now()}-${++entityCounter}`;
}

export function createEmptyModel(): UniversalCadModel {
  return {
    version: '1.0.0',
    pages: [],
    blocks: [],
    globalLayers: [],
    metadata: {
      pageCount: 0,
    },
    boundingBox: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
  };
}

export function createEmptyPage(pageNumber: number, width: number, height: number): CadPage {
  return {
    id: `page-${pageNumber}`,
    pageNumber,
    width,
    height,
    entities: [],
    layers: [],
    boundingBox: { minX: 0, minY: 0, maxX: width, maxY: height },
  };
}

export function computeEntityBBox(entity: CadEntity): BBox | null {
  switch (entity.type) {
    case 'point':
      return { minX: entity.position.x, minY: entity.position.y, maxX: entity.position.x, maxY: entity.position.y };
    case 'line':
      return bboxFromPoints([entity.start, entity.end]);
    case 'polyline':
    case 'lwpolyline':
      return entity.vertices.length > 0 ? bboxFromPoints(entity.vertices) : null;
    case 'circle':
      return {
        minX: entity.center.x - entity.radius, minY: entity.center.y - entity.radius,
        maxX: entity.center.x + entity.radius, maxY: entity.center.y + entity.radius,
      };
    case 'arc': {
      const pts = sampleArc(entity.center, entity.radius, entity.startAngle, entity.endAngle, 32);
      return pts.length > 0 ? bboxFromPoints(pts) : null;
    }
    case 'text':
    case 'mtext':
      return {
        minX: entity.position.x, minY: entity.position.y,
        maxX: entity.position.x + (entity.width || entity.height * (entity.content.length || 1) * 0.6),
        maxY: entity.position.y + entity.height,
      };
    case 'ellipse': {
      const pts = sampleEllipse(entity.center, entity.majorRadius, entity.minorRadius, entity.rotation,
        entity.startAngle ?? 0, entity.endAngle ?? Math.PI * 2, 32);
      return pts.length > 0 ? bboxFromPoints(pts) : null;
    }
    case 'bezier':
      return bboxFromPoints(entity.controlPoints);
    case 'spline':
      return entity.controlPoints.length > 0 ? bboxFromPoints(entity.controlPoints) : null;
    case 'hatch': {
      const allPts = entity.boundary.flat();
      return allPts.length > 0 ? bboxFromPoints(allPts) : null;
    }
    case 'dimension':
      return bboxFromPoints([entity.definitionPoint, entity.extensionLine1Start, entity.extensionLine2Start, entity.dimensionLinePoint]);
    case 'leader':
      return entity.vertices.length > 0 ? bboxFromPoints(entity.vertices) : null;
    case 'insert':
      return { minX: entity.position.x, minY: entity.position.y, maxX: entity.position.x, maxY: entity.position.y };
    case 'block':
      return computePageBBox({ entities: entity.entities } as CadPage);
    case 'image':
      return {
        minX: entity.position.x, minY: entity.position.y,
        maxX: entity.position.x + entity.width, maxY: entity.position.y + entity.height,
      };
    default:
      return null;
  }
}

function sampleArc(center: BBox & { x: number; y: number } | { x: number; y: number }, radius: number, startAngle: number, endAngle: number, segments: number): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  let angle = startAngle;
  let end = endAngle;
  if (end < angle) end += Math.PI * 2;
  const step = (end - angle) / segments;
  for (let i = 0; i <= segments; i++) {
    const a = angle + step * i;
    pts.push({ x: center.x + radius * Math.cos(a), y: center.y + radius * Math.sin(a) });
  }
  return pts;
}

function sampleEllipse(center: { x: number; y: number }, majorR: number, minorR: number, rotation: number, startAngle: number, endAngle: number, segments: number): { x: number; y: number }[] {
  const pts: { x: number; y: number }[] = [];
  let end = endAngle;
  if (end < startAngle) end += Math.PI * 2;
  const step = (end - startAngle) / segments;
  const cosR = Math.cos(rotation), sinR = Math.sin(rotation);
  for (let i = 0; i <= segments; i++) {
    const a = startAngle + step * i;
    const ex = majorR * Math.cos(a);
    const ey = minorR * Math.sin(a);
    pts.push({
      x: center.x + ex * cosR - ey * sinR,
      y: center.y + ex * sinR + ey * cosR,
    });
  }
  return pts;
}

export function computePageBBox(page: CadPage): BBox {
  let bbox: BBox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  let hasEntities = false;
  for (const entity of page.entities) {
    const eb = computeEntityBBox(entity);
    if (eb) {
      hasEntities = true;
      bbox = bboxUnion(bbox, eb);
    }
  }
  return hasEntities ? bbox : { minX: 0, minY: 0, maxX: page.width, maxY: page.height };
}

export function addEntityToPage(page: CadPage, entity: CadEntity): void {
  page.entities.push(entity);
  const eb = computeEntityBBox(entity);
  if (eb) {
    page.boundingBox = bboxUnion(page.boundingBox, eb);
  }
  const layer = page.layers.find(l => l.name === entity.layer);
  if (layer) {
    layer.entityCount++;
  }
}

export function ensureLayer(page: CadPage, name: string, color: number = 7): CadLayer {
  let layer = page.layers.find(l => l.name === name);
  if (!layer) {
    layer = {
      name,
      color,
      lineWeight: 18,
      lineType: 'continuous',
      visible: true,
      locked: false,
      entityCount: 0,
    };
    page.layers.push(layer);
  }
  return layer;
}

export function computeModelBBox(model: UniversalCadModel): BBox {
  let bbox: BBox = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  let hasContent = false;
  for (const page of model.pages) {
    hasContent = true;
    bbox = bboxUnion(bbox, page.boundingBox);
  }
  return hasContent ? bbox : { minX: 0, minY: 0, maxX: 0, maxY: 0 };
}

export function countEntities(model: UniversalCadModel): { total: number; byType: Record<string, number> } {
  let total = 0;
  const byType: Record<string, number> = {};
  for (const page of model.pages) {
    for (const entity of page.entities) {
      total++;
      byType[entity.type] = (byType[entity.type] || 0) + 1;
    }
  }
  return { total, byType };
}

export function getEntitiesByType<T extends CadEntity>(page: CadPage, type: T['type']): T[] {
  return page.entities.filter((e): e is T => e.type === type);
}

export function computeQualityReport(model: UniversalCadModel, stats: Partial<ConversionStatistics>): ConversionQualityReport {
  const issues: QualityIssue[] = [];
  let totalEntities = 0;
  let highConfidenceEntities = 0;
  let vectorEntities = 0;
  let reconstructedEntities = 0;

  for (const page of model.pages) {
    for (const entity of page.entities) {
      totalEntities++;
      if (entity.confidence > 0.8) highConfidenceEntities++;
      if (entity.source === 'vector') vectorEntities++;
      if (entity.source === 'reconstructed') reconstructedEntities++;
    }
  }

  const geometryScore = totalEntities > 0 ? (highConfidenceEntities / totalEntities) * 100 : 0;
  const textScore = stats.textObjectsExtracted && stats.textObjectsExtracted > 0 ? 85 : 0;
  const dimScore = stats.dimensionsDetected && stats.dimensionsDetected > 0 ? 80 : 0;
  const layerScore = model.pages.length > 0 &&
    model.pages.every(p => p.layers.length > 0) ? 90 : 50;
  const scaleScore = model.metadata.detectedScale ? model.metadata.detectedScale.confidence * 100 : 50;

  const overall = (geometryScore * 0.4 + textScore * 0.2 + dimScore * 0.15 + layerScore * 0.15 + scaleScore * 0.1);

  return {
    overall: Math.round(overall),
    geometry: Math.round(geometryScore),
    text: Math.round(textScore),
    dimensions: Math.round(dimScore),
    layers: Math.round(layerScore),
    scale: Math.round(scaleScore),
    issues,
    statistics: {
      totalEntities: stats.totalEntities ?? totalEntities,
      totalLayers: stats.totalLayers ?? 0,
      vectorEntities: stats.vectorEntities ?? vectorEntities,
      rasterEntities: stats.rasterEntities ?? 0,
      ocrEntities: stats.ocrEntities ?? 0,
      reconstructedEntities: stats.reconstructedEntities ?? reconstructedEntities,
      duplicatesRemoved: stats.duplicatesRemoved ?? 0,
      segmentsJoined: stats.segmentsJoined ?? 0,
      circlesDetected: stats.circlesDetected ?? 0,
      arcsDetected: stats.arcsDetected ?? 0,
      dimensionsDetected: stats.dimensionsDetected ?? 0,
      textObjectsExtracted: stats.textObjectsExtracted ?? 0,
      processingTimeMs: stats.processingTimeMs ?? 0,
    },
  };
}
