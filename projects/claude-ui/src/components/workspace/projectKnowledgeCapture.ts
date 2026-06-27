import type { WorkspaceProjectKnowledgeCreateInput } from '../../types/workspace/inputs';

export async function captureDisplayScreenshot() {
  if (!navigator.mediaDevices?.getDisplayMedia) {
    throw new Error('screen capture is not available');
  }

  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
  try {
    const video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    await waitForVideoFrame(video);

    const width = Math.max(1, video.videoWidth || window.innerWidth);
    const height = Math.max(1, video.videoHeight || window.innerHeight);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');
    if (!context) throw new Error('screen capture canvas is not available');
    context.drawImage(video, 0, 0, width, height);

    const blob = await canvasToPngBlob(canvas);
    return new File([blob], `Claude screenshot ${timestampForScreenshotName()}.png`, {
      type: 'image/png',
      lastModified: Date.now(),
    });
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

export function screenshotCaptureErrorMessage(error: unknown) {
  if (error instanceof DOMException && (error.name === 'NotAllowedError' || error.name === 'AbortError')) {
    return 'Screenshot capture was canceled';
  }
  if (error instanceof Error && error.message) return error.message;
  return 'Screenshot capture failed';
}

export async function projectKnowledgeInputFromFile(file: File): Promise<WorkspaceProjectKnowledgeCreateInput> {
  const base = {
    title: file.name || 'Uploaded project file',
    sourceType: 'file' as const,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
  };

  if (isTextLikeFile(file)) {
    return {
      ...base,
      sourceType: 'text',
      contentText: await file.text(),
    };
  }

  return {
    ...base,
    contentBase64: await readFileAsBase64(file),
  };
}

function waitForVideoFrame(video: HTMLVideoElement) {
  if (video.videoWidth && video.videoHeight) return Promise.resolve();

  return new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error('screen capture did not produce a frame'));
    }, 3000);
    const cleanup = () => {
      window.clearTimeout(timeout);
      video.removeEventListener('loadedmetadata', onReady);
      video.removeEventListener('loadeddata', onReady);
      video.removeEventListener('error', onError);
    };
    const onReady = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('screen capture video failed'));
    };

    video.addEventListener('loadedmetadata', onReady);
    video.addEventListener('loadeddata', onReady);
    video.addEventListener('error', onError);
  });
}

function canvasToPngBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('screen capture image encoding failed'));
    }, 'image/png');
  });
}

function timestampForScreenshotName() {
  const date = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}.${pad(date.getMinutes())}.${pad(date.getSeconds())}`;
}

function isTextLikeFile(file: File) {
  const mimeType = file.type.toLowerCase();
  if (mimeType.startsWith('text/')) return true;
  if (['application/json', 'application/xml', 'image/svg+xml'].includes(mimeType)) return true;
  return /\.(csv|json|log|md|mdx|txt|xml|yaml|yml)$/i.test(file.name);
}

function readFileAsBase64(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      resolve(result.includes(',') ? result.split(',')[1] : result);
    });
    reader.addEventListener('error', () => reject(reader.error ?? new Error('File read failed.')));
    reader.readAsDataURL(file);
  });
}
