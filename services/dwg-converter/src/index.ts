import type { UniversalCadModel } from '@vectorcad/shared-types';

export interface DwgConvertOptions {
  quality: 'draft' | 'standard' | 'high';
  preserveBlocks: boolean;
  preserveHatches: boolean;
}

export interface DwgConvertResult {
  success: boolean;
  dwgData?: Uint8Array;
  error?: string;
  warnings: string[];
}

export interface DwgConverterService {
  convertToDwg(dxfContent: string, options: DwgConvertOptions): Promise<DwgConvertResult>;
  isAvailable(): boolean;
}

export class LocalDwgConverter implements DwgConverterService {
  async convertToDwg(_dxfContent: string, _options: DwgConvertOptions): Promise<DwgConvertResult> {
    return {
      success: false,
      error: 'Local DWG conversion not available. Use cloud conversion or export DXF.',
      warnings: ['DWG format is proprietary. A licensed converter service is required.'],
    };
  }

  isAvailable(): boolean {
    return false;
  }
}

export class CloudDwgConverter implements DwgConverterService {
  private apiUrl: string;

  constructor(apiUrl: string) {
    this.apiUrl = apiUrl;
  }

  async convertToDwg(dxfContent: string, options: DwgConvertOptions): Promise<DwgConvertResult> {
    try {
      const response = await fetch(`${this.apiUrl}/api/dwg/convert`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dxf: dxfContent, options }),
      });

      if (!response.ok) {
        return {
          success: false,
          error: `DWG conversion failed: ${response.statusText}`,
          warnings: [],
        };
      }

      const result = await response.json();
      return {
        success: true,
        dwgData: new Uint8Array(result.dwgData),
        warnings: result.warnings || [],
      };
    } catch (err) {
      return {
        success: false,
        error: `DWG conversion error: ${err instanceof Error ? err.message : 'Unknown error'}`,
        warnings: [],
      };
    }
  }

  isAvailable(): boolean {
    return this.apiUrl.length > 0;
  }
}

export function getDwgConverter(useCloud: boolean, apiUrl: string = ''): DwgConverterService {
  if (useCloud && apiUrl) {
    return new CloudDwgConverter(apiUrl);
  }
  return new LocalDwgConverter();
}
