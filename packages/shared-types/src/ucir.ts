import { Vec2, BBox, Transform } from './geometry';

export type CadEntityType =
  | 'point'
  | 'line'
  | 'polyline'
  | 'lwpolyline'
  | 'arc'
  | 'circle'
  | 'ellipse'
  | 'bezier'
  | 'spline'
  | 'text'
  | 'mtext'
  | 'dimension'
  | 'leader'
  | 'hatch'
  | 'block'
  | 'insert'
  | 'image';

export type CadColor = number | string;

export type LineWeight = number;

export type LineType = 'continuous' | 'dashed' | 'dotted' | 'dashdot' | 'center' | 'phantom' | 'hidden' | 'custom';

export interface CadEntityBase {
  id: string;
  type: CadEntityType;
  layer: string;
  color?: CadColor;
  lineWeight?: LineWeight;
  lineType?: LineType;
  transform?: Transform;
  bbox?: BBox;
  confidence: number;
  source: 'vector' | 'ocr' | 'reconstructed' | 'manual';
}

export interface CadPoint extends CadEntityBase {
  type: 'point';
  position: Vec2;
}

export interface CadLine extends CadEntityBase {
  type: 'line';
  start: Vec2;
  end: Vec2;
}

export interface CadPolyline extends CadEntityBase {
  type: 'polyline';
  vertices: Vec2[];
  closed: boolean;
}

export interface CadLWPolyline extends CadEntityBase {
  type: 'lwpolyline';
  vertices: Vec2[];
  closed: boolean;
  bulges?: number[];
  width?: number;
}

export type CurveControlPoint = Vec2 & { weight?: number };

export interface CadArc extends CadEntityBase {
  type: 'arc';
  center: Vec2;
  radius: number;
  startAngle: number;
  endAngle: number;
}

export interface CadCircle extends CadEntityBase {
  type: 'circle';
  center: Vec2;
  radius: number;
}

export interface CadEllipse extends CadEntityBase {
  type: 'ellipse';
  center: Vec2;
  majorAxis: Vec2;
  majorRadius: number;
  minorRadius: number;
  startAngle?: number;
  endAngle?: number;
  rotation: number;
}

export interface CadBezier extends CadEntityBase {
  type: 'bezier';
  controlPoints: [Vec2, Vec2, Vec2, Vec2];
  degree: number;
}

export interface CadSpline extends CadEntityBase {
  type: 'spline';
  controlPoints: Vec2[];
  knots: number[];
  weights?: number[];
  degree: number;
  fitPoints?: Vec2[];
}

export type TextHAlign = 'left' | 'center' | 'right';
export type TextVAlign = 'top' | 'middle' | 'bottom';

export interface CadText extends CadEntityBase {
  type: 'text';
  content: string;
  position: Vec2;
  height: number;
  rotation: number;
  hAlign: TextHAlign;
  vAlign: TextVAlign;
  fontFamily?: string;
  fontStyle?: string;
  charSpacing?: number;
  widthFactor?: number;
}

export interface CadMText extends CadEntityBase {
  type: 'mtext';
  content: string;
  position: Vec2;
  height: number;
  rotation: number;
  hAlign: TextHAlign;
  vAlign: TextVAlign;
  width?: number;
  fontFamily?: string;
  fontStyle?: string;
  charSpacing?: number;
}

export type DimensionType = 'horizontal' | 'vertical' | 'aligned' | 'radial' | 'diameter' | 'angular' | 'ordinate';

export interface CadDimension extends CadEntityBase {
  type: 'dimension';
  dimensionType: DimensionType;
  definitionPoint: Vec2;
  extensionLine1Start: Vec2;
  extensionLine2Start: Vec2;
  dimensionLinePoint: Vec2;
  text: string;
  textHeight: number;
  measurement?: number;
  rotation?: number;
  leader?: boolean;
}

export interface CadLeader extends CadEntityBase {
  type: 'leader';
  vertices: Vec2[];
  annotation?: string;
  hasArrowhead: boolean;
}

export interface CadHatch extends CadEntityBase {
  type: 'hatch';
  patternName: string;
  boundary: Vec2[][];
  patternScale: number;
  patternAngle: number;
  solid: boolean;
}

export interface CadBlock extends CadEntityBase {
  type: 'block';
  name: string;
  basePoint: Vec2;
  entities: CadEntity[];
}

export interface CadInsert extends CadEntityBase {
  type: 'insert';
  blockName: string;
  position: Vec2;
  scaleX: number;
  scaleY: number;
  rotation: number;
}

export interface CadImage extends CadEntityBase {
  type: 'image';
  position: Vec2;
  width: number;
  height: number;
  rotation: number;
  imageData: string;
  opacity: number;
}

export type CadEntity =
  | CadPoint
  | CadLine
  | CadPolyline
  | CadLWPolyline
  | CadArc
  | CadCircle
  | CadEllipse
  | CadBezier
  | CadSpline
  | CadText
  | CadMText
  | CadDimension
  | CadLeader
  | CadHatch
  | CadBlock
  | CadInsert
  | CadImage;

export interface CadLayer {
  name: string;
  color: CadColor;
  lineWeight: LineWeight;
  lineType: LineType;
  visible: boolean;
  locked: boolean;
  entityCount: number;
}

export interface CadPage {
  id: string;
  pageNumber: number;
  width: number;
  height: number;
  entities: CadEntity[];
  layers: CadLayer[];
  boundingBox: BBox;
}

export interface UniversalCadModel {
  version: string;
  pages: CadPage[];
  blocks: CadBlock[];
  globalLayers: CadLayer[];
  metadata: CadMetadata;
  boundingBox: BBox;
}

export interface CadMetadata {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  creationDate?: string;
  modDate?: string;
  keywords?: string;
  detectedScale?: DetectedScale;
  unit?: CadUnit;
  pageCount: number;
}

export type CadUnit = 'millimeters' | 'centimeters' | 'meters' | 'inches' | 'feet' | 'unknown';

export interface DetectedScale {
  value: number;
  label: string;
  confidence: number;
  source: 'metadata' | 'text' | 'dimensions' | 'titleblock' | 'manual';
}

export interface ConversionQualityReport {
  overall: number;
  geometry: number;
  text: number;
  dimensions: number;
  layers: number;
  scale: number;
  issues: QualityIssue[];
  statistics: ConversionStatistics;
}

export interface QualityIssue {
  type: 'unsupported_entity' | 'low_confidence_ocr' | 'ambiguous_geometry' | 'raster_region' | 'scale_problem' | 'geometry_cleanup' | 'lost_precision';
  severity: 'warning' | 'error' | 'info';
  message: string;
  entityId?: string;
  pageNumber?: number;
}

export interface ConversionStatistics {
  totalEntities: number;
  totalLayers: number;
  vectorEntities: number;
  rasterEntities: number;
  ocrEntities: number;
  reconstructedEntities: number;
  duplicatesRemoved: number;
  segmentsJoined: number;
  circlesDetected: number;
  arcsDetected: number;
  dimensionsDetected: number;
  textObjectsExtracted: number;
  processingTimeMs: number;
}
