import React from 'react';
import type { ConversionOptions } from '@vectorcad/shared-types';
import { Button, Card, Toggle, Input } from '@vectorcad/ui';

interface SettingsScreenProps {
  settings: ConversionOptions;
  onUpdate: (updates: Partial<ConversionOptions>) => void;
  onBack: () => void;
}

export default function SettingsScreen({ settings, onUpdate, onBack }: SettingsScreenProps) {
  return (
    <div className="max-w-2xl mx-auto p-8">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" onClick={onBack}>
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back
        </Button>
        <h1 className="text-xl font-bold text-white">Settings</h1>
      </div>

      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Conversion</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">Default Output Format</label>
              <div className="flex gap-2">
                {(['dxf', 'dwg'] as const).map(fmt => (
                  <button
                    key={fmt}
                    onClick={() => onUpdate({ outputFormats: [fmt] })}
                    className={`px-4 py-2 rounded text-sm font-medium ${
                      settings.outputFormats.includes(fmt)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Default Unit</label>
              <select
                value={settings.unit}
                onChange={(e) => onUpdate({ unit: e.target.value })}
                className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 text-sm text-gray-200"
              >
                <option value="millimeters">Millimeters</option>
                <option value="centimeters">Centimeters</option>
                <option value="meters">Meters</option>
                <option value="inches">Inches</option>
                <option value="feet">Feet</option>
              </select>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Geometry</h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-300 mb-1">
                Geometry Tolerance: {settings.geometryTolerance}
              </label>
              <input
                type="range"
                min="0.01"
                max="5"
                step="0.01"
                value={settings.geometryTolerance}
                onChange={(e) => onUpdate({ geometryTolerance: parseFloat(e.target.value) })}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>Precise (0.01)</span>
                <span>Loose (5.0)</span>
              </div>
            </div>

            <div>
              <label className="block text-sm text-gray-300 mb-1">Cleanup Strength</label>
              <div className="flex gap-2">
                {(['none', 'light', 'moderate', 'aggressive'] as const).map(strength => (
                  <button
                    key={strength}
                    onClick={() => onUpdate({ cleanupStrength: strength })}
                    className={`px-3 py-1.5 rounded text-xs font-medium capitalize ${
                      settings.cleanupStrength === strength
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {strength}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Detection</h2>
          <div className="space-y-3">
            <Toggle
              checked={settings.enableOcr}
              onChange={(v) => onUpdate({ enableOcr: v })}
              label="Enable OCR for scanned text"
            />
            <Toggle
              checked={settings.enableDimensionDetection}
              onChange={(v) => onUpdate({ enableDimensionDetection: v })}
              label="Enable dimension detection"
            />
            <Toggle
              checked={settings.enableScaleDetection}
              onChange={(v) => onUpdate({ enableScaleDetection: v })}
              label="Enable scale detection"
            />
            <Toggle
              checked={settings.enableLayerDetection}
              onChange={(v) => onUpdate({ enableLayerDetection: v })}
              label="Enable automatic layer detection"
            />
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Privacy</h2>
          <div className="space-y-3">
            <Toggle
              checked={!settings.cloudDwgConversion}
              onChange={(v) => onUpdate({ cloudDwgConversion: !v })}
              label="Local processing (recommended)"
            />
            <p className="text-xs text-gray-500 ml-11">
              All PDF processing happens in your browser. No data is uploaded unless cloud DWG conversion is enabled.
            </p>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">OCR</h2>
          <div>
            <label className="block text-sm text-gray-300 mb-1">OCR Language</label>
            <select
              value={settings.ocrLanguage}
              onChange={(e) => onUpdate({ ocrLanguage: e.target.value })}
              className="w-full bg-gray-800 border border-gray-600 rounded px-3 py-2 text-sm text-gray-200"
            >
              <option value="eng">English</option>
              <option value="fra">French</option>
              <option value="deu">German</option>
              <option value="spa">Spanish</option>
              <option value="ita">Italian</option>
              <option value="por">Portuguese</option>
              <option value="nld">Dutch</option>
              <option value="rus">Russian</option>
              <option value="jpn">Japanese</option>
              <option value="kor">Korean</option>
              <option value="zho">Chinese</option>
              <option value="ara">Arabic</option>
            </select>
          </div>
        </Card>
      </div>
    </div>
  );
}
