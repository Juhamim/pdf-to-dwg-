import type {
  UniversalCadModel, CadBlock, CadEntity, CadLayer,
  CadUnit, CadColor,
} from '@vectorcad/shared-types';

const DXF_VERSION = 'AC1021';

function dxfValue(val: string | number): string {
  return typeof val === 'number' ? val.toFixed(6) : val;
}

function colorToDxfColor(color: CadColor): number {
  if (typeof color === 'number') return color;
  if (typeof color === 'string') {
    if (color.startsWith('#')) {
      const r = parseInt(color.slice(1, 3), 16);
      const g = parseInt(color.slice(3, 5), 16);
      const b = parseInt(color.slice(5, 7), 16);
      if (r > 200 && g < 50 && b < 50) return 1;
      if (g > 200 && r < 50 && b < 50) return 3;
      if (b > 200 && r < 50 && g < 50) return 5;
      if (r > 200 && g > 200 && b < 50) return 2;
      if (r < 50 && g > 200 && b > 200) return 4;
      if (r > 200 && g < 50 && b > 200) return 6;
      if (r < 80 && g < 80 && b < 80) return 8;
      return 7;
    }
  }
  return 7;
}

function unitToDxf(unit?: CadUnit): number {
  switch (unit) {
    case 'millimeters': return 4;
    case 'centimeters': return 5;
    case 'meters': return 6;
    case 'inches': return 1;
    case 'feet': return 2;
    default: return 0;
  }
}

function writeGroup(code: number, value: string | number): string {
  return `${code}\n${dxfValue(value)}\n`;
}

function writeHeadersection(unit: CadUnit = 'millimeters'): string {
  let s = '0\nSECTION\n2\nHEADER\n';
  s += writeGroup(9, '$ACADVER');
  s += writeGroup(1, DXF_VERSION);
  s += writeGroup(9, '$INSUNITS');
  s += writeGroup(70, unitToDxf(unit));
  s += writeGroup(9, '$EXTMIN');
  s += writeGroup(10, '0.0');
  s += writeGroup(20, '0.0');
  s += writeGroup(9, '$EXTMAX');
  s += writeGroup(10, '1000.0');
  s += writeGroup(20, '1000.0');
  s += '0\nENDSEC\n';
  return s;
}

function writeTablesSection(layers: CadLayer[]): string {
  let s = '0\nSECTION\n2\nTABLES\n';
  s += '0\nTABLE\n2\nLAYER\n70\n' + layers.length + '\n';
  for (const layer of layers) {
    s += '0\nLAYER\n';
    s += writeGroup(2, layer.name);
    s += writeGroup(70, 0);
    s += writeGroup(62, colorToDxfColor(layer.color));
    s += writeGroup(6, layer.lineType || 'Continuous');
  }
  s += '0\nENDTAB\n';

  s += '0\nTABLE\n2\nLTYPE\n70\n1\n';
  s += '0\nLTYPE\n';
  s += writeGroup(2, 'Continuous');
  s += writeGroup(70, 0);
  s += writeGroup(3, 'Solid line');
  s += writeGroup(73, 0);
  s += writeGroup(40, '0.0');
  s += '0\nENDTAB\n';

  s += '0\nENDSEC\n';
  return s;
}

function writeEntities(entities: CadEntity[]): string {
  let s = '';
  for (const entity of entities) {
    s += writeEntity(entity);
  }
  return s;
}

