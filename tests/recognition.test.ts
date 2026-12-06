import { describe, it, expect } from 'vitest';
import { detectDimensions, detectTextBlocks } from '@vectorcad/recognition-engine';
import type { CadLine, CadText } from '@vectorcad/shared-types';

describe('Recognition Engine', () => {
  it('detects parallel lines as dimension candidates', () => {
    const entities = [
      {
        id: 'dl1', type: 'line' as const, layer: '0', confidence: 1, source: 'vector' as const,
        start: { x: 10, y: 0 }, end: { x: 10, y: 100 },
      },
      {
        id: 'dl2', type: 'line' as const, layer: '0', confidence: 1, source: 'vector' as const,
        start: { x: 50, y: 0 }, end: { x: 50, y: 100 },
      },
    ];
    const patterns = detectDimensions(entities);
    expect(patterns.length).toBeGreaterThan(0);
    expect(patterns[0].type).toBe('vertical');
  });

  it('detects horizontal dimension candidates', () => {
    const entities = [
      {
        id: 'dl1', type: 'line' as const, layer: '0', confidence: 1, source: 'vector' as const,
        start: { x: 0, y: 10 }, end: { x: 100, y: 10 },
      },
      {
        id: 'dl2', type: 'line' as const, layer: '0', confidence: 1, source: 'vector' as const,
        start: { x: 0, y: 50 }, end: { x: 100, y: 50 },
      },
    ];
    const patterns = detectDimensions(entities);
    expect(patterns.length).toBeGreaterThan(0);
    expect(patterns[0].type).toBe('horizontal');
  });

  it('detects text blocks', () => {
    const entities = [
      {
        id: 't1', type: 'text' as const, layer: 'A-TEXT', confidence: 0.9, source: 'vector' as const,
        content: 'First', position: { x: 10, y: 10 }, height: 12, rotation: 0, hAlign: 'left' as const, vAlign: 'top' as const,
      },
      {
        id: 't2', type: 'text' as const, layer: 'A-TEXT', confidence: 0.9, source: 'vector' as const,
        content: 'Floor', position: { x: 50, y: 10 }, height: 12, rotation: 0, hAlign: 'left' as const, vAlign: 'top' as const,
      },
    ];
    const results = detectTextBlocks(entities);
    expect(results.length).toBe(1);
    expect(results[0].type).toBe('text-block');
  });
});
