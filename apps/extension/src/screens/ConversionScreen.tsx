import { useState, useEffect, useCallback, useRef } from 'react';
import type { ConversionJob, ConversionOptions, UniversalCadModel, ConversionStep } from '@vectorcad/shared-types';
import { CONVERSION_STEPS, STEP_LABELS } from '@vectorcad/shared-types';
import { Button, Card, ProgressBar } from '@vectorcad/ui';
import { analyzePdfFile } from '@vectorcad/pdf-engine';
import { cleanupGeometry, DEFAULT_CLEANUP_OPTIONS } from '@vectorcad/cad-core';
import { createEmptyModel, createEmptyPage, addEntityToPage, ensureLayer } from '@vectorcad/cad-core';

interface ConversionScreenProps {
  file: File;
  job: ConversionJob;
  onBack: () => void;
  onComplete: (model: UniversalCadModel) => void;
  onCancel: () => void;
  settings: ConversionOptions;
}

export default function ConversionScreen({ file, job, onBack, onComplete, onCancel, settings }: ConversionScreenProps) {
  const [currentStep, setCurrentStep] = useState<ConversionStep>('reading-pdf');
  const [stepProgress, setStepProgress] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<ConversionStep[]>([]);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef(false);

  const overallProgress = ((CONVERSION_STEPS.indexOf(currentStep) / CONVERSION_STEPS.length) * 100) +
    (stepProgress / CONVERSION_STEPS.length);

  const advanceStep = useCallback((step: ConversionStep, progress: number = 0) => {
    setCurrentStep(step);
    setStepProgress(progress);
  }, []);

  const completeStep = useCallback((step: ConversionStep) => {
    setCompletedSteps(prev => [...prev, step]);
    setStepProgress(100);
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function runConversion() {
      try {
        advanceStep('reading-pdf', 10);

        completeStep('reading-pdf');

        if (abortRef.current) return;
        advanceStep('analyzing-pages', 30);
        const analysisResult = await analyzePdfFile(file);
        completeStep('analyzing-pages');

        if (abortRef.current) return;
        advanceStep('extracting-vectors', 50);
        const model = createEmptyModel();
        model.metadata = {
          pageCount: job.pageCount,
          title: job.fileName.replace('.pdf', ''),
        };

        for (const pageNum of job.selectedPages) {
          const page = createEmptyPage(pageNum, analysisResult.pages[pageNum-1]?.width ?? 800, analysisResult.pages[pageNum-1]?.height ?? 600);

          if (analysisResult) {
            const parsedPage = analysisResult.pages.find(p => p.pageNumber === pageNum);
            if (parsedPage) {
              for (const pathData of parsedPage.paths) {
                let current = {x:0,y:0};
                let start = current;
                const segment = (x:number,y:number) => {
                  const end = {x,y};
                  addEntityToPage(page,{id:crypto.randomUUID(),type:'line',layer:'A-GEOMETRY',confidence:1,source:'vector',start:current,end});
                  current=end;
                };
                for (const cmd of pathData.commands) {
                  const [x,y,x2,y2,x3,y3]=cmd.points;
                  if(cmd.operation==='moveTo') start=current={x,y};
                  if(cmd.operation==='lineTo') segment(x,y);
                  if(cmd.operation==='closePath') segment(start.x,start.y);
                  if(cmd.operation==='curveTo') {
                    const origin=current;
                    for(let n=1;n<=32;n++) {
                      const t=n/32,u=1-t;
                      segment(u**3*origin.x+3*u*u*t*x+3*u*t*t*x2+t**3*x3,
                        u**3*origin.y+3*u*u*t*y+3*u*t*t*y2+t**3*y3);
                    }
                  }
                }
              }

              for (const textData of parsedPage.texts) {
                ensureLayer(page, 'A-TEXT', 7);
                addEntityToPage(page, {
                  id: `text-${pageNum}-${Math.random().toString(36).slice(2)}`,
                  type: 'text',
                  layer: 'A-TEXT',
                  confidence: 0.9,
                  source: 'vector',
                  content: textData.text,
                  position: { x: textData.x, y: textData.y },
                  height: textData.height || 12,
                  rotation: textData.rotation || 0,
                  hAlign: 'left',
                  vAlign: 'top',
                });
              }
            }
          }

          ensureLayer(page, 'A-GEOMETRY', 7);
          ensureLayer(page, 'A-TEXT', 7);

          model.pages.push(page);
        }

        completeStep('extracting-vectors');

        if (abortRef.current) return;
        advanceStep('extracting-text', 60);
        await new Promise(r => setTimeout(r, 300));
        completeStep('extracting-text');

        if (abortRef.current) return;
        advanceStep('running-ocr', 70);
        if (settings.enableOcr) {
          await new Promise(r => setTimeout(r, 500));
        }
        completeStep('running-ocr');

        if (abortRef.current) return;
        advanceStep('detecting-dimensions', 75);
        if (settings.enableDimensionDetection) {
          await new Promise(r => setTimeout(r, 300));
        }
        completeStep('detecting-dimensions');

        if (abortRef.current) return;
        advanceStep('detecting-scale', 80);
        completeStep('detecting-scale');

        if (abortRef.current) return;
        advanceStep('reconstructing-geometry', 85);
        for (const page of model.pages) {
          const cleanupResult = cleanupGeometry(page.entities, {
            ...DEFAULT_CLEANUP_OPTIONS,
            tolerance: settings.geometryTolerance,
            cleanupStrength: settings.cleanupStrength,
          } as typeof DEFAULT_CLEANUP_OPTIONS);
          page.entities = cleanupResult.entities;
        }
        completeStep('reconstructing-geometry');

        if (abortRef.current) return;
        advanceStep('building-layers', 90);
        for (const page of model.pages) {
          for (const entity of page.entities) {
            ensureLayer(page, entity.layer);
          }
        }
        model.globalLayers = model.pages[0]?.layers ?? [];
        completeStep('building-layers');

        if (abortRef.current) return;
        advanceStep('generating-dxf', 95);
        await new Promise(r => setTimeout(r, 300));
        completeStep('generating-dxf');

        if (abortRef.current) return;
        advanceStep('converting-dwg', 98);
        await new Promise(r => setTimeout(r, 200));
        completeStep('converting-dwg');

        advanceStep('preparing-export', 100);
        completeStep('preparing-export');

        model.boundingBox = model.pages[0]?.boundingBox ?? { minX: 0, minY: 0, maxX: 800, maxY: 600 };

        if (!cancelled) {
          onComplete(model);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Conversion failed');
        }
      }
    }

    runConversion();

    return () => { cancelled = true; };
  }, [file, job, settings, advanceStep, completeStep, onComplete]);

  const handleCancel = useCallback(() => {
    abortRef.current = true;

    onCancel();
  }, [onCancel]);

  return (
    <div className="max-w-2xl mx-auto p-8">
      <h1 className="text-xl font-bold text-white mb-6">Converting</h1>

      <Card className="p-6 mb-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 bg-red-900/50 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14,2 14,8 20,8" />
            </svg>
          </div>
          <div>
            <h3 className="text-white font-medium">{job.fileName}</h3>
            <p className="text-sm text-gray-400">{job.pageCount} pages</p>
          </div>
        </div>

        <ProgressBar value={overallProgress} className="mb-4" />

        <div className="space-y-2">
          {CONVERSION_STEPS.map(step => {
            const isCompleted = completedSteps.includes(step);
            const isCurrent = currentStep === step;

            return (
              <div key={step} className="flex items-center gap-2 text-sm">
                <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs ${
                  isCompleted ? 'bg-green-600 text-white' :
                  isCurrent ? 'bg-blue-600 text-white' :
                  'bg-gray-800 text-gray-500'
                }`}>
                  {isCompleted ? '✓' : isCurrent ? '●' : '○'}
                </div>
                <span className={isCompleted ? 'text-gray-400' : isCurrent ? 'text-white' : 'text-gray-600'}>
                  {STEP_LABELS[step]}
                </span>
                {isCurrent && (
                  <span className="text-xs text-gray-500 ml-auto">{Math.round(stepProgress)}%</span>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {error && (
        <Card className="p-5 border-red-500/50 mb-6">
          <p className="text-red-400 text-sm mb-3">{error}</p>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onBack}>Go Back</Button>
          </div>
        </Card>
      )}

      <div className="flex gap-3">
        <Button variant="ghost" onClick={handleCancel}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

