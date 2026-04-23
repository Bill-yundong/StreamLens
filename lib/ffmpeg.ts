import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;
let isLoading = false;

export const getFFmpeg = async (): Promise<FFmpeg> => {
  if (ffmpegInstance) {
    return ffmpegInstance;
  }

  if (isLoading) {
    return new Promise((resolve) => {
      const checkInstance = setInterval(() => {
        if (ffmpegInstance) {
          clearInterval(checkInstance);
          resolve(ffmpegInstance);
        }
      }, 100);
    });
  }

  isLoading = true;
  const ffmpeg = new FFmpeg();

  const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';

  ffmpeg.on('progress', ({ progress }) => {
    console.log(`FFmpeg progress: ${progress}`);
  });

  ffmpeg.on('log', ({ message }) => {
    console.log(`FFmpeg log: ${message}`);
  });

  try {
    await ffmpeg.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });
    ffmpegInstance = ffmpeg;
    isLoading = false;
    return ffmpeg;
  } catch (error) {
    isLoading = false;
    throw error;
  }
};

export const loadVideo = async (file: File): Promise<string> => {
  const ffmpeg = await getFFmpeg();
  const data = await fetchFile(file);
  await ffmpeg.writeFile('input.mp4', data);
  return 'input.mp4';
};

export const getVideoInfo = async (file: File): Promise<{
  duration: number;
  width: number;
  height: number;
}> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.onloadedmetadata = () => {
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
      });
    };
    video.onerror = reject;
    video.src = URL.createObjectURL(file);
  });
};

export const trimVideo = async (
  inputName: string,
  startTime: number,
  duration: number
): Promise<Uint8Array> => {
  const ffmpeg = await getFFmpeg();
  
  await ffmpeg.exec([
    '-i',
    inputName,
    '-ss',
    startTime.toString(),
    '-t',
    duration.toString(),
    '-c:v',
    'copy',
    '-c:a',
    'copy',
    'output.mp4',
  ]);

  const data = await ffmpeg.readFile('output.mp4');
  await ffmpeg.deleteFile('output.mp4');
  
  return data as Uint8Array;
};

export const applyFilter = async (
  inputName: string,
  filter: string
): Promise<Uint8Array> => {
  const ffmpeg = await getFFmpeg();
  
  let filterArgs: string[] = [];
  
  switch (filter) {
    case 'grayscale':
      filterArgs = ['-vf', 'colorchannelmixer=.3:.4:.3:0:.3:.4:.3:0:.3:.4:.3'];
      break;
    case 'sepia':
      filterArgs = ['-vf', 'colorchannelmixer=.393:.769:.189:0:.349:.686:.168:0:.272:.534:.131'];
      break;
    case 'brightness':
      filterArgs = ['-vf', 'eq=brightness=0.3'];
      break;
    case 'contrast':
      filterArgs = ['-vf', 'eq=contrast=1.5'];
      break;
    case 'blur':
      filterArgs = ['-vf', 'boxblur=5:1'];
      break;
    case 'sharpen':
      filterArgs = ['-vf', 'unsharp=5:5:1.5:5:5:0.5'];
      break;
    case 'vintage':
      filterArgs = ['-vf', 'curves=vintage'];
      break;
    case 'cold':
      filterArgs = ['-vf', 'colorbalance=rs=-0.2:gs=-0.1:bs=0.3'];
      break;
    case 'warm':
      filterArgs = ['-vf', 'colorbalance=rs=0.3:gs=0.1:bs=-0.2'];
      break;
    default:
      filterArgs = [];
  }

  const command = ['-i', inputName, ...filterArgs, '-c:a', 'copy', 'output.mp4'];
  
  await ffmpeg.exec(command);

  const data = await ffmpeg.readFile('output.mp4');
  await ffmpeg.deleteFile('output.mp4');
  
  return data as Uint8Array;
};

export const mergeVideos = async (
  videoFiles: string[],
  transitions: string[] = []
): Promise<Uint8Array> => {
  const ffmpeg = await getFFmpeg();
  
  if (videoFiles.length === 1) {
    const data = await ffmpeg.readFile(videoFiles[0]);
    return data as Uint8Array;
  }

  const fileListContent = videoFiles.map(file => `file '${file}'`).join('\n');
  await ffmpeg.writeFile('filelist.txt', fileListContent);

  await ffmpeg.exec([
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    'filelist.txt',
    '-c:v',
    'copy',
    '-c:a',
    'copy',
    'output.mp4',
  ]);

  const data = await ffmpeg.readFile('output.mp4');
  await ffmpeg.deleteFile('output.mp4');
  await ffmpeg.deleteFile('filelist.txt');
  
  return data as Uint8Array;
};

export const exportVideo = async (
  inputName: string,
  format: 'mp4' | 'webm' | 'gif' = 'mp4'
): Promise<Uint8Array> => {
  const ffmpeg = await getFFmpeg();
  
  let outputExt = 'mp4';
  let extraArgs: string[] = [];
  
  switch (format) {
    case 'webm':
      outputExt = 'webm';
      extraArgs = ['-c:v', 'libvpx-vp9', '-c:a', 'libopus'];
      break;
    case 'gif':
      outputExt = 'gif';
      extraArgs = ['-vf', 'fps=10,scale=320:-1:flags=lanczos', '-c:v', 'gif'];
      break;
    default:
      extraArgs = ['-c:v', 'libx264', '-c:a', 'aac'];
  }

  const outputName = `output.${outputExt}`;
  
  await ffmpeg.exec([
    '-i',
    inputName,
    ...extraArgs,
    outputName,
  ]);

  const data = await ffmpeg.readFile(outputName);
  await ffmpeg.deleteFile(outputName);
  
  return data as Uint8Array;
};

export const cleanup = async (): Promise<void> => {
  if (ffmpegInstance) {
    try {
      const files = await ffmpegInstance.listDir('/');
      for (const file of files) {
        if (!file.isDir) {
          await ffmpegInstance.deleteFile(file.name);
        }
      }
    } catch (e) {
      console.error('Cleanup error:', e);
    }
  }
};
