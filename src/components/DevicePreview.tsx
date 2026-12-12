import React, {useState} from 'react';
import {ExternalLink, RotateCw} from 'lucide-react';
import type {ApkConfig} from '../types/apk';

interface DevicePreviewProps {
  config: ApkConfig;
}

type PreviewMode = 'live' | 'launcher' | 'splash';

export const DevicePreview: React.FC<DevicePreviewProps> = ({config}) => {
  const [mode, setMode] = useState<PreviewMode>('live');
  const [iframeKey, setIframeKey] = useState(0);

  const isLandscape = config.orientation === 'landscape';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Android Device Preview</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            {isLandscape ? 'Landscape (16:9)' : 'Portrait (9:16)'}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {config.displayMode === 'fullscreen' ? 'Immersive Fullscreen' : 'Standalone Bar'}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
          {(
            [
              {id: 'live', label: 'Live App'},
              {id: 'launcher', label: 'Home Screen'},
              {id: 'splash', label: 'Splash'},
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 flex flex-col items-center justify-center rounded-lg bg-slate-50 px-4 py-6">
        <div
          className={`relative overflow-hidden border-[8px] border-slate-900 bg-[#111813] shadow-lg transition-all duration-200 ${
            isLandscape
              ? 'aspect-[16/9] w-full max-w-[540px] rounded-[24px]'
              : 'aspect-[9/19] w-[248px] rounded-[30px]'
          }`}
        >
          {/* Android Status Bar (shown only when not fullscreen or on launcher) */}
          {(config.displayMode !== 'fullscreen' || mode === 'launcher') && (
            <div
              className="flex h-6 items-center justify-between px-4 text-[10px] font-medium text-white/90 tabular-nums"
              style={{
                backgroundColor: mode === 'launcher' ? 'rgba(15, 23, 42, 0.35)' : config.themeColor,
              }}
            >
              <span>12:30</span>
              <span className="truncate max-w-[140px] opacity-80">{config.shortName}</span>
              <span>5G · 94%</span>
            </div>
          )}

          {/* Mode 1: Live WebView Iframe */}
          {mode === 'live' && (
            <div className="relative h-full w-full bg-slate-950">
              <iframe
                key={`${config.sourceUrl}-${iframeKey}`}
                src={config.sourceUrl}
                title={`${config.appName} Android WebView Preview`}
                className="h-full w-full border-0"
                allow="fullscreen; autoplay; gamepad"
              />
            </div>
          )}

          {/* Mode 2: Android Launcher Icon Grid */}
          {mode === 'launcher' && (
            <div
              className="flex h-full w-full flex-col justify-between p-5"
              style={{
                background:
                  'linear-gradient(155deg, #1b2838 0%, #14221b 55%, #0f172a 100%)',
              }}
            >
              <div className="flex flex-wrap items-start gap-5 pt-2">
                <div className="flex w-16 flex-col items-center gap-1.5">
                  <div
                    className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl shadow-md ring-1 ring-white/15"
                    style={{backgroundColor: config.themeColor}}
                  >
                    <img
                      src={config.iconDataUrl}
                      alt={`${config.appName} launcher icon`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                      style={{padding: `${Math.round(config.iconPaddingPercent * 0.45)}%`}}
                    />
                  </div>
                  <span className="max-w-[68px] truncate text-center text-[11px] font-medium text-white drop-shadow-xs">
                    {config.shortName || config.appName}
                  </span>
                </div>

                {[
                  {label: 'Play Store', bg: '#1e293b'},
                  {label: 'Chrome', bg: '#1e293b'},
                  {label: 'Files', bg: '#1e293b'},
                ].map((stub) => (
                  <div key={stub.label} className="flex w-16 flex-col items-center gap-1.5 opacity-45">
                    <div
                      className="h-12 w-12 rounded-2xl border border-white/10"
                      style={{backgroundColor: stub.bg}}
                    />
                    <span className="text-[10px] text-white/75">{stub.label}</span>
                  </div>
                ))}
              </div>

              <div className="mx-auto flex h-1.5 w-24 rounded-full bg-white/35" />
            </div>
          )}

          {/* Mode 3: Android Splash Screen */}
          {mode === 'splash' && (
            <div
              className="flex h-full w-full flex-col items-center justify-center gap-4 px-6 text-center"
              style={{backgroundColor: config.backgroundColor}}
            >
              <div
                className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-[22px] shadow-md"
                style={{backgroundColor: config.themeColor}}
              >
                <img
                  src={config.iconDataUrl}
                  alt={`${config.appName} splash icon`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                  style={{padding: `${Math.round(config.iconPaddingPercent * 0.5)}%`}}
                />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">{config.appName}</p>
                <p className="mt-1 font-mono text-[11px] text-white/55">{config.packageId}</p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 flex w-full max-w-[540px] items-center justify-between gap-3 text-xs text-slate-500">
          <span className="truncate font-mono">{config.sourceUrl}</span>
          <div className="flex items-center gap-3 shrink-0">
            {mode === 'live' && (
              <button
                type="button"
                onClick={() => setIframeKey((k) => k + 1)}
                className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Reload
              </button>
            )}
            <a
              href={config.sourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-emerald-800 hover:text-emerald-950"
            >
              Open URL
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
