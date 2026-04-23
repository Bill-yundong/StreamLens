export interface VideoClip {
  id: string;
  file: File;
  fileName: string;
  duration: number;
  startTime: number;
  endTime: number;
  trimStartTime: number;
  trimEndTime: number;
  width: number;
  height: number;
  filter: string | null;
  trackIndex: number;
  position: number;
}

export interface Track {
  id: string;
  name: string;
  type: 'video' | 'audio';
  clips: VideoClip[];
  muted: boolean;
  visible: boolean;
}

export interface Filter {
  id: string;
  name: string;
  displayName: string;
  category: 'color' | 'effect' | 'stylize';
  icon: string;
}

export interface VideoInfo {
  duration: number;
  width: number;
  height: number;
}

export type ExportFormat = 'mp4' | 'webm' | 'gif';
