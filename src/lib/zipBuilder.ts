import JSZip from 'jszip';
import type {ApkConfig} from '../types/apk';
import {generateAndroidProjectFiles} from './androidTemplates';
import {generateAndroidMipmaps} from './iconGenerator';

export async function buildAndroidProjectZip(config: ApkConfig): Promise<{
  blob: Blob;
  filename: string;
  fileCount: number;
}> {
  const zip = new JSZip();
  const textFiles = generateAndroidProjectFiles(config);

  for (const file of textFiles) {
    const isExecutable = file.path.endsWith('.sh');
    zip.file(file.path, file.content, isExecutable ? {unixPermissions: '755'} : undefined);
  }

  let iconCount = 0;
  if (config.iconDataUrl) {
    try {
      const {standard, round} = await generateAndroidMipmaps(
        config.iconDataUrl,
        config.themeColor,
        config.iconPaddingPercent
      );

      for (const asset of standard) {
        const targetPath =
          config.target === 'webview-gradle'
            ? asset.zipPath
            : `assets/android-icons/${asset.density}-${asset.size}x${asset.size}.png`;
        zip.file(targetPath, asset.blob);
        iconCount += 1;
      }

      if (config.target === 'webview-gradle') {
        for (const asset of round) {
          zip.file(asset.zipPath, asset.blob);
          iconCount += 1;
        }
      }
    } catch {
      // Continue building text project files if custom icon fails canvas export
    }
  }

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: {level: 6},
  });

  const slug =
    (config.shortName || config.appName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'android-app';

  const targetSuffix =
    config.target === 'webview-gradle'
      ? 'android-apk-project'
      : config.target === 'twa-bubblewrap'
        ? 'twa-apk-project'
        : 'capacitor-apk-project';

  return {
    blob,
    filename: `${slug}-${targetSuffix}-v${config.versionName}.zip`,
    fileCount: textFiles.length + iconCount,
  };
}
