import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  CheckCircle2,
  Code2,
  Download,
  Hammer,
  Image as ImageIcon,
  Loader2,
  Menu,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {ApkConfig, InspectedWebApp, WorkspaceTab} from './types/apk';
import {
  DEFAULT_APK_CONFIG,
  derivePackageIdFromUrl,
  isValidAndroidPackageId,
} from './lib/defaults';
import {generateAndroidProjectFiles} from './lib/androidTemplates';
import {buildAndroidProjectZip} from './lib/zipBuilder';
import {ConfigureView} from './components/ConfigureView';
import {IconsView} from './components/IconsView';
import {FilesView} from './components/FilesView';
import {BuildGuideView} from './components/BuildGuideView';
import {OfflineIndicator, PWAInstallButton} from './components/PWAInstallButton';

const STORAGE_KEY = 'apk-forge-config-v1';

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  description: string;
  icon: typeof SlidersHorizontal;
}> = [
  {
    id: 'configure',
    label: 'Configure',
    description: 'URL, package ID & runtime',
    icon: SlidersHorizontal,
  },
  {
    id: 'icons',
    label: 'Icons & Splash',
    description: 'Adaptive masks & PNG mipmaps',
    icon: ImageIcon,
  },
  {
    id: 'files',
    label: 'Project Files',
    description: 'Kotlin, Gradle & Manifest',
    icon: Code2,
  },
  {
    id: 'build',
    label: 'Build & Install APK',
    description: 'Cloud CI, PWABuilder & CLI',
    icon: Hammer,
  },
];

function loadSavedConfig(): ApkConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_APK_CONFIG;
    const parsed = JSON.parse(raw) as Partial<ApkConfig>;
    return {...DEFAULT_APK_CONFIG, ...parsed};
  } catch {
    return DEFAULT_APK_CONFIG;
  }
}

