import React, { useState, useCallback, useRef } from 'react';
import type { ConversionJob, ConversionOptions, PdfAnalysisResult } from '@vectorcad/shared-types';
import { Button, Card } from '@vectorcad/ui';
import { analyzePdfFile } from '@vectorcad/pdf-engine';

interface UploadScreenProps {
  settings: ConversionOptions;
  onBack: () => void;
  onComplete: (job: ConversionJob, file: File) => void;
}

export default function UploadScreen({ settings, onBack, onComplete }: UploadScreenProps) {
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<PdfAnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedPages, setSelectedPages] = useState<Set<number>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (f: File) => {
    if (!f.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a PDF file');
      return;
    }
    setFile(f);
    setError(null);
    setAnalyzing(true);

    try {
      const result = await analyzePdfFile(f);
      result.analysis.fileName = f.name;
      result.analysis.fileSize = f.size;
      setAnalysis(result.analysis);
      setSelectedPages(new Set(Array.from({ length: result.analysis.pageCount }, (_, i) => i + 1)));
    } catch (err) {
      setError(`Failed to analyze PDF: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setAnalyzing(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const togglePage = useCallback((page: number) => {
    setSelectedPages(prev => {
      const next = new Set(prev);
      if (next.has(page)) next.delete(page);
      else next.add(page);
      return next;
    });
  }, []);

  const startConversion = useCallback(() => {
    if (!file || !analysis) return;
    const job: ConversionJob = {
      id: `job-${Date.now()}`,
      status: 'pending',
      fileName: file.name,
      fileSize: file.size,
      pageCount: analysis.pageCount,
      selectedPages: Array.from(selectedPages),
      options: settings,
      progress: {
        currentStep: 'reading-pdf',
        stepProgress: 0,
        overallProgress: 0,
        message: 'Starting conversion...',
        completedSteps: [],
      },
      createdAt: Date.now(),
    };
    onComplete(job, file);
  }, [file, analysis, selectedPages, settings, onComplete]);

  const formatSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="max-w-4xl mx-auto p-8">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" onClick={onBack}>
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
          Back
        </Button>
        <h1 className="text-xl font-bold text-white">Upload PDF</h1>
      </div>

      {!file && (
        <div
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onClick={() => fileInputRef.current?.click()}
          className="border-2 border-dashed border-gray-600 rounded-xl p-16 text-center cursor-pointer hover:border-blue-500 hover:bg-blue-500/5 transition-colors"
        >
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17,8 12,3 7,8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <p className="text-lg text-gray-300 mb-1">Drop a PDF file here</p>
          <p className="text-sm text-gray-500">or click to browse</p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          />
        </div>
      )}

      {analyzing && (
        <Card className="p-8 text-center">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-300">Analyzing PDF...</p>
        </Card>
      )}

      {error && (
        <Card className="p-5 border-red-500/50">
          <p className="text-red-400 text-sm">{error}</p>
        </Card>
      )}

      {file && analysis && !analyzing && (
        <>
          <Card className="p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-900/50 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14,2 14,8 20,8" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-white font-medium">{file.name}</h3>
                  <p className="text-sm text-gray-400">{formatSize(file.size)}</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => { setFile(null); setAnalysis(null); }}>
                Change
              </Button>
            </div>
          </Card>

          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Document Analysis</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
            <Card className="p-4">
              <div className="text-xs text-gray-500 mb-1">Pages</div>
              <div className="text-xl font-bold text-white">{analysis.pageCount}</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-gray-500 mb-1">Vector Content</div>
              <div className="text-xl font-bold text-green-400">{analysis.overallVectorPercentage}%</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-gray-500 mb-1">Raster Content</div>
              <div className="text-xl font-bold text-yellow-400">{analysis.overallRasterPercentage}%</div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-gray-500 mb-1">Text Objects</div>
              <div className="text-xl font-bold text-blue-400">
                {analysis.pages.reduce((sum, p) => sum + p.textObjectCount, 0).toLocaleString()}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-gray-500 mb-1">Type</div>
              <div className="text-xl font-bold text-white">
                {analysis.overallVectorPercentage > 80 ? 'Vector' : analysis.overallRasterPercentage > 80 ? 'Raster' : 'Hybrid'}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-gray-500 mb-1">Dimensions</div>
              <div className="text-xl font-bold text-purple-400">
                {analysis.pages.reduce((sum, p) => sum + p.potentialDimensionCount, 0).toLocaleString()}
              </div>
            </Card>
          </div>

          {analysis.pageCount > 1 && (
            <Card className="p-5 mb-6">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Select Pages</h3>
              <div className="flex flex-wrap gap-2">
                {Array.from({ length: analysis.pageCount }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => togglePage(page)}
                    className={`w-10 h-10 rounded text-sm font-medium transition-colors ${
                      selectedPages.has(page)
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-800 text-gray-400 hover:bg-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">{selectedPages.size} of {analysis.pageCount} pages selected</p>
            </Card>
          )}

          <Button onClick={startConversion} size="lg" className="w-full">
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M12 2v20M2 12h20" />
            </svg>
            Start Conversion ({selectedPages.size} pages)
          </Button>
        </>
      )}
    </div>
  );
}
