import React from 'react';
import {AlertCircle, CheckCircle2, Globe, Loader2, RefreshCw} from 'lucide-react';
import type {ApkConfig, InspectedWebApp, PackagingTarget} from '../types/apk';
import {isValidAndroidPackageId} from '../lib/defaults';
import {DevicePreview} from './DevicePreview';

interface ConfigureViewProps {
  urlInput: string;
  onUrlInputChange: (val: string) => void;
  onInspect: (url?: string) => void;
  inspecting: boolean;
  inspectError: string | null;
  inspected: InspectedWebApp | null;
  config: ApkConfig;
  onConfigChange: <K extends keyof ApkConfig>(key: K, value: ApkConfig[K]) => void;
}

const TARGET_OPTIONS: Array<{
  id: PackagingTarget;
  title: string;
  meta: string;
  description: string;
}> = [
  {
    id: 'webview-gradle',
    title: 'Native Android WebView (Kotlin)',
    meta: 'Recommended for HTML5/3D games · Zero URL bar',
    description:
      'Complete Gradle 8.9 + Kotlin project with fullscreen immersive mode, WebGL hardware acceleration, offline cache, and GitHub Actions APK build.',
  },
  {
    id: 'twa-bubblewrap',
    title: 'Trusted Web Activity (Bubblewrap)',
    meta: 'Lightweight ~1.5 MB · Powered by Chrome',
    description:
      'Uses Google Bubblewrap CLI and Digital Asset Links to wrap PWA manifests directly with Chrome rendering performance.',
  },
  {
    id: 'capacitor',
    title: 'Capacitor Android Wrapper',
    meta: 'Node + Capacitor 7 · Extensible plugins',
    description:
      'Hybrid wrapper ready for native Android plugins (haptics, status bar, filesystem) while serving your live web URL.',
  },
];

