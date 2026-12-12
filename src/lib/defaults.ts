import type {ApkConfig} from '../types/apk';

export const SUNDRIFT_SVG_ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="96" fill="#17241c"/>
  <circle cx="256" cy="256" r="184" fill="none" stroke="#d9a14a" stroke-width="10" stroke-opacity="0.35"/>
  <circle cx="256" cy="256" r="144" fill="none" stroke="#e8be6c" stroke-width="4" stroke-dasharray="12 10" stroke-opacity="0.55"/>
  <path d="M256 76 L284 228 L436 256 L284 284 L256 436 L228 284 L76 256 L228 228 Z" fill="#e5a94c"/>
  <path d="M256 116 L274 238 L396 256 L274 274 L256 396 L238 274 L116 256 L238 238 Z" fill="#f7e2a8"/>
  <circle cx="256" cy="256" r="38" fill="#17241c" stroke="#f7e2a8" stroke-width="8"/>
  <circle cx="256" cy="256" r="16" fill="#f27d3b"/>
</svg>`;

export const SUNDRIFT_ICON_DATA_URL = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SUNDRIFT_SVG_ICON)}`;

export const DEFAULT_APK_CONFIG: ApkConfig = {
  sourceUrl: 'https://sundrift.ai.studio/',
  appName: 'Sundrift',
  shortName: 'Sundrift',
  packageId: 'studio.ai.sundrift',
  versionName: '1.0.0',
  versionCode: 1,
  description:
    'Offline 3D open-world action-adventure with anime shinobi heroes, roaming NPCs, walk-in houses, 120 missions, and towering world bosses.',
  target: 'webview-gradle',
  orientation: 'landscape',
  displayMode: 'fullscreen',
  minSdk: 24,
  targetSdk: 35,
  themeColor: '#141c17',
  backgroundColor: '#111813',
  iconDataUrl: SUNDRIFT_ICON_DATA_URL,
  iconPaddingPercent: 14,
  hardwareAcceleration: true,
  keepScreenOn: true,
  enableOfflineCache: true,
  enableAutoplayAudio: true,
  allowExternalLinksInBrowser: true,
  includeGithubActions: true,
  signingAlias: 'sundrift-release',
};

export function derivePackageIdFromUrl(rawUrl: string): string {
  try {
    const withProtocol = /^https?:\/\//i.test(rawUrl.trim()) ? rawUrl.trim() : `https://${rawUrl.trim()}`;
    const url = new URL(withProtocol);
    const parts = url.hostname
      .toLowerCase()
      .replace(/^www\./, '')
      .split('.')
      .filter(Boolean)
      .reverse()
      .map((seg) => seg.replace(/[^a-z0-9_]/g, ''))
      .map((seg) => (/^[0-9]/.test(seg) ? `app_${seg}` : seg))
      .filter(Boolean);
    if (parts.length >= 2) {
      return parts.join('.');
    }
    return `com.apkforge.${parts[0] || 'webapp'}`;
  } catch {
    return 'com.apkforge.webapp';
  }
}

export function isValidAndroidPackageId(pkg: string): boolean {
  return /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/.test(pkg.trim());
}

export function sanitizeXmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, "\\'");
}
