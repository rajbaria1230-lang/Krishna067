import React, {useEffect, useRef, useState} from 'react';
import {Download, RotateCcw, Upload} from 'lucide-react';
import type {ApkConfig, GeneratedMipmapAsset} from '../types/apk';
import {SUNDRIFT_ICON_DATA_URL} from '../lib/defaults';
import {generateAndroidMipmaps} from '../lib/iconGenerator';

interface IconsViewProps {
  config: ApkConfig;
  onConfigChange: <K extends keyof ApkConfig>(key: K, value: ApkConfig[K]) => void;
}

export const IconsView: React.FC<IconsViewProps> = ({config, onConfigChange}) => {
  const [mipmaps, setMipmaps] = useState<GeneratedMipmapAsset[]>([]);
  const [renderError, setRenderError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    setRenderError(null);

    generateAndroidMipmaps(config.iconDataUrl, config.themeColor, config.iconPaddingPercent)
      .then(({standard}) => {
        if (!cancelled) {
          setMipmaps(standard);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Unable to generate PNG mipmaps.');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [config.iconDataUrl, config.themeColor, config.iconPaddingPercent]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onConfigChange('iconDataUrl', reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const downloadSinglePng = (asset: GeneratedMipmapAsset) => {
    const url = URL.createObjectURL(asset.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${asset.density}-${asset.size}x${asset.size}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Adaptive Launcher Icons & Splash Colors
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              All six Android PNG mipmap resolutions are rendered in-browser and bundled directly into your APK ZIP.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/svg+xml,image/jpeg,image/webp"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Custom Icon
            </button>
            <button
              type="button"
              onClick={() => onConfigChange('iconDataUrl', SUNDRIFT_ICON_DATA_URL)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Default
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Controls */}
          <div className="space-y-5 lg:col-span-5">
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Icon & Theme Color</span>
                <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                  <input
                    type="color"
                    value={config.themeColor}
                    onChange={(e) => onConfigChange('themeColor', e.target.value)}
                    className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={config.themeColor}
                    onChange={(e) => onConfigChange('themeColor', e.target.value)}
                    className="w-full font-mono text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Splash Background</span>
                <div className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                  <input
                    type="color"
                    value={config.backgroundColor}
                    onChange={(e) => onConfigChange('backgroundColor', e.target.value)}
                    className="h-6 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <input
                    type="text"
                    value={config.backgroundColor}
                    onChange={(e) => onConfigChange('backgroundColor', e.target.value)}
                    className="w-full font-mono text-xs text-slate-900 focus:outline-none"
                  />
                </div>
              </label>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">Adaptive Safe-Zone Padding</span>
                <span className="font-mono tabular-nums text-slate-600">
                  {config.iconPaddingPercent}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={28}
                step={1}
                value={config.iconPaddingPercent}
                onChange={(e) => onConfigChange('iconPaddingPercent', Number(e.target.value))}
                className="mt-2 w-full accent-emerald-800"
              />
              <p className="mt-1 text-xs text-slate-500">
                Android masks icons into circles, squircles, and teardrops. Keep 10%–16% padding so edges never clip.
              </p>
            </div>
          </div>

          {/* Adaptive Mask Previews */}
          <div className="lg:col-span-7">
            <span className="block text-xs font-medium text-slate-700">
              Android Adaptive Mask Previews
            </span>
            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {[
                {label: 'Circle (Pixel)', radius: '9999px'},
                {label: 'Squircle (Samsung)', radius: '28%'},
                {label: 'Rounded Square', radius: '18%'},
                {label: 'Teardrop', radius: '50% 50% 16% 50%'},
              ].map((mask) => (
                <div
                  key={mask.label}
                  className="flex flex-col items-center rounded-lg border border-slate-100 bg-slate-50 px-3 py-4"
                >
                  <div
                    className="flex h-16 w-16 items-center justify-center overflow-hidden shadow-sm ring-1 ring-black/10"
                    style={{
                      backgroundColor: config.themeColor,
                      borderRadius: mask.radius,
                    }}
                  >
                    <img
                      src={config.iconDataUrl}
                      alt={mask.label}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                      style={{padding: `${config.iconPaddingPercent}%`}}
                    />
                  </div>
                  <span className="mt-2.5 text-center text-xs font-medium text-slate-600">
                    {mask.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Generated PNG Mipmaps Table */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Generated Android Mipmap PNG Assets
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Automatically written to res/mipmap-*/ic_launcher.png and ic_launcher_round.png on export.
          </p>
        </div>

        {renderError ? (
          <div className="p-5 text-sm text-red-700">{renderError}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs font-medium text-slate-500">
                  <th className="px-5 py-3">Preview</th>
                  <th className="px-5 py-3">Density</th>
                  <th className="px-5 py-3">ZIP Path</th>
                  <th className="px-5 py-3 text-right">Resolution</th>
                  <th className="px-5 py-3 text-right">PNG Size</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {mipmaps.map((asset) => (
                  <tr key={asset.density} className="hover:bg-slate-50/70">
                    <td className="px-5 py-2.5">
                      <img
                        src={asset.dataUrl}
                        alt={`${asset.density} icon`}
                        className="h-9 w-9 rounded-lg border border-slate-200 object-cover"
                      />
                    </td>
                    <td className="px-5 py-2.5 font-mono text-xs font-medium text-slate-900">
                      {asset.density}
                    </td>
                    <td className="px-5 py-2.5 font-mono text-xs text-slate-600">
                      {asset.zipPath}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-slate-700">
                      {asset.size}×{asset.size} px
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono text-xs tabular-nums text-slate-500">
                      {(asset.blob.size / 1024).toFixed(1)} KB
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => downloadSinglePng(asset)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5" />
                        PNG
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
