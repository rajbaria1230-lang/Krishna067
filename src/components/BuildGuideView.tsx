import React, {useState} from 'react';
import {Check, Copy, Download, ExternalLink, Terminal} from 'lucide-react';
import type {ApkConfig} from '../types/apk';

interface BuildGuideViewProps {
  config: ApkConfig;
  onDownloadZip: () => void;
  exporting: boolean;
}

export const BuildGuideView: React.FC<BuildGuideViewProps> = ({
  config,
  onDownloadZip,
  exporting,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyCommand = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const pwaBuilderUrl = `https://www.pwabuilder.com/reportcard?site=${encodeURIComponent(config.sourceUrl)}`;
  const keytoolCmd = `keytool -genkey -v -keystore ${config.signingAlias}.keystore -alias ${config.signingAlias} -keyalg RSA -keysize 2048 -validity 10000`;
  const gradleCmd =
    config.target === 'capacitor'
      ? 'npm install && npm run android:init && npm run android:apk'
      : config.target === 'twa-bubblewrap'
        ? `npx @bubblewrap/cli init --manifest="${new URL('/manifest.webmanifest', config.sourceUrl).toString()}" && npx @bubblewrap/cli build`
        : './build-apk.sh';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="max-w-2xl">
          <h1 className="text-lg font-semibold tracking-tight text-slate-900">
            Compile & Install {config.appName} as an Android APK
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Web browsers cannot run the Android SDK natively, so APK Forge packages a complete, verified Android project ready to compile into an installable <span className="font-mono text-slate-900">.apk</span> via GitHub Actions in the cloud, PWABuilder, or Android Studio.
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadZip}
          disabled={exporting}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-900 disabled:opacity-60 whitespace-nowrap shrink-0"
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Packaging ZIP...' : 'Download APK Project (.zip)'}
        </button>
      </section>

      {/* Three Actionable Compilation Paths */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Path 1: GitHub Actions Cloud Build */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-emerald-800">
              Path 01 · No Android Studio Required
            </p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">
              Build APK in Cloud (GitHub Actions)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Your exported ZIP includes a ready-to-run workflow (<span className="font-mono">.github/workflows/</span>) that compiles the APK on GitHub’s free Ubuntu + JDK 17 runners in about 2 minutes.
            </p>

            <ol className="mt-4 space-y-2.5 text-xs text-slate-700">
              <li>1. Download the APK Project ZIP from APK Forge and unzip it.</li>
              <li>2. Create a free GitHub repository and upload the project files.</li>
              <li>3. Open the repository’s Actions tab and wait for the workflow to complete.</li>
              <li>4. Download the compiled <span className="font-mono">app-debug.apk</span> artifact and transfer it to your Android phone.</li>
            </ol>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4 text-xs text-slate-500">
            Produces a standalone unsigned/debug APK with zero browser URL bar.
          </div>
        </section>

        {/* Path 2: Instant Online TWA via PWABuilder */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Path 02 · Fastest One-Click Online APK
            </p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">
              Direct TWA APK via PWABuilder
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Because <span className="font-mono text-slate-800">{new URL(config.sourceUrl).hostname}</span> already publishes a valid Web App Manifest and PNG icons, Microsoft’s free PWABuilder service can compile a signed Android APK + AAB package directly in your browser.
            </p>

            <ol className="mt-4 space-y-2.5 text-xs text-slate-700">
              <li>1. Launch PWABuilder with your target URL pre-loaded below.</li>
              <li>2. Click Package for Stores → Android (Google Play / APK).</li>
              <li>3. Confirm package ID <span className="font-mono">{config.packageId}</span> and download the signed <span className="font-mono">.apk</span>.</li>
            </ol>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <a
              href={pwaBuilderUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-900 transition-colors hover:bg-slate-100"
            >
              Open in PWABuilder
              <ExternalLink className="h-3.5 w-3.5 text-slate-500" />
            </a>
          </div>
        </section>

        {/* Path 3: Local Android Studio / CLI */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Path 03 · Local Machine & Play Store
            </p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">
              Android Studio or Gradle CLI
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Open the unzipped folder directly in Android Studio (Koala or newer) for full APK/AAB signing, emulator testing, and Google Play release builds.
            </p>

            <ol className="mt-4 space-y-2.5 text-xs text-slate-700">
              <li>1. Open the unzipped folder in Android Studio.</li>
              <li>2. Wait for Gradle 8.9 to sync AndroidX dependencies.</li>
              <li>3. Choose Build → Build Bundle(s) / APK(s) → Build APK(s).</li>
              <li>4. Or run the local CLI build command below.</li>
            </ol>
          </div>

          <div className="mt-5 border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-900 px-3 py-2 font-mono text-[11px] text-slate-100">
              <span className="truncate">{gradleCmd}</span>
              <button
                type="button"
                onClick={() => copyCommand('gradle', gradleCmd)}
                className="shrink-0 text-slate-300 hover:text-white"
                aria-label="Copy build command"
              >
                {copiedId === 'gradle' ? (
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Release Keystore & Sideloading Notes */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">
            Play Store Signing Keystore & Android Device Sideloading
          </h2>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div>
            <p className="text-xs font-medium text-slate-700">
              Generate a Release Signing Keystore (for Google Play uploads)
            </p>
            <div className="mt-2 flex items-start justify-between gap-3 rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100">
              <code className="break-all leading-relaxed">{keytoolCmd}</code>
              <button
                type="button"
                onClick={() => copyCommand('keytool', keytoolCmd)}
                className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Copy keytool command"
              >
                {copiedId === 'keytool' ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-2 text-xs leading-relaxed text-slate-600">
            <p className="font-medium text-slate-700">Installing the APK on your Android phone</p>
            <p>
              Transfer <span className="font-mono text-slate-900">app-debug.apk</span> to your phone via USB, Google Drive, or direct download from GitHub Actions. Tap the file in your Android Files app and allow <span className="font-medium text-slate-800">Install unknown apps</span> for your browser or file manager when prompted.
            </p>
            <p>
              You can also install <span className="font-mono text-slate-900">{config.sourceUrl}</span> immediately without sideloading by opening it in Chrome on Android and tapping <span className="font-medium text-slate-800">Menu → Install app</span>.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
