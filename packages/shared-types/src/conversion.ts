export type ConversionStatus = 'pending' | 'analyzing' | 'extracting' | 'reconstructing' | 'generating' | 'complete' | 'error' | 'cancelled';

export interface ConversionJob {
  id: string;
  status: ConversionStatus;
  fileName: string;
  fileSize: number;
  pageCount: number;
  selectedPages: number[];
  options: ConversionOptions;
  progress: ConversionProgress;
  result?: ConversionResult;
  error?: ConversionError;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
}

export interface ConversionOptions {
  outputFormats: ('dxf' | 'dwg')[];
  unit: string;
  geometryTolerance: number;
  enableOcr: boolean;
  enableDimensionDetection: boolean;
  enableScaleDetection: boolean;
  enableLayerDetection: boolean;
  cleanupStrength: 'none' | 'light' | 'moderate' | 'aggressive';
  ocrLanguage: string;
  cloudDwgConversion: boolean;
}

export interface ConversionProgress {
  currentStep: ConversionStep;
  stepProgress: number;
  overallProgress: number;
  message: string;
  completedSteps: ConversionStep[];
}

export type ConversionStep =
  | 'reading-pdf'
  | 'analyzing-pages'
  | 'extracting-vectors'
  | 'extracting-text'
  | 'running-ocr'
  | 'detecting-dimensions'
  | 'detecting-scale'
  | 'reconstructing-geometry'
  | 'building-layers'
  | 'generating-dxf'
  | 'converting-dwg'
  | 'preparing-export';

export const CONVERSION_STEPS: ConversionStep[] = [
  'reading-pdf',
  'analyzing-pages',
  'extracting-vectors',
  'extracting-text',
  'running-ocr',
  'detecting-dimensions',
  'detecting-scale',
  'reconstructing-geometry',
  'building-layers',
  'generating-dxf',
  'converting-dwg',
  'preparing-export',
];

export const STEP_LABELS: Record<ConversionStep, string> = {
  'reading-pdf': 'Reading PDF',
  'analyzing-pages': 'Analyzing pages',
  'extracting-vectors': 'Extracting vector geometry',
  'extracting-text': 'Extracting text',
  'running-ocr': 'Running OCR',
  'detecting-dimensions': 'Detecting dimensions',
  'detecting-scale': 'Detecting scale',
  'reconstructing-geometry': 'Reconstructing CAD',
  'building-layers': 'Building layers',
  'generating-dxf': 'Generating DXF',
  'converting-dwg': 'Converting DWG',
  'preparing-export': 'Preparing export',
};

export interface ConversionResult {
  dxfBlob?: Blob;
  dwgBlob?: Blob;
  qualityReport: import('./ucir').ConversionQualityReport;
  cadModel: import('./ucir').UniversalCadModel;
  outputSize: number;
}

export interface ConversionError {
  code: string;
  message: string;
  details?: string;
  step?: ConversionStep;
  pageNumber?: number;
}

export interface ConversionHistoryEntry {
  id: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  qualityScore: number;
  outputFormats: string[];
  processingTimeMs: number;
  createdAt: number;
}
