import type {ApkConfig, GeneratedFileEntry} from '../types/apk';
import {sanitizeXmlText} from './defaults';

function getAndroidOrientationAttr(orientation: ApkConfig['orientation']): string {
  switch (orientation) {
    case 'landscape':
      return 'sensorLandscape';
    case 'portrait':
      return 'portrait';
    default:
      return 'unspecified';
  }
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return 'sundrift.ai.studio';
  }
}

function getSlug(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'android-app';
}

function buildWebViewGradleFiles(config: ApkConfig): GeneratedFileEntry[] {
  const pkgPath = config.packageId.replace(/\./g, '/');
  const host = getHostname(config.sourceUrl);
  const orientationAttr = getAndroidOrientationAttr(config.orientation);
  const slug = getSlug(config.shortName || config.appName);
  const escapedName = sanitizeXmlText(config.appName);
  const escapedUrl = config.sourceUrl.replace(/"/g, '\\"');
  const escapedHost = host.replace(/"/g, '\\"');

  const files: GeneratedFileEntry[] = [
    {
      path: 'settings.gradle.kts',
      language: 'gradle',
      summary: 'Root Gradle project configuration and repository setup',
      content: `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "${slug}"
include(":app")
`,
    },
    {
      path: 'build.gradle.kts',
      language: 'gradle',
      summary: 'Top-level Gradle plugins (AGP 8.7.2 & Kotlin 2.0.21)',
      content: `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
}
`,
    },
    {
      path: 'gradle.properties',
      language: 'properties',
      summary: 'Gradle JVM heap, AndroidX, and build caching flags',
      content: `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`,
    },
    {
      path: 'gradle/wrapper/gradle-wrapper.properties',
      language: 'properties',
      summary: 'Pinned Gradle 8.9 distribution for Android Studio and CI',
      content: `distributionBase=GRADLE_USER_HOME
distributionPath=wrapper/dists
distributionUrl=https\\://services.gradle.org/distributions/gradle-8.9-bin.zip
networkTimeout=10000
validateDistributionUrl=true
zipStoreBase=GRADLE_USER_HOME
zipStorePath=wrapper/dists
`,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'gradle',
      summary: 'Android application ID, SDK targets, signing config, and APK naming',
      content: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "${config.packageId}"
    compileSdk = ${config.targetSdk}

    defaultConfig {
        applicationId = "${config.packageId}"
        minSdk = ${config.minSdk}
        targetSdk = ${config.targetSdk}
        versionCode = ${config.versionCode}
        versionName = "${config.versionName}"

        buildConfigField("String", "APP_START_URL", "\\"${escapedUrl}\\"")
        buildConfigField("String", "APP_ALLOWED_HOST", "\\"${escapedHost}\\"")
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isDebuggable = true
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("com.google.android.material:material:1.12.0")
}
`,
    },
    {
      path: 'app/proguard-rules.pro',
      language: 'properties',
      summary: 'ProGuard keep rules for WebView JavaScript interfaces',
      content: `-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes *Annotation*
`,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      summary: 'App permissions, orientation lock, hardware acceleration, and launcher activity',
      content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />

    <application
        android:allowBackup="true"
        android:hardwareAccelerated="${config.hardwareAcceleration}"
        android:icon="@mipmap/ic_launcher"
        android:roundIcon="@mipmap/ic_launcher_round"
        android:label="@string/app_name"
        android:networkSecurityConfig="@xml/network_security_config"
        android:supportsRtl="true"
        android:theme="@style/Theme.App.Main"
        android:usesCleartextTraffic="false">

        <activity
            android:name=".MainActivity"
            android:configChanges="orientation|screenSize|screenLayout|keyboardHidden|smallestScreenSize|uiMode"
            android:exported="true"
            android:hardwareAccelerated="${config.hardwareAcceleration}"
            android:launchMode="singleTask"
            android:screenOrientation="${orientationAttr}">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
`,
    },
    {
      path: `app/src/main/java/${pkgPath}/MainActivity.kt`,
      language: 'kotlin',
      summary: 'Fullscreen WebView container with WebGL, offline cache, audio autoplay, and back handling',
      content: `package ${config.packageId}

import android.annotation.SuppressLint
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private var hasLoadError = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        ${config.keepScreenOn ? 'window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)' : '// Screen wake lock disabled by configuration'}
        configureSystemBars()

        webView = WebView(this).apply {
            setBackgroundColor(Color.parseColor("${config.backgroundColor}"))
            ${config.hardwareAcceleration ? 'setLayerType(View.LAYER_TYPE_HARDWARE, null)' : ''}
            overScrollMode = View.OVER_SCROLL_NEVER
        }
        setContentView(webView)

        val settings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.mediaPlaybackRequiresUserGesture = ${!config.enableAutoplayAudio}
        settings.useWideViewPort = true
        settings.loadWithOverviewMode = true
        settings.builtInZoomControls = false
        settings.displayZoomControls = false
        settings.setSupportZoom(false)
        settings.allowFileAccess = true
        settings.allowContentAccess = true
        settings.javaScriptCanOpenWindowsAutomatically = true
        settings.mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
        settings.cacheMode = ${
          config.enableOfflineCache
            ? 'if (isNetworkAvailable()) WebSettings.LOAD_DEFAULT else WebSettings.LOAD_CACHE_ELSE_NETWORK'
            : 'WebSettings.LOAD_DEFAULT'
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, true)
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val targetUri = request?.url ?: return false
                val targetHost = targetUri.host ?: return false
                val allowedHost = BuildConfig.APP_ALLOWED_HOST
                val isSameDomain = targetHost.equals(allowedHost, ignoreCase = true) ||
                    targetHost.endsWith(".$allowedHost", ignoreCase = true)

                if (isSameDomain) {
                    return false
                }
                ${
                  config.allowExternalLinksInBrowser
                    ? `return try {
                    startActivity(Intent(Intent.ACTION_VIEW, targetUri))
                    true
                } catch (_: Exception) {
                    false
                }`
                    : 'return false'
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                if (request?.isForMainFrame == true) {
                    hasLoadError = true
                    renderOfflineFallback(view)
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                if (!hasLoadError) {
                    configureSystemBars()
                }
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    finish()
                }
            }
        })

        if (savedInstanceState != null) {
            webView.restoreState(savedInstanceState)
        } else {
            webView.loadUrl(BuildConfig.APP_START_URL)
        }
    }

    private fun configureSystemBars() {
        WindowCompat.setDecorFitsSystemWindows(window, ${config.displayMode !== 'fullscreen'})
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            window.attributes.layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES
        }
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        ${
          config.displayMode === 'fullscreen'
            ? `controller.hide(WindowInsetsCompat.Type.systemBars())
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE`
            : `window.statusBarColor = Color.parseColor("${config.themeColor}")
        window.navigationBarColor = Color.parseColor("${config.backgroundColor}")`
        }
    }

    private fun isNetworkAvailable(): Boolean {
        val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = cm.activeNetwork ?: return false
        val caps = cm.getNetworkCapabilities(network) ?: return false
        return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
    }

    private fun renderOfflineFallback(view: WebView?) {
        val html = """
            <!doctype html>
            <html>
              <head>
                <meta name="viewport" content="width=device-width,initial-scale=1"/>
                <style>
                  body {
                    margin: 0; min-height: 100vh; display: flex; flex-direction: column;
                    align-items: center; justify-content: center; text-align: center;
                    background: ${config.backgroundColor}; color: #f5f0e1;
                    font-family: system-ui, -apple-system, sans-serif; padding: 24px;
                  }
                  h1 { font-size: 22px; margin: 0 0 8px; }
                  p { opacity: 0.78; max-width: 340px; line-height: 1.5; margin: 0 0 20px; font-size: 14px; }
                  button {
                    background: #e5a94c; color: #141c17; border: 0; border-radius: 8px;
                    padding: 12px 22px; font-weight: 700; font-size: 14px;
                  }
                </style>
              </head>
              <body>
                <h1>${escapedName} needs a connection</h1>
                <p>Connect to the internet once to cache the game assets, then you can launch offline anytime.</p>
                <button onclick="location.href='${escapedUrl}'">Retry Connection</button>
              </body>
            </html>
        """.trimIndent()
        view?.loadDataWithBaseURL(null, html, "text/html", "UTF-8", null)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            configureSystemBars()
        }
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        webView.saveState(outState)
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onPause() {
        webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        webView.destroy()
        super.onDestroy()
    }
}
`,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      summary: 'Android launcher label string resource',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">${escapedName}</string>
</resources>
`,
    },
    {
      path: 'app/src/main/res/values/colors.xml',
      language: 'xml',
      summary: 'Splash, status bar, and adaptive icon background colors',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="app_theme_color">${config.themeColor}</color>
    <color name="app_background_color">${config.backgroundColor}</color>
    <color name="ic_launcher_background">${config.themeColor}</color>
</resources>
`,
    },
    {
      path: 'app/src/main/res/values/themes.xml',
      language: 'xml',
      summary: 'NoActionBar fullscreen window theme matched to background color',
      content: `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="Theme.App.Main" parent="Theme.MaterialComponents.DayNight.NoActionBar">
        <item name="android:windowBackground">@color/app_background_color</item>
        <item name="android:statusBarColor">@color/app_theme_color</item>
        <item name="android:navigationBarColor">@color/app_background_color</item>
        <item name="android:windowFullscreen">${config.displayMode === 'fullscreen'}</item>
    </style>
</resources>
`,
    },
    {
      path: 'app/src/main/res/xml/network_security_config.xml',
      language: 'xml',
      summary: 'Enforces HTTPS-only secure connections for Play Store compliance',
      content: `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
    <base-config cleartextTrafficPermitted="false" />
</network-security-config>
`,
    },
    {
      path: 'build-apk.sh',
      language: 'bash',
      summary: 'One-command local debug APK build script (macOS / Linux)',
      content: `#!/usr/bin/env bash
set -euo pipefail

echo "Building ${config.appName} Android APK..."
if [ -x "./gradlew" ]; then
  ./gradlew assembleDebug
else
  gradle assembleDebug
fi

echo ""
echo "APK built successfully:"
echo "  app/build/outputs/apk/debug/app-debug.apk"
`,
    },
  ];

  if (config.includeGithubActions) {
    files.push({
      path: '.github/workflows/build-apk.yml',
      language: 'yaml',
      summary: 'Cloud APK builder on GitHub Actions — produces downloadable .apk with zero local Android SDK',
      content: `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'

      - name: Set up Gradle 8.9
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Build Debug APK
        run: gradle assembleDebug --stacktrace

      - name: Upload ${slug}-debug.apk Artifact
        uses: actions/upload-artifact@v4
        with:
          name: ${slug}-debug-apk
          path: app/build/outputs/apk/debug/app-debug.apk
          if-no-files-found: error
`,
    });
  }

  files.push({
    path: 'README.md',
    language: 'markdown',
    summary: 'Complete instructions to compile and install the APK via GitHub Actions or Android Studio',
    content: `# ${config.appName} — Android APK Project

Generated for **${config.sourceUrl}**
Package ID: \`${config.packageId}\` · Version: \`${config.versionName}\` (${config.versionCode})

## Option 1: Build APK in the Cloud (No Android Studio Required)

1. Create a new repository on GitHub (public or private).
2. Upload all files from this ZIP archive to the repository root.
3. Open the **Actions** tab on GitHub and click **Build Android APK** → **Run workflow** (it also runs automatically on push).
4. Once complete (~2 minutes), download **${slug}-debug-apk** from the Artifacts panel, unzip it, and install \`app-debug.apk\` on your Android phone.

## Option 2: Build Locally in Android Studio

1. Open this folder in **Android Studio** (Koala or newer).
2. Wait for Gradle sync to finish.
3. Click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. Find the compiled APK at \`app/build/outputs/apk/debug/app-debug.apk\`.

## Option 3: Build a Signed Play Store Release APK

\`\`\`bash
keytool -genkey -v -keystore release.keystore -alias ${config.signingAlias} \\
  -keyalg RSA -keysize 2048 -validity 10000
\`\`\`

Then use **Build → Generate Signed Bundle / APK** in Android Studio.
`,
  });

  return files;
}

function buildTwaBubblewrapFiles(config: ApkConfig): GeneratedFileEntry[] {
  const host = getHostname(config.sourceUrl);
  const slug = getSlug(config.shortName || config.appName);
  const manifestUrl = new URL('/manifest.webmanifest', config.sourceUrl).toString();
  const iconUrl = new URL('/pwa-512x512.png', config.sourceUrl).toString();
  const maskableUrl = new URL('/pwa-maskable-512x512.png', config.sourceUrl).toString();

  const files: GeneratedFileEntry[] = [
    {
      path: 'twa-manifest.json',
      language: 'json',
      summary: 'Google Bubblewrap Trusted Web Activity manifest for Chrome-powered APK packaging',
      content: JSON.stringify(
        {
          packageId: config.packageId,
          host,
          name: config.appName,
          launcherName: config.shortName.slice(0, 12),
          display: config.displayMode,
          themeColor: config.themeColor,
          themeColorDark: config.themeColor,
          navigationColor: config.backgroundColor,
          navigationColorDark: config.backgroundColor,
          backgroundColor: config.backgroundColor,
          enableNotifications: false,
          startUrl: '/',
          iconUrl,
          maskableIconUrl: maskableUrl,
          splashScreenFadeOutDuration: 300,
          signingKey: {
            path: './android.keystore',
            alias: config.signingAlias,
          },
          appVersionName: config.versionName,
          appVersionCode: config.versionCode,
          shortcuts: [],
          generatorApp: 'bubblewrap-cli',
          webManifestUrl: manifestUrl,
          fallbackType: 'customtabs',
          orientation: config.orientation === 'sensor' ? 'default' : config.orientation,
          minSdkVersion: config.minSdk,
        },
        null,
        2
      ),
    },
    {
      path: 'well-known/assetlinks.json',
      language: 'json',
      summary: 'Digital Asset Links template to hide the Chrome URL bar in Trusted Web Activity mode',
      content: JSON.stringify(
        [
          {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: {
              namespace: 'android_app',
              package_name: config.packageId,
              sha256_cert_fingerprints: [
                'REPLACE_WITH_YOUR_KEYSTORE_SHA256_FINGERPRINT',
              ],
            },
          },
        ],
        null,
        2
      ),
    },
    {
      path: 'build-twa.sh',
      language: 'bash',
      summary: 'CLI script using @bubblewrap/cli to compile the Trusted Web Activity APK',
      content: `#!/usr/bin/env bash
set -euo pipefail

npm install -g @bubblewrap/cli
bubblewrap update
bubblewrap build

echo "Signed APK created in project root: app-release-signed.apk"
`,
    },
    {
      path: 'README.md',
      language: 'markdown',
      summary: 'Trusted Web Activity (Bubblewrap) build and Digital Asset Links setup guide',
      content: `# ${config.appName} — Trusted Web Activity (TWA) APK

Uses Google's official **Bubblewrap CLI** to wrap **${config.sourceUrl}** as a lightweight (~1.5 MB) Android APK powered by Chrome's WebGL/PWA engine.

## Quick Build

\`\`\`bash
npx @bubblewrap/cli init --manifest="${manifestUrl}"
npx @bubblewrap/cli build
\`\`\`

## Removing the Browser Address Bar

Deploy \`well-known/assetlinks.json\` to \`https://${host}/.well-known/assetlinks.json\` with the SHA-256 fingerprint printed by Bubblewrap during keystore creation.
`,
    },
  ];

  if (config.includeGithubActions) {
    files.push({
      path: '.github/workflows/build-twa-apk.yml',
      language: 'yaml',
      summary: 'Automated Bubblewrap TWA APK workflow for GitHub Actions',
      content: `name: Build TWA APK

on:
  workflow_dispatch:

jobs:
  bubblewrap:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
      - name: Generate ephemeral debug keystore
        run: |
          keytool -genkey -v -keystore android.keystore -alias ${config.signingAlias} \\
            -keyalg RSA -keysize 2048 -validity 10000 \\
            -storepass android -keypass android \\
            -dname "CN=${config.appName}, OU=Mobile, O=APKForge, L=City, ST=State, C=US"
      - name: Build TWA APK with Bubblewrap
        env:
          BUBBLEWRAP_KEYSTORE_PASSWORD: android
          BUBBLEWRAP_KEY_PASSWORD: android
        run: |
          npm install -g @bubblewrap/cli
          bubblewrap update --skipVersionUpgrade
          bubblewrap build
      - uses: actions/upload-artifact@v4
        with:
          name: ${slug}-twa-apk
          path: app-release-signed.apk
`,
    });
  }

  return files;
}

function buildCapacitorFiles(config: ApkConfig): GeneratedFileEntry[] {
  const slug = getSlug(config.shortName || config.appName);
  const files: GeneratedFileEntry[] = [
    {
      path: 'package.json',
      language: 'json',
      summary: 'Capacitor Android wrapper dependencies and build scripts',
      content: JSON.stringify(
        {
          name: slug,
          version: config.versionName,
          private: true,
          scripts: {
            'android:init': 'npx cap add android && npx cap sync android',
            'android:open': 'npx cap open android',
            'android:apk': 'cd android && ./gradlew assembleDebug',
          },
          dependencies: {
            '@capacitor/android': '^7.1.0',
            '@capacitor/core': '^7.1.0',
          },
          devDependencies: {
            '@capacitor/cli': '^7.1.0',
          },
        },
        null,
        2
      ),
    },
    {
      path: 'capacitor.config.ts',
      language: 'typescript',
      summary: 'Capacitor remote server URL, splash background, and Android WebView config',
      content: `import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: '${config.packageId}',
  appName: '${config.appName.replace(/'/g, "\\'")}',
  webDir: 'www',
  server: {
    url: '${config.sourceUrl}',
    cleartext: false,
  },
  android: {
    backgroundColor: '${config.backgroundColor}',
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
`,
    },
    {
      path: 'www/index.html',
      language: 'xml',
      summary: 'Fallback placeholder page for Capacitor asset initialization',
      content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${sanitizeXmlText(config.appName)}</title>
  </head>
  <body style="margin:0;background:${config.backgroundColor};color:#f5f0e1;display:grid;place-items:center;min-height:100vh;font-family:system-ui;">
    <p>Loading ${sanitizeXmlText(config.appName)}...</p>
  </body>
</html>
`,
    },
    {
      path: 'README.md',
      language: 'markdown',
      summary: 'Capacitor CLI workflow to scaffold Android project and compile APK',
      content: `# ${config.appName} — Capacitor Android Wrapper

Wraps **${config.sourceUrl}** inside Capacitor 7 for Android (\`${config.packageId}\`).

## Build APK Locally

\`\`\`bash
npm install
npm run android:init
npm run android:apk
\`\`\`

The compiled APK will be generated at \`android/app/build/outputs/apk/debug/app-debug.apk\`.
`,
    },
  ];

  if (config.includeGithubActions) {
    files.push({
      path: '.github/workflows/build-capacitor-apk.yml',
      language: 'yaml',
      summary: 'GitHub Actions workflow that scaffolds Capacitor Android and builds the APK',
      content: `name: Build Capacitor Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - uses: actions/setup-java@v4
        with:
          distribution: temurin
          java-version: '17'
      - run: npm install
      - run: npx cap add android && npx cap sync android
      - run: cd android && chmod +x gradlew && ./gradlew assembleDebug
      - uses: actions/upload-artifact@v4
        with:
          name: ${slug}-capacitor-apk
          path: android/app/build/outputs/apk/debug/app-debug.apk
`,
    });
  }

  return files;
}

export function generateAndroidProjectFiles(config: ApkConfig): GeneratedFileEntry[] {
  switch (config.target) {
    case 'twa-bubblewrap':
      return buildTwaBubblewrapFiles(config);
    case 'capacitor':
      return buildCapacitorFiles(config);
    case 'webview-gradle':
    default:
      return buildWebViewGradleFiles(config);
  }
}