export const ConfigureView: React.FC<ConfigureViewProps> = ({
  urlInput,
  onUrlInputChange,
  onInspect,
  inspecting,
  inspectError,
  inspected,
  config,
  onConfigChange,
}) => {
  const pkgValid = isValidAndroidPackageId(config.packageId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onInspect(urlInput);
  };

  return (
    <div className="space-y-6">
      {/* URL Inspector Bar */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-900">
              Web App Source Inspection
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Enter any HTTPS web app or HTML5 game URL to read its manifest, icons, orientation, and colors.
            </p>
          </div>
          {inspected && !inspecting && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-700" />
              <span>
                {inspected.hasManifest ? 'Web manifest detected' : 'HTML metadata detected'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {inspected.manifestIcons.length} manifest icons
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Globe className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => onUrlInputChange(e.target.value)}
              placeholder="https://sundrift.ai.studio"
              required
              className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2.5 pr-4 pl-10 font-mono text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-700 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={inspecting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {inspecting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Inspecting...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Inspect URL
              </>
            )}
          </button>
        </form>

        {inspectError && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{inspectError}</span>
          </div>
        )}
      </section>

      {/* Main Two-Column Configuration + Preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          {/* Packaging Target */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Packaging Architecture</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Choose how the Android APK wraps your web application.
            </p>

            <div className="mt-4 space-y-2.5">
              {TARGET_OPTIONS.map((option) => {
                const active = config.target === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => onConfigChange('target', option.id)}
                    className={`w-full rounded-lg border p-3.5 text-left transition-colors ${
                      active
                        ? 'border-emerald-700 bg-emerald-50/40'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">{option.title}</span>
                      <span className="text-xs text-slate-500">{option.meta}</span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Android App Identity */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Android Package Identity</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Configured directly in AndroidManifest.xml and app/build.gradle.kts.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Application Name</span>
                <input
                  type="text"
                  value={config.appName}
                  onChange={(e) => onConfigChange('appName', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">
                  Launcher Short Name (max 12 chars)
                </span>
                <input
                  type="text"
                  maxLength={16}
                  value={config.shortName}
                  onChange={(e) => onConfigChange('shortName', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </label>

              <label className="block sm:col-span-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-700">
                    Android Application ID (Package Name)
                  </span>
                  {!pkgValid && (
                    <span className="text-xs font-medium text-red-600">
                      Must use lowercase reverse-domain format (e.g. studio.ai.sundrift)
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={config.packageId}
                  onChange={(e) => onConfigChange('packageId', e.target.value.trim())}
                  className={`mt-1.5 w-full rounded-lg border bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none ${
                    pkgValid
                      ? 'border-slate-200 focus:border-emerald-700'
                      : 'border-red-300 focus:border-red-500'
                  }`}
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Version Name</span>
                <input
                  type="text"
                  value={config.versionName}
                  onChange={(e) => onConfigChange('versionName', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Version Code</span>
                <input
                  type="number"
                  min={1}
                  value={config.versionCode}
                  onChange={(e) =>
                    onConfigChange('versionCode', Math.max(1, Number(e.target.value) || 1))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                />
              </label>
            </div>
          </section>

          {/* Runtime & Display Settings */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Display & Runtime Behavior</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Tailor Android window insets, orientation lock, WebGL acceleration, and CI export.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <span className="block text-xs font-medium text-slate-700">Screen Orientation</span>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      {id: 'landscape', label: 'Landscape'},
                      {id: 'portrait', label: 'Portrait'},
                      {id: 'sensor', label: 'Auto'},
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onConfigChange('orientation', item.id)}
                      className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        config.orientation === item.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700">Display Mode</span>
                <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                  {(
                    [
                      {id: 'fullscreen', label: 'Fullscreen'},
                      {id: 'standalone', label: 'Standalone'},
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onConfigChange('displayMode', item.id)}
                      className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        config.displayMode === item.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Minimum Android SDK</span>
                <select
                  value={config.minSdk}
                  onChange={(e) => onConfigChange('minSdk', Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value={23}>API 23 — Android 6.0 (Marshmallow)</option>
                  <option value={24}>API 24 — Android 7.0 (Nougat)</option>
                  <option value={26}>API 26 — Android 8.0 (Oreo)</option>
                  <option value={29}>API 29 — Android 10</option>
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700">Target Android SDK</span>
                <select
                  value={config.targetSdk}
                  onChange={(e) => onConfigChange('targetSdk', Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm tabular-nums text-slate-900 focus:border-emerald-700 focus:outline-none"
                >
                  <option value={34}>API 34 — Android 14</option>
                  <option value={35}>API 35 — Android 15 (Play Store 2025+)</option>
                </select>
              </label>
            </div>

            <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
              {(
                [
                  {
                    key: 'hardwareAcceleration',
                    label: 'GPU Hardware Acceleration',
                    hint: 'Required for smooth 60fps Canvas, Three.js, and WebGL rendering.',
                  },
                  {
                    key: 'keepScreenOn',
                    label: 'Keep Screen Awake',
                    hint: 'Prevents screen dimming during active gameplay or interactive sessions.',
                  },
                  {
                    key: 'enableOfflineCache',
                    label: 'Offline Cache Fallback',
                    hint: 'Uses cached assets when offline and provides a native retry screen on cold boot.',
                  },
                  {
                    key: 'enableAutoplayAudio',
                    label: 'Allow Web Audio Autoplay',
                    hint: 'Disables gesture restriction on WebView media playback for game sound effects.',
                  },
                  {
                    key: 'includeGithubActions',
                    label: 'Include GitHub Actions Cloud APK Workflow',
                    hint: 'Adds .github/workflows/build-apk.yml so GitHub compiles your .apk in the cloud.',
                  },
                ] as const
              ).map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex cursor-pointer items-center justify-between gap-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{toggle.label}</p>
                    <p className="text-xs text-slate-500">{toggle.hint}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={config[toggle.key]}
                    onChange={(e) => onConfigChange(toggle.key, e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-emerald-800"
                  />
                </label>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6 xl:col-span-5">
          <DevicePreview config={config} />

          {/* Summary Spec Table */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-slate-900">Build Manifest Summary</h2>
            <dl className="mt-3 divide-y divide-slate-100 text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Package ID</dt>
                <dd className="font-mono font-medium text-slate-900">{config.packageId}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">SDK Compatibility</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  API {config.minSdk} – {config.targetSdk}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Window Mode</dt>
                <dd className="text-slate-900">
                  {config.orientation === 'landscape'
                    ? 'Sensor Landscape'
                    : config.orientation === 'portrait'
                      ? 'Portrait'
                      : 'Auto-rotate'}{' '}
                  · {config.displayMode === 'fullscreen' ? 'Immersive' : 'Standalone'}
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Icon Densities Bundled</dt>
                <dd className="font-mono tabular-nums text-slate-900">
                  mdpi · hdpi · xhdpi · xxhdpi · xxxhdpi · 512px
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-500">Cloud APK CI</dt>
                <dd className="text-slate-900">
                  {config.includeGithubActions ? 'GitHub Actions (JDK 17 + Gradle 8.9)' : 'Local only'}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
};
