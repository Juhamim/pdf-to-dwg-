export interface PdfAnalysisResult {
  fileName: string;
  fileSize: number;
  pageCount: number;
  metadata: PdfMetadata;
  pages: PdfPageAnalysis[];
  overallVectorPercentage: number;
  overallRasterPercentage: number;
}

export interface PdfMetadata {
  title?: string;
  author?: string;
  subject?: string;
  creator?: string;
  producer?: string;
  creationDate?: string;
  modDate?: string;
  keywords?: string;
}

export interface PdfPageAnalysis {
  pageNumber: number;
  width: number;
  height: number;
  vectorPercentage: number;
  rasterPercentage: number;
  textObjectCount: number;
  potentialDimensionCount: number;
  drawingRegions: DrawingRegion[];
  hasVectorContent: boolean;
  hasRasterContent: boolean;
  hasTextContent: boolean;
}

export interface DrawingRegion {
  bounds: { x: number; y: number; width: number; height: number };
  type: 'text' | 'dimension' | 'geometry' | 'annotation' | 'titleblock' | 'border';
  confidence: number;
}

export type PdfContentType = 'vector' | 'raster' | 'hybrid' | 'text-only' | 'empty';

export interface PdfVectorCommand {
  operation: 'moveTo' | 'lineTo' | 'curveTo' | 'quadraticCurveTo' | 'arc' | 'closePath' | 'rectangle';
  points: number[];
  transformedPoints?: { x: number; y: number }[];
}

export interface PdfPathData {
  commands: PdfVectorCommand[];
  strokeColor?: string;
  fillColor?: string;
  lineWidth?: number;
  lineCap?: number;
  lineJoin?: number;
  dashPattern?: number[];
  opacity?: number;
  transform?: number[];
  clipPath?: PdfPathData;
}

export interface PdfTextData {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: string;
  fontWeight?: string;
  fontStyle?: string;
  rotation: number;
  color?: string;
  transform?: number[];
}

export interface PdfImageData {
  data: Uint8Array;
  width: number;
  height: number;
  x: number;
  y: number;
  transform?: number[];
  colorSpace?: string;
  bitsPerComponent?: number;
}
