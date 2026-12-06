import { useState, useEffect, useCallback } from 'react';
import type { UniversalCadModel, CadEntity, CadLayer, ConversionJob } from '@vectorcad/shared-types';
import { Button, Badge, Toggle } from '@vectorcad/ui';

import { exportToDxf } from '@vectorcad/cad-dxf';
import { countEntities, computeQualityReport } from '@vectorcad/cad-core';

interface PreviewScreenProps {
  model: UniversalCadModel;
  job: ConversionJob | null;
  onBack: () => void;
  onNewConversion: () => void;
}

export default function PreviewScreen({ model, job, onBack }: PreviewScreenProps) {
  const [activePage, setActivePage] = useState(0);
  const [selectedEntity, setSelectedEntity] = useState<CadEntity | null>(null);
  const [layerVisibility, setLayerVisibility] = useState<Map<string, boolean>>(new Map());
  const [showGrid, setShowGrid] = useState(true);
  const [bgColor, setBgColor] = useState('#1a1a2e');

  const page = model.pages[activePage];
  const stats = countEntities(model);
  const quality = computeQualityReport(model, {
    textObjectsExtracted: stats.byType['text'] || 0,
    dimensionsDetected: stats.byType['dimension'] || 0,
    totalEntities: stats.total,
  });

  useEffect(() => {
    const visMap = new Map<string, boolean>();
    for (const p of model.pages) {
      for (const l of p.layers) {
        visMap.set(l.name, true);
      }
    }
    setLayerVisibility(visMap);
  }, [model]);

  const toggleLayer = useCallback((name: string) => {
    setLayerVisibility(prev => {
      const next = new Map(prev);
      next.set(name, !next.get(name));
      return next;
    });
  }, []);

  const exportDxf = useCallback(() => {
    const dxfContent = exportToDxf(model);
    const blob = new Blob([dxfContent], { type: 'application/dxf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${job?.fileName?.replace('.pdf', '') || 'drawing'}.dxf`;
    a.click();
    URL.revokeObjectURL(url);
  }, [model, job]);

  const allLayers: CadLayer[] = [];
  const seen = new Set<string>();
  for (const p of model.pages) {
    for (const l of p.layers) {
      if (!seen.has(l.name)) {
        seen.add(l.name);
        allLayers.push(l);
      }
    }
  }

  return (
    <div className="flex h-screen">
      <div className="w-64 bg-gray-900 border-r border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-700">
          <Button variant="ghost" size="sm" onClick={onBack} className="w-full mb-2">
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M19 12H5M12 19l-7-7 7-7" />
            </svg>
            Dashboard
          </Button>
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">Layers</h2>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {allLayers.map(layer => (
            <div
              key={layer.name}
              className="flex items-center gap-2 p-2 rounded hover:bg-gray-800 cursor-pointer"
              onClick={() => toggleLayer(layer.name)}
            >
              <div className={`w-3 h-3 rounded-sm ${layerVisibility.get(layer.name) ? 'bg-blue-500' : 'bg-gray-600'}`} />
              <span className="text-sm text-gray-300 flex-1">{layer.name}</span>
              <span className="text-xs text-gray-500">{layer.entityCount}</span>
            </div>
          ))}
        </div>

        <div className="p-3 border-t border-gray-700 space-y-2">
          <Toggle checked={showGrid} onChange={setShowGrid} label="Grid" />
          <div className="flex gap-2">
            <button
              onClick={() => setBgColor('#1a1a2e')}
              className={`w-6 h-6 rounded border-2 ${bgColor === '#1a1a2e' ? 'border-blue-500' : 'border-gray-600'}`}
              style={{ background: '#1a1a2e' }}
            />
            <button
              onClick={() => setBgColor('#ffffff')}
              className={`w-6 h-6 rounded border-2 ${bgColor === '#ffffff' ? 'border-blue-500' : 'border-gray-600'}`}
              style={{ background: '#ffffff' }}
            />
            <button
              onClick={() => setBgColor('#000000')}
              className={`w-6 h-6 rounded border-2 ${bgColor === '#000000' ? 'border-blue-500' : 'border-gray-600'}`}
              style={{ background: '#000000' }}
            />
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="h-12 bg-gray-900 border-b border-gray-700 flex items-center px-4 justify-between">
          <div className="flex items-center gap-3">
            {model.pages.map((_, i) => (
              <button
                key={i}
                onClick={() => setActivePage(i)}
                className={`px-3 py-1 text-xs rounded ${i === activePage ? 'bg-blue-600 text-white' : 'bg-gray-800 text-gray-400 hover:bg-gray-700'}`}
              >
                Page {i + 1}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={exportDxf}>
            <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7,10 12,15 17,10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export DXF
          </Button>
        </div>

        <div className="flex-1 relative">
          <svg viewBox={`0 0 ${page?.width || 800} ${page?.height || 600}`} className="w-full h-full" style={{background:bgColor,color:bgColor === '#ffffff' ? '#222' : '#eee'}}>
            <defs><pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="gray" opacity=".3"/></pattern></defs>
            {showGrid && <rect width="100%" height="100%" fill="url(#grid)"/>}
            {page?.entities.filter(e => layerVisibility.get(e.layer) !== false).map(e => {
              const color = selectedEntity?.id === e.id ? 'orange' : 'currentColor';
              if(e.type === 'line') return <line key={e.id} onClick={()=>setSelectedEntity(e)} x1={e.start.x} y1={page.height-e.start.y} x2={e.end.x} y2={page.height-e.end.y} stroke={color}/>;
              if(e.type === 'text') return <text key={e.id} onClick={()=>setSelectedEntity(e)} x={e.position.x} y={page.height-e.position.y} fontSize={e.height} fill={color}>{e.content}</text>;
              if(e.type === 'polyline' || e.type === 'lwpolyline') return <polyline key={e.id} points={e.vertices.map(v=>v.x+','+(page.height-v.y)).join(' ')} fill="none" stroke={color} onClick={()=>setSelectedEntity(e)}/>;
              return null;
            })}
          </svg>
        </div>

        <div className="h-36 bg-gray-900 border-t border-gray-700 flex">
          <div className="flex-1 p-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2">Conversion Quality</h3>
            <div className="grid grid-cols-5 gap-3">
              {[
                { label: 'Geometry', value: quality.geometry },
                { label: 'Text', value: quality.text },
                { label: 'Dimensions', value: quality.dimensions },
                { label: 'Layers', value: quality.layers },
                { label: 'Overall', value: quality.overall },
              ].map(item => (
                <div key={item.label}>
                  <div className="text-xs text-gray-500">{item.label}</div>
                  <div className={`text-lg font-bold ${item.value >= 90 ? 'text-green-400' : item.value >= 70 ? 'text-yellow-400' : 'text-red-400'}`}>
                    {item.value}%
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="w-px bg-gray-700" />

          <div className="w-64 p-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2">Statistics</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="text-gray-500">Entities</div>
              <div className="text-white text-right">{stats.total}</div>
              <div className="text-gray-500">Layers</div>
              <div className="text-white text-right">{allLayers.length}</div>
              <div className="text-gray-500">Vectors</div>
              <div className="text-white text-right">{quality.statistics.vectorEntities}</div>
              <div className="text-gray-500">Text</div>
              <div className="text-white text-right">{quality.statistics.textObjectsExtracted}</div>
            </div>
          </div>

          {selectedEntity && (
            <>
              <div className="w-px bg-gray-700" />
              <div className="w-72 p-4 overflow-y-auto">
                <h3 className="text-xs font-semibold text-gray-400 uppercase mb-2">Selected</h3>
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Type</span>
                    <span className="text-white">{selectedEntity.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Layer</span>
                    <span className="text-white">{selectedEntity.layer}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Confidence</span>
                    <span className="text-white">{Math.round(selectedEntity.confidence * 100)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Source</span>
                    <Badge variant={selectedEntity.source === 'vector' ? 'success' : 'warning'}>
                      {selectedEntity.source}
                    </Badge>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
