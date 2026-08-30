import React from 'react';
import { Button, Card } from '@vectorcad/ui';

interface DashboardProps {
  onNewConversion: () => void;
  onSettings: () => void;
  onHistory: () => void;
}

export default function Dashboard({ onNewConversion, onSettings, onHistory }: DashboardProps) {
  return (
    <div className="max-w-5xl mx-auto p-8">
      <header className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14,2 14,8 20,8" />
              <path d="M8 13l2 2 4-4" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-white">VectorCAD</h1>
        </div>
        <p className="text-gray-400 text-sm">Turn engineering PDFs into editable CAD.</p>
      </header>

      <div className="mb-8">
        <Button onClick={onNewConversion} size="lg" className="w-full sm:w-auto">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Conversion
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card className="p-5">
          <div className="text-sm text-gray-400 mb-1">Supported Formats</div>
          <div className="text-lg font-semibold text-white">PDF → DXF / DWG</div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-gray-400 mb-1">Processing</div>
          <div className="text-lg font-semibold text-green-400">Local-first</div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-gray-400 mb-1">Engine</div>
          <div className="text-lg font-semibold text-blue-400">Vector-native</div>
        </Card>
      </div>

      <Card className="p-6 mb-6">
        <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">Recent Files</h2>
        <div className="text-center py-8 text-gray-500">
          <svg className="w-12 h-12 mx-auto mb-3 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="1.5">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14,2 14,8 20,8" />
          </svg>
          <p className="text-sm">No recent conversions</p>
          <p className="text-xs text-gray-600 mt-1">Upload a PDF to get started</p>
        </div>
      </Card>

      <div className="flex gap-3">
        <Button variant="ghost" onClick={onHistory}>
          <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12,6 12,12 16,14" />
          </svg>
          History
        </Button>
        <Button variant="ghost" onClick={onSettings}>
          <svg className="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
          Settings
        </Button>
      </div>
    </div>
  );
}
