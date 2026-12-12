export type PackagingTarget = 'webview-gradle' | 'twa-bubblewrap' | 'capacitor';

export type ScreenOrientation = 'landscape' | 'portrait' | 'sensor';

export type DisplayMode = 'fullscreen' | 'standalone';

export type WorkspaceTab = 'configure' | 'icons' | 'files' | 'build';

export interface InspectedWebApp {
  url: string;
  finalUrl: string;
  title: string;
  shortName: string;
  description: string;
  themeColor: string;
  backgroundColor: string;
  orientation: ScreenOrientation;
  display: DisplayMode;
  manifestUrl: string | null;
  iconUrl: string | null;
  iconDataUrl: string | null;
  hasManifest: boolean;
  hasServiceWorkerHint: boolean;
  manifestIcons: Array<{
    src: string;
    sizes: string;
    type?: string;
    purpose?: string;
  }>;
  inspectedAt: string;
}

export interface ApkConfig {
  sourceUrl: string;
  appName: string;
  shortName: string;
  packageId: string;
  versionName: string;
  versionCode: number;
  description: string;
  target: PackagingTarget;
  orientation: ScreenOrientation;
  displayMode: DisplayMode;
  minSdk: number;
  targetSdk: number;
  themeColor: string;
  backgroundColor: string;
  iconDataUrl: string;
  iconPaddingPercent: number;
  hardwareAcceleration: boolean;
  keepScreenOn: boolean;
  enableOfflineCache: boolean;
  enableAutoplayAudio: boolean;
  allowExternalLinksInBrowser: boolean;
  includeGithubActions: boolean;
  signingAlias: string;
}

export interface GeneratedFileEntry {
  path: string;
  language: 'xml' | 'kotlin' | 'gradle' | 'json' | 'yaml' | 'bash' | 'markdown' | 'typescript' | 'properties';
  content: string;
  summary: string;
}

export interface GeneratedMipmapAsset {
  density: 'mdpi' | 'hdpi' | 'xhdpi' | 'xxhdpi' | 'xxxhdpi' | 'playstore';
  size: number;
  zipPath: string;
  dataUrl: string;
  blob: Blob;
}