function writeEntity(entity: CadEntity): string {
  let s = '';
  const layer = entity.layer || '0';
  const color = colorToDxfColor(entity.color ?? 7);

  switch (entity.type) {
    case 'point':
      s += '0\nPOINT\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.position.x);
      s += writeGroup(20, entity.position.y);
      s += writeGroup(30, 0);
      break;

    case 'line':
      s += '0\nLINE\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.start.x);
      s += writeGroup(20, entity.start.y);
      s += writeGroup(30, 0);
      s += writeGroup(11, entity.end.x);
      s += writeGroup(21, entity.end.y);
      s += writeGroup(31, 0);
      break;

    case 'polyline':
    case 'lwpolyline':
      if (entity.vertices.length < 2) break;
      s += '0\nLWPOLYLINE\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(90, entity.vertices.length);
      s += writeGroup(70, entity.closed ? 1 : 0);
      for (const v of entity.vertices) {
        s += writeGroup(10, v.x);
        s += writeGroup(20, v.y);
        s += writeGroup(30, 0);
      }
      break;

    case 'circle':
      s += '0\nCIRCLE\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.center.x);
      s += writeGroup(20, entity.center.y);
      s += writeGroup(30, 0);
      s += writeGroup(40, entity.radius);
      break;

    case 'arc':
      s += '0\nARC\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.center.x);
      s += writeGroup(20, entity.center.y);
      s += writeGroup(30, 0);
      s += writeGroup(40, entity.radius);
      s += writeGroup(50, (entity.startAngle * 180) / Math.PI);
      s += writeGroup(51, (entity.endAngle * 180) / Math.PI);
      break;

    case 'ellipse': {
      s += '0\nELLIPSE\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.center.x);
      s += writeGroup(20, entity.center.y);
      s += writeGroup(30, 0);
      const cosR = Math.cos(entity.rotation), sinR = Math.sin(entity.rotation);
      s += writeGroup(11, entity.majorRadius * cosR);
      s += writeGroup(21, entity.majorRadius * sinR);
      s += writeGroup(31, 0);
      s += writeGroup(40, entity.minorRadius / entity.majorRadius);
      const startAngle = entity.startAngle ?? 0;
      const endAngle = entity.endAngle ?? Math.PI * 2;
      s += writeGroup(41, startAngle);
      s += writeGroup(42, endAngle);
      break;
    }

    case 'spline': {
      s += '0\nSPLINE\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(71, entity.degree);
      s += writeGroup(72, entity.knots.length);
      s += writeGroup(73, entity.controlPoints.length);
      s += writeGroup(74, 0);
      for (const k of entity.knots) {
        s += writeGroup(40, k);
      }
      for (const cp of entity.controlPoints) {
        s += writeGroup(10, cp.x);
        s += writeGroup(20, cp.y);
        s += writeGroup(30, 0);
      }
      break;
    }

    case 'text':
      s += '0\nTEXT\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.position.x);
      s += writeGroup(20, entity.position.y);
      s += writeGroup(30, 0);
      s += writeGroup(40, entity.height);
      s += writeGroup(1, entity.content);
      if (entity.rotation) s += writeGroup(50, entity.rotation);
      break;

    case 'mtext':
      s += '0\nMTEXT\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.position.x);
      s += writeGroup(20, entity.position.y);
      s += writeGroup(30, 0);
      s += writeGroup(40, entity.height);
      s += writeGroup(1, entity.content);
      if (entity.rotation) s += writeGroup(50, entity.rotation);
      break;

    case 'dimension': {
      s += '0\nDIMENSION\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(10, entity.definitionPoint.x);
      s += writeGroup(20, entity.definitionPoint.y);
      s += writeGroup(30, 0);
      s += writeGroup(13, entity.extensionLine1Start.x);
      s += writeGroup(23, entity.extensionLine1Start.y);
      s += writeGroup(14, entity.extensionLine2Start.x);
      s += writeGroup(24, entity.extensionLine2Start.y);
      s += writeGroup(15, entity.dimensionLinePoint.x);
      s += writeGroup(25, entity.dimensionLinePoint.y);
      s += writeGroup(42, entity.measurement ?? 0);
      s += writeGroup(1, entity.text);
      if (entity.rotation) s += writeGroup(50, entity.rotation);
      break;
    }

    case 'leader': {
      s += '0\nLEADER\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(73, entity.vertices.length);
      s += writeGroup(71, 0);
      for (const v of entity.vertices) {
        s += writeGroup(10, v.x);
        s += writeGroup(20, v.y);
        s += writeGroup(30, 0);
      }
      break;
    }

    case 'hatch': {
      s += '0\nHATCH\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(2, entity.patternName || 'SOLID');
      s += writeGroup(41, entity.patternScale);
      s += writeGroup(52, entity.patternAngle);
      s += writeGroup(71, 1);
      s += writeGroup(91, entity.boundary.length);
      for (const boundary of entity.boundary) {
        s += writeGroup(92, 1);
        s += writeGroup(72, 1);
        s += writeGroup(93, boundary.length);
        for (const pt of boundary) {
          s += writeGroup(10, pt.x);
          s += writeGroup(20, pt.y);
          s += writeGroup(30, 0);
        }
        s += writeGroup(97, 0);
      }
      break;
    }

    case 'image':
      s += '0\nIMAGE\n';
      s += writeGroup(8, layer);
      s += writeGroup(10, entity.position.x);
      s += writeGroup(20, entity.position.y);
      s += writeGroup(30, 0);
      s += writeGroup(11, entity.width);
      s += writeGroup(21, 0);
      s += writeGroup(31, 0);
      s += writeGroup(12, 0);
      s += writeGroup(22, entity.height);
      s += writeGroup(32, 0);
      break;

    case 'insert':
      s += '0\nINSERT\n';
      s += writeGroup(8, layer);
      s += writeGroup(62, color);
      s += writeGroup(2, entity.blockName);
      s += writeGroup(10, entity.position.x);
      s += writeGroup(20, entity.position.y);
      s += writeGroup(30, 0);
      s += writeGroup(41, entity.scaleX);
      s += writeGroup(42, entity.scaleY);
      if (entity.rotation) s += writeGroup(50, entity.rotation);
      break;
  }

  return s;
}

function writeBlocks(blocks: CadBlock[]): string {
  let s = '0\nSECTION\n2\nBLOCKS\n';
  for (const block of blocks) {
    s += '0\nBLOCK\n';
    s += writeGroup(2, block.name);
    s += writeGroup(70, 0);
    s += writeGroup(10, 0);
    s += writeGroup(20, 0);
    s += writeGroup(30, 0);
    s += writeEntities(block.entities);
    s += '0\nENDBLK\n';
  }
  s += '0\nENDSEC\n';
  return s;
}

export interface DxfExportOptions {
  unit?: CadUnit;
  minLayerExport?: boolean;
}

export function exportToDxf(model: UniversalCadModel, options: DxfExportOptions = {}): string {
  let dxf = '';

  dxf += writeHeadersection(options.unit);

  const allLayers: CadLayer[] = [];
  const seenLayers = new Set<string>();
  for (const page of model.pages) {
    for (const layer of page.layers) {
      if (!seenLayers.has(layer.name)) {
        seenLayers.add(layer.name);
        allLayers.push(layer);
      }
    }
  }
  if (allLayers.length === 0) {
    allLayers.push({ name: '0', color: 7, lineWeight: 18, lineType: 'continuous', visible: true, locked: false, entityCount: 0 });
  }

  dxf += writeTablesSection(allLayers);
  dxf += writeBlocks(model.blocks);

  dxf += '0\nSECTION\n2\nENTITIES\n';
  for (const page of model.pages) {
    dxf += writeEntities(page.entities);
  }
  dxf += '0\nENDSEC\n';

  dxf += '0\nEOF\n';

  return dxf;
}

export function dxfToBlob(model: UniversalCadModel, options: DxfExportOptions = {}): Blob {
  const content = exportToDxf(model, options);
  return new Blob([content], { type: 'application/dxf' });
}
