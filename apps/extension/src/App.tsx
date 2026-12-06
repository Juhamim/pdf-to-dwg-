import { useState, useCallback } from 'react';
import type { ConversionJob, ConversionOptions } from '@vectorcad/shared-types';
import Dashboard from './screens/Dashboard';
import UploadScreen from './screens/UploadScreen';
import ConversionScreen from './screens/ConversionScreen';
import PreviewScreen from './screens/PreviewScreen';
import SettingsScreen from './screens/SettingsScreen';
import type { UniversalCadModel } from '@vectorcad/shared-types';

export type Screen = 'dashboard' | 'upload' | 'analysis' | 'conversion' | 'preview' | 'settings' | 'history';

interface AppState {
  screen: Screen;
  job: ConversionJob | null;
  cadModel: UniversalCadModel | null;
  settings: ConversionOptions;
}

const defaultSettings: ConversionOptions = {
  outputFormats: ['dxf'],
  unit: 'millimeters',
  geometryTolerance: 0.1,
  enableOcr: true,
  enableDimensionDetection: true,
  enableScaleDetection: true,
  enableLayerDetection: true,
  cleanupStrength: 'moderate',
  ocrLanguage: 'eng',
  cloudDwgConversion: false,
};

export default function App() {
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [state, setState] = useState<AppState>({
    screen: 'dashboard',
    job: null,
    cadModel: null,
    settings: defaultSettings,
  });

  const navigate = useCallback((screen: Screen) => {
    setState(prev => ({ ...prev, screen }));
  }, []);

  const setJob = useCallback((job: ConversionJob | null) => {
    setState(prev => ({ ...prev, job }));
  }, []);

  const setCadModel = useCallback((model: UniversalCadModel | null) => {
    setState(prev => ({ ...prev, cadModel: model }));
  }, []);

  const updateSettings = useCallback((updates: Partial<ConversionOptions>) => {
    setState(prev => ({ ...prev, settings: { ...prev.settings, ...updates } }));
  }, []);

  return (
    <div className="min-h-screen bg-cad-bg">
      {state.screen === 'dashboard' && (
        <Dashboard
          onNewConversion={() => navigate('upload')}
          onSettings={() => navigate('settings')}
          onHistory={() => navigate('history')}
        />
      )}
      {state.screen === 'upload' && (
        <UploadScreen
          settings={state.settings}
          onBack={() => navigate('dashboard')}
          onComplete={(job, file) => {
            setSourceFile(file);
            setJob(job);
            navigate('conversion');
          }}
        />
      )}
      {state.screen === 'conversion' && state.job && sourceFile && (
        <ConversionScreen
          file={sourceFile}
          job={state.job}
          onBack={() => navigate('upload')}
          onComplete={(model) => {
            setCadModel(model);
            navigate('preview');
          }}
          onCancel={() => navigate('dashboard')}
          settings={state.settings}
        />
      )}
      {state.screen === 'preview' && state.cadModel && (
        <PreviewScreen
          model={state.cadModel}
          job={state.job}
          onBack={() => navigate('dashboard')}
          onNewConversion={() => navigate('upload')}
        />
      )}
      {state.screen === 'settings' && (
        <SettingsScreen
          settings={state.settings}
          onUpdate={updateSettings}
          onBack={() => navigate('dashboard')}
        />
      )}
    </div>
  );
}
