import { CadColor, LineWeight, LineType, CadLayer } from './ucir';

export type LayerCategory =
  | 'architectural'
  | 'structural'
  | 'mechanical'
  | 'electrical'
  | 'plumbing'
  | 'annotation'
  | 'dimension'
  | 'grid'
  | 'hatch'
  | 'text'
  | 'unknown';

export const STANDARD_ARCHITECTURAL_LAYERS: Record<string, { color: number; lineWeight: LineWeight; lineType: LineType }> = {
  'A-WALL': { color: 7, lineWeight: 50, lineType: 'continuous' },
  'A-WALL-FULL': { color: 7, lineWeight: 50, lineType: 'continuous' },
  'A-DOOR': { color: 3, lineWeight: 25, lineType: 'continuous' },
  'A-WINDOW': { color: 4, lineWeight: 25, lineType: 'continuous' },
  'A-FURN': { color: 6, lineWeight: 13, lineType: 'continuous' },
  'A-DIMS': { color: 1, lineWeight: 13, lineType: 'continuous' },
  'A-TEXT': { color: 7, lineWeight: 13, lineType: 'continuous' },
  'A-ANNO': { color: 2, lineWeight: 13, lineType: 'continuous' },
  'A-HATCH': { color: 8, lineWeight: 9, lineType: 'continuous' },
  'A-GRID': { color: 1, lineWeight: 9, lineType: 'center' },
  'A-CENTER': { color: 1, lineWeight: 9, lineType: 'center' },
  'A-STRUC': { color: 5, lineWeight: 35, lineType: 'continuous' },
  'A-ELEV': { color: 7, lineWeight: 18, lineType: 'continuous' },
  'A-FLOR': { color: 2, lineWeight: 13, lineType: 'continuous' },
  'A-ROOF': { color: 6, lineWeight: 25, lineType: 'continuous' },
};

export const STANDARD_MECHANICAL_LAYERS: Record<string, { color: number; lineWeight: LineWeight; lineType: LineType }> = {
  'M-OUTLINE': { color: 7, lineWeight: 50, lineType: 'continuous' },
  'M-HIDDEN': { color: 8, lineWeight: 13, lineType: 'hidden' },
  'M-CENTER': { color: 1, lineWeight: 9, lineType: 'center' },
  'M-DIMS': { color: 3, lineWeight: 13, lineType: 'continuous' },
  'M-TEXT': { color: 7, lineWeight: 13, lineType: 'continuous' },
  'M-HATCH': { color: 8, lineWeight: 9, lineType: 'continuous' },
};

export interface LayerClassificationSignal {
  color?: CadColor;
  lineWeight?: LineWeight;
  lineType?: LineType;
  geometryType: string;
  nearbyText?: string;
  bboxArea?: number;
  isClosed?: boolean;
  hasPattern?: boolean;
}

export function createDefaultLayer(name: string, color: CadColor = 7): CadLayer {
  return {
    name,
    color,
    lineWeight: 18,
    lineType: 'continuous',
    visible: true,
    locked: false,
    entityCount: 0,
  };
}
