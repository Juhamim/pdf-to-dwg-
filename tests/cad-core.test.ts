import { describe, it, expect } from 'vitest';
import { createEmptyModel, createEmptyPage, addEntityToPage, ensureLayer, computeEntityBBox, countEntities, computeQualityReport } from '@vectorcad/cad-core';
import type { CadLine, CadCircle, CadText, UniversalCadModel } from '@vectorcad/shared-types';

describe('CAD Core model operations', () => {
  it('createEmptyModel', () => {
    const model = createEmptyModel();
    expect(model.version).toBe('1.0.0');
    expect(model.pages).toHaveLength(0);
    expect(model.blocks).toHaveLength(0);
  });

  it('createEmptyPage', () => {
    const page = createEmptyPage(1, 800, 600);
    expect(page.pageNumber).toBe(1);
    expect(page.width).toBe(800);
    expect(page.height).toBe(600);
    expect(page.entities).toHaveLength(0);
  });

  it('addEntityToPage', () => {
    const page = createEmptyPage(1, 800, 600);
    ensureLayer(page, 'A-WALL', 7);
    const line: CadLine = {
      id: 'test-line',
      type: 'line',
      layer: 'A-WALL',
      confidence: 1,
      source: 'vector',
      start: { x: 0, y: 0 },
      end: { x: 100, y: 100 },
    };
    addEntityToPage(page, line);
    expect(page.entities).toHaveLength(1);
    expect(page.layers.find(l => l.name === 'A-WALL')?.entityCount).toBe(1);
  });

  it('ensureLayer creates layer if not exists', () => {
    const page = createEmptyPage(1, 800, 600);
    const layer = ensureLayer(page, 'A-DOOR', 3);
    expect(layer.name).toBe('A-DOOR');
    expect(layer.color).toBe(3);
    expect(page.layers).toHaveLength(1);
  });

  it('ensureLayer returns existing layer', () => {
    const page = createEmptyPage(1, 800, 600);
    ensureLayer(page, 'A-DOOR', 3);
    ensureLayer(page, 'A-DOOR', 5);
    expect(page.layers).toHaveLength(1);
    expect(page.layers[0].color).toBe(3);
  });

  it('computeEntityBBox for line', () => {
    const line: CadLine = {
      id: 'test',
      type: 'line',
      layer: '0',
      confidence: 1,
      source: 'vector',
      start: { x: 10, y: 20 },
      end: { x: 50, y: 80 },
    };
    const bbox = computeEntityBBox(line);
    expect(bbox).toEqual({ minX: 10, minY: 20, maxX: 50, maxY: 80 });
  });

  it('computeEntityBBox for circle', () => {
    const circle: CadCircle = {
      id: 'test',
      type: 'circle',
      layer: '0',
      confidence: 1,
      source: 'vector',
      center: { x: 50, y: 50 },
      radius: 25,
    };
    const bbox = computeEntityBBox(circle);
    expect(bbox).toEqual({ minX: 25, minY: 25, maxX: 75, maxY: 75 });
  });

  it('countEntities', () => {
    const model = createEmptyModel();
    const page = createEmptyPage(1, 800, 600);
    addEntityToPage(page, {
      id: 'l1', type: 'line', layer: '0', confidence: 1, source: 'vector',
      start: { x: 0, y: 0 }, end: { x: 10, y: 10 },
    });
    addEntityToPage(page, {
      id: 'l2', type: 'line', layer: '0', confidence: 1, source: 'vector',
      start: { x: 0, y: 0 }, end: { x: 10, y: 10 },
    });
    addEntityToPage(page, {
      id: 'c1', type: 'circle', layer: '0', confidence: 1, source: 'vector',
      center: { x: 5, y: 5 }, radius: 3,
    });
    model.pages.push(page);

    const stats = countEntities(model);
    expect(stats.total).toBe(3);
    expect(stats.byType['line']).toBe(2);
    expect(stats.byType['circle']).toBe(1);
  });

  it('computeQualityReport', () => {
    const model = createEmptyModel();
    const page = createEmptyPage(1, 800, 600);
    addEntityToPage(page, {
      id: 't1', type: 'text', layer: 'A-TEXT', confidence: 0.9, source: 'vector',
      content: 'hello', position: { x: 10, y: 10 }, height: 12, rotation: 0, hAlign: 'left', vAlign: 'top',
    });
    model.pages.push(page);

    const report = computeQualityReport(model, { textObjectsExtracted: 1 });
    expect(report.overall).toBeGreaterThan(0);
    expect(report.overall).toBeLessThanOrEqual(100);
  });
});
