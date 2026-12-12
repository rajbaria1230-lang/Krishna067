import type {GeneratedMipmapAsset} from '../types/apk';

interface MipmapSpec {
  density: GeneratedMipmapAsset['density'];
  size: number;
  zipPath: string;
}

export const ANDROID_MIPMAP_SPECS: MipmapSpec[] = [
  {density: 'mdpi', size: 48, zipPath: 'app/src/main/res/mipmap-mdpi/ic_launcher.png'},
  {density: 'hdpi', size: 72, zipPath: 'app/src/main/res/mipmap-hdpi/ic_launcher.png'},
  {density: 'xhdpi', size: 96, zipPath: 'app/src/main/res/mipmap-xhdpi/ic_launcher.png'},
  {density: 'xxhdpi', size: 144, zipPath: 'app/src/main/res/mipmap-xxhdpi/ic_launcher.png'},
  {density: 'xxxhdpi', size: 192, zipPath: 'app/src/main/res/mipmap-xxxhdpi/ic_launcher.png'},
  {density: 'playstore', size: 512, zipPath: 'store-assets/play-store-icon-512x512.png'},
];

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Unable to render icon image source.'));
    img.src = src;
  });
}

function renderIconCanvas(
  img: HTMLImageElement,
  size: number,
  bgColor: string,
  paddingPercent: number,
  circular: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  ctx.save();
  if (circular) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  }

  ctx.fillStyle = bgColor || '#141c17';
  ctx.fillRect(0, 0, size, size);

  const clampedPad = Math.max(0, Math.min(30, paddingPercent)) / 100;
  const inset = size * clampedPad;
  const drawSize = size - inset * 2;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, inset, inset, drawSize, drawSize);
  ctx.restore();

  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG icon.'));
    }, 'image/png');
  });
}

export async function generateAndroidMipmaps(
  iconDataUrl: string,
  backgroundColor: string,
  paddingPercent: number
): Promise<{
  standard: GeneratedMipmapAsset[];
  round: GeneratedMipmapAsset[];
}> {
  const img = await loadImage(iconDataUrl);

  const standard: GeneratedMipmapAsset[] = [];
  const round: GeneratedMipmapAsset[] = [];

  for (const spec of ANDROID_MIPMAP_SPECS) {
    const sqCanvas = renderIconCanvas(img, spec.size, backgroundColor, paddingPercent, false);
    const sqBlob = await canvasToBlob(sqCanvas);
    standard.push({
      density: spec.density,
      size: spec.size,
      zipPath: spec.zipPath,
      dataUrl: sqCanvas.toDataURL('image/png'),
      blob: sqBlob,
    });

    if (spec.density !== 'playstore') {
      const rndCanvas = renderIconCanvas(img, spec.size, backgroundColor, paddingPercent, true);
      const rndBlob = await canvasToBlob(rndCanvas);
      round.push({
        density: spec.density,
        size: spec.size,
        zipPath: spec.zipPath.replace('ic_launcher.png', 'ic_launcher_round.png'),
        dataUrl: rndCanvas.toDataURL('image/png'),
        blob: rndBlob,
      });
    }
  }

  return {standard, round};
}
