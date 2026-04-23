'use client';

import { useRef, useState, useEffect, useCallback } from 'react';
import { VideoClip } from '@/lib/types';

interface VideoPlayerProps {
  clip: VideoClip | null;
  currentTime: number;
  isPlaying: boolean;
  onTimeUpdate: (time: number) => void;
  onPlayStateChange: (playing: boolean) => void;
  filteredUrl?: string;
}

export default function VideoPlayer({
  clip,
  currentTime,
  isPlaying,
  onTimeUpdate,
  onPlayStateChange,
  filteredUrl,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!videoRef.current || !clip) return;

    const video = videoRef.current;
    const url = filteredUrl || URL.createObjectURL(clip.file);
    
    if (video.src !== url) {
      video.src = url;
    }

    return () => {
      if (!filteredUrl && video.src) {
        URL.revokeObjectURL(video.src);
      }
    };
  }, [clip, filteredUrl]);

  useEffect(() => {
    if (!videoRef.current) return;

    const video = videoRef.current;
    
    if (isPlaying && video.paused) {
      video.play().catch(console.error);
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!videoRef.current) return;
    
    const video = videoRef.current;
    if (Math.abs(video.currentTime - currentTime) > 0.1) {
      video.currentTime = currentTime;
    }
  }, [currentTime]);

  const handleTimeUpdate = useCallback(() => {
    if (!videoRef.current) return;
    onTimeUpdate(videoRef.current.currentTime);
  }, [onTimeUpdate]);

  const handlePlay = useCallback(() => {
    onPlayStateChange(true);
  }, [onPlayStateChange]);

  const handlePause = useCallback(() => {
    onPlayStateChange(false);
  }, [onPlayStateChange]);

  const handleLoadedMetadata = useCallback(() => {
    if (!videoRef.current) return;
    setDuration(videoRef.current.duration);
  }, []);

  const handleProgressClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current || duration === 0) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const percent = (e.clientX - rect.left) / rect.width;
    const newTime = percent * duration;
    
    videoRef.current.currentTime = newTime;
    onTimeUpdate(newTime);
  }, [duration, onTimeUpdate]);

  const formatTime = (time: number): string => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    const milliseconds = Math.floor((time % 1) * 100);
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${milliseconds.toString().padStart(2, '0')}`;
  };

  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      videoRef.current.muted = false;
      setIsMuted(false);
    }
  }, []);

  const toggleMute = useCallback(() => {
    if (!videoRef.current) return;
    const newMuted = !isMuted;
    videoRef.current.muted = newMuted;
    setIsMuted(newMuted);
  }, [isMuted]);

  if (!clip) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-theme-card rounded-xl border border-theme-border">
        <div className="w-20 h-20 flex items-center justify-center rounded-full bg-theme-muted mb-4">
          <svg 
            className="w-10 h-10 text-theme-muted-foreground" 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" 
            />
          </svg>
        </div>
        <p className="text-theme-muted-foreground text-lg">请上传或选择视频</p>
        <p className="text-theme-muted-foreground/60 text-sm mt-2">支持 MP4, WebM, MOV 等格式</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-theme-card rounded-xl border border-theme-border overflow-hidden">
      <div className="flex-1 relative flex items-center justify-center bg-black">
        <video
          ref={videoRef}
          className="max-w-full max-h-full object-contain"
          onTimeUpdate={handleTimeUpdate}
          onPlay={handlePlay}
          onPause={handlePause}
          onLoadedMetadata={handleLoadedMetadata}
          muted={isMuted}
          playsInline
        />
        
        {clip.filter && (
          <div className="absolute top-4 right-4 bg-theme-primary/80 text-theme-primary-foreground px-3 py-1 rounded-full text-sm">
            滤镜: {clip.filter}
          </div>
        )}
      </div>

      <div className="p-4 bg-theme-muted/50">
        <div className="flex items-center gap-3">
          <button
            onClick={() => onPlayStateChange(!isPlaying)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-theme-primary hover:bg-theme-primary-hover transition-colors"
          >
            {isPlaying ? (
              <svg className="w-5 h-5 text-theme-primary-foreground" fill="currentColor" viewBox="0 0 24 24">
                <path d="M6 4h4v16H6zM14 4h4v16h-4z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 text-theme-primary-foreground ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            )}
          </button>

          <div className="flex-1">
            <div
              className="h-2 bg-theme-muted rounded-full cursor-pointer relative"
              onClick={handleProgressClick}
            >
              <div
                className="h-full bg-theme-primary rounded-full transition-all duration-100"
                style={{ width: duration > 0 ? `${(currentTime / duration) * 100}%` : '0%' }}
              />
              <div
                className="absolute top-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full shadow-md transition-all duration-100"
                style={{ left: duration > 0 ? `calc(${(currentTime / duration) * 100}% - 8px)` : '0px' }}
              />
            </div>
          </div>

          <div className="text-sm text-theme-muted-foreground font-mono min-w-[120px] text-center">
            {formatTime(currentTime)} / {formatTime(duration)}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-theme-card-hover transition-colors"
            >
              {isMuted || volume === 0 ? (
                <svg className="w-5 h-5 text-theme-muted-foreground" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-theme-muted-foreground" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                </svg>
              )}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              className="w-20 h-1 bg-theme-muted rounded-lg appearance-none cursor-pointer accent-theme-primary"
            />
          </div>
        </div>

        <div className="mt-3 text-sm text-theme-muted-foreground">
          <span className="font-medium text-theme-foreground">{clip.fileName}</span>
          <span className="mx-2">•</span>
          <span>{clip.width} × {clip.height}</span>
          <span className="mx-2">•</span>
          <span>{clip.duration.toFixed(2)}s</span>
        </div>
      </div>
    </div>
  );
}
