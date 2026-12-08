import { Cloud, Database } from 'lucide-react';
import type { ConnectionMode } from '../types';

interface ConnectionBadgeProps {
  mode: ConnectionMode;
  variant?: 'light' | 'dark';
}

export function ConnectionBadge({ mode, variant = 'light' }: ConnectionBadgeProps) {
  const isConnected = mode === 'spreadsheet';

  if (variant === 'dark') {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 backdrop-blur-md ${
          isConnected
            ? 'border-emerald-400/35 bg-emerald-950/65 text-emerald-200'
            : 'border-amber-400/35 bg-amber-950/65 text-amber-200'
        }`}
      >
        {isConnected ? (
          <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
        ) : (
          <Database className="h-3.5 w-3.5 shrink-0 text-amber-300" />
        )}
        <span>{isConnected ? 'Terhubung Google Spreadsheet' : 'Mode Demo Lokal'}</span>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 ${
        isConnected
          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
          : 'border-amber-200 bg-amber-50 text-amber-900'
      }`}
    >
      {isConnected ? (
        <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
      ) : (
        <Database className="h-3.5 w-3.5 shrink-0 text-amber-600" />
      )}
      <span>{isConnected ? 'Terhubung Google Spreadsheet' : 'Mode Demo Lokal'}</span>
    </div>
  );
}