export default function App() {
  const [config, setConfig] = useState<ApkConfig>(loadSavedConfig);
  const [urlInput, setUrlInput] = useState<string>(config.sourceUrl);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('configure');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [inspecting, setInspecting] = useState(false);
  const [inspectError, setInspectError] = useState<string | null>(null);
  const [inspected, setInspected] = useState<InspectedWebApp | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    } catch {
      // Ignore storage quota errors
    }
  }, [config]);

  const handleConfigChange = useCallback(
    <K extends keyof ApkConfig>(key: K, value: ApkConfig[K]) => {
      setConfig((prev) => ({...prev, [key]: value}));
    },
    []
  );

  const inspectTargetUrl = useCallback(async (rawUrl?: string) => {
    const target = (rawUrl ?? urlInput).trim();
    if (!target) return;

    setInspecting(true);
    setInspectError(null);
    try {
      const response = await fetch(`/api/inspect?url=${encodeURIComponent(target)}`);
      const payload = (await response.json()) as InspectedWebApp & {error?: string};
      if (!response.ok || payload.error) {
        throw new Error(payload.error || `Inspection failed (HTTP ${response.status}).`);
      }

      setInspected(payload);
      setUrlInput(payload.finalUrl);

      setConfig((prev) => ({
        ...prev,
        sourceUrl: payload.finalUrl,
        appName: payload.shortName || payload.title || prev.appName,
        shortName: (payload.shortName || payload.title || prev.shortName).slice(0, 12),
        packageId: derivePackageIdFromUrl(payload.finalUrl),
        description: payload.description || prev.description,
        themeColor: /^#[0-9a-fA-F]{6}$/.test(payload.themeColor)
          ? payload.themeColor
          : prev.themeColor,
        backgroundColor: /^#[0-9a-fA-F]{6}$/.test(payload.backgroundColor)
          ? payload.backgroundColor
          : prev.backgroundColor,
        orientation: payload.orientation || prev.orientation,
        displayMode: payload.display === 'fullscreen' ? 'fullscreen' : prev.displayMode,
        iconDataUrl: payload.iconDataUrl || prev.iconDataUrl,
      }));
    } catch (err) {
      setInspectError(
        err instanceof Error ? err.message : 'Unable to inspect the requested URL.'
      );
    } finally {
      setInspecting(false);
    }
  }, [urlInput]);

  useEffect(() => {
    // Auto-inspect initial Sundrift target on first mount
    inspectTargetUrl(config.sourceUrl);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fileCount = useMemo(() => {
    const sourceFiles = generateAndroidProjectFiles(config).length;
    const iconFiles = config.target === 'webview-gradle' ? 11 : 6;
    return sourceFiles + iconFiles;
  }, [config]);

  const handleDownloadZip = useCallback(async () => {
    if (!isValidAndroidPackageId(config.packageId)) {
      setActiveTab('configure');
      setInspectError(
        'Fix the Android Application ID before exporting (example: studio.ai.sundrift).'
      );
      return;
    }

    setExporting(true);
    setExportNotice(null);
    try {
      const {blob, filename, fileCount: totalFiles} = await buildAndroidProjectZip(config);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setExportNotice(`Exported ${filename} (${totalFiles} files)`);
      setTimeout(() => setExportNotice(null), 5000);
    } catch (err) {
      setInspectError(
        err instanceof Error ? err.message : 'Failed to build Android project ZIP.'
      );
    } finally {
      setExporting(false);
    }
  }, [config]);

  const currentTabMeta = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-[#f6f7f8] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-15 items-center gap-2.5 border-b border-slate-200 px-5">
          <img
            src="/icon.svg"
            alt="APK Forge"
            className="h-7 w-7 rounded-lg"
          />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            APK Forge
          </span>
        </div>

        {/* Active Target Summary */}
        <div className="border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/10"
              style={{backgroundColor: config.themeColor}}
            >
              <img
                src={config.iconDataUrl}
                alt={config.appName}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain p-1"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{config.appName}</p>
              <p className="truncate font-mono text-[11px] text-slate-500">{config.packageId}</p>
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            v{config.versionName} · API {config.minSdk}–{config.targetSdk} · {fileCount} files
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-3" aria-label="Workspace sections">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'bg-emerald-900/10 text-emerald-950'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`mt-0.5 h-4 w-4 shrink-0 ${
                    active ? 'text-emerald-800' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <p className={`text-sm font-medium ${active ? 'text-emerald-950' : 'text-slate-800'}`}>
                    {item.label}
                  </p>
                  <p className="truncate text-[11px] text-slate-500">{item.description}</p>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4 text-xs text-slate-500">
          <p className="font-medium text-slate-700">Target Architecture</p>
          <p className="mt-0.5">
            {config.target === 'webview-gradle'
              ? 'Native Android WebView (Kotlin)'
              : config.target === 'twa-bubblewrap'
                ? 'Trusted Web Activity (Bubblewrap)'
                : 'Capacitor 7 Android Wrapper'}
          </p>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <div className="flex items-center gap-2">
                <img src="/icon.svg" alt="APK Forge" className="h-6 w-6 rounded-md" />
                <span className="font-display text-sm font-bold text-slate-900">APK Forge</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                      active
                        ? 'bg-emerald-900/10 text-emerald-950'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-15 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-2 text-sm text-slate-500"
            >
              <span className="hidden sm:inline whitespace-nowrap">Projects</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="truncate font-medium text-slate-900">{config.appName}</span>
              <span aria-hidden="true">/</span>
              <span className="whitespace-nowrap text-slate-600">{currentTabMeta.label}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={exporting}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-900 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {exporting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Packaging...
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  Download APK Project
                </>
              )}
            </button>
          </div>
        </header>

        {/* Export Confirmation Notice */}
        {exportNotice && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-6 py-2.5 text-xs font-medium text-emerald-900">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                <span>{exportNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('build')}
                className="font-semibold text-emerald-900 underline underline-offset-2 hover:text-emerald-950 whitespace-nowrap"
              >
                View APK build steps
              </button>
            </div>
          </div>
        )}

        {/* Workspace Viewport */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {activeTab === 'configure' && (
            <ConfigureView
              urlInput={urlInput}
              onUrlInputChange={setUrlInput}
              onInspect={inspectTargetUrl}
              inspecting={inspecting}
              inspectError={inspectError}
              inspected={inspected}
              config={config}
              onConfigChange={handleConfigChange}
            />
          )}
          {activeTab === 'icons' && (
            <IconsView config={config} onConfigChange={handleConfigChange} />
          )}
          {activeTab === 'files' && <FilesView config={config} />}
          {activeTab === 'build' && (
            <BuildGuideView
              config={config}
              onDownloadZip={handleDownloadZip}
              exporting={exporting}
            />
          )}
        </main>
      </div>

      <OfflineIndicator />
    </div>
  );
}
