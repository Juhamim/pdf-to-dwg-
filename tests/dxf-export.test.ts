import { describe, it, expect } from 'vitest';
import { createEmptyModel, createEmptyPage, addEntityToPage, ensureLayer } from '@vectorcad/cad-core';
import { exportToDxf } from '@vectorcad/cad-dxf';
import type { CadLine, CadCircle, CadText, CadLWPolyline } from '@vectorcad/shared-types';

describe('DXF Export', () => {
  function buildTestModel() {
    const model = createEmptyModel();
    const page = createEmptyPage(1, 1000, 800);
    ensureLayer(page, 'A-WALL', 7);
    ensureLayer(page, 'A-TEXT', 3);

    addEntityToPage(page, {
      id: 'line-1', type: 'line', layer: 'A-WALL', confidence: 1, source: 'vector',
      start: { x: 0, y: 0 }, end: { x: 100, y: 0 },
    });
    addEntityToPage(page, {
      id: 'circle-1', type: 'circle', layer: 'A-WALL', confidence: 1, source: 'vector',
      center: { x: 50, y: 50 }, radius: 25,
    });
    addEntityToPage(page, {
      id: 'text-1', type: 'text', layer: 'A-TEXT', confidence: 1, source: 'vector',
      content: 'Hello CAD', position: { x: 10, y: 20 }, height: 12, rotation: 0, hAlign: 'left', vAlign: 'top',
    });
    addEntityToPage(page, {
      id: 'pline-1', type: 'lwpolyline', layer: 'A-WALL', confidence: 1, source: 'vector',
      vertices: [{ x: 0, y: 0 }, { x: 50, y: 0 }, { x: 50, y: 50 }, { x: 0, y: 50 }],
      closed: true,
    });

    model.pages.push(page);
    return model;
  }

  it('generates valid DXF string', () => {
    const model = buildTestModel();
    const dxf = exportToDxf(model);
    expect(dxf).toContain('HEADER');
    expect(dxf).toContain('TABLES');
    expect(dxf).toContain('BLOCKS');
    expect(dxf).toContain('ENTITIES');
    expect(dxf).toContain('EOF');
  });

  it('contains LINE entity', () => {
    const model = buildTestModel();
    const dxf = exportToDxf(model);
    expect(dxf).toContain('LINE');
    expect(dxf).toContain('A-WALL');
  });

  it('contains CIRCLE entity', () => {
    const model = buildTestModel();
    const dxf = exportToDxf(model);
    expect(dxf).toContain('CIRCLE');
  });

  it('contains TEXT entity', () => {
    const model = buildTestModel();
    const dxf = exportToDxf(model);
    expect(dxf).toContain('TEXT');
    expect(dxf).toContain('Hello CAD');
  });

  it('contains LWPOLYLINE entity', () => {
    const model = buildTestModel();
    const dxf = exportToDxf(model);
    expect(dxf).toContain('LWPOLYLINE');
  });

  it('DXF has correct layer definitions', () => {
    const model = buildTestModel();
    const dxf = exportToDxf(model);
    expect(dxf).toContain('LAYER');
    expect(dxf).toContain('A-WALL');
    expect(dxf).toContain('A-TEXT');
  });

  it('DXF format structure is complete', () => {
    const model = buildTestModel();
    const dxf = exportToDxf(model);
    const lines = dxf.split('\n');
    expect(lines[0]).toBe('0');
    expect(lines[1]).toBe('SECTION');
    expect(lines[lines.length - 3]).toBe('0');
    expect(lines[lines.length - 2]).toBe('EOF');
  });
});
