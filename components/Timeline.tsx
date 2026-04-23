'use client';

import { useRef, useState, useEffect } from 'react';
import { VideoClip, Track } from '@/lib/types';

interface TimelineProps {
  tracks: Track[];
  selectedClipId: string | null;
  currentTime: number;
  totalDuration: number;
  onSelectClip: (clipId: string) => void;
  onTimeChange: (time: number) => void;
  onClipUpdate: (clipId: string, updates: Partial<VideoClip>) => void;
}

export default function Timeline({
  tracks,
  selectedClipId,
  currentTime,
  totalDuration,
  onSelectClip,
  onTimeChange,
  onClipUpdate,
}: TimelineProps) {
  const timelineRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragInfo, setDragInfo] = useState<{
    clipId: string;
    type: 'move' | 'trim-start' | 'trim-end';
    startX: number;
    originalPosition: number;
    originalTrimStart: number;
    originalTrimEnd: number;
  } | null>(null);

  const pixelsPerSecond = 50;

  const handleTimelineClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!timelineRef.current) return;
    const rect = timelineRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const time = x / pixelsPerSecond;
    onTimeChange(Math.max(0, Math.min(time, totalDuration)));
  };

  const handleClipMouseDown = (
    e: React.MouseEvent,
    clip: VideoClip,
    type: 'move' | 'trim-start' | 'trim-end'
  ) => {
    e.stopPropagation();
    onSelectClip(clip.id);
    setIsDragging(true);
    setDragInfo({
      clipId: clip.id,
      type,
      startX: e.clientX,
      originalPosition: clip.position,
      originalTrimStart: clip.trimStartTime,
      originalTrimEnd: clip.trimEndTime,
    });
  };

  useEffect(() => {
    if (!isDragging || !dragInfo) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - dragInfo.startX;
      const deltaTime = deltaX / pixelsPerSecond;

      const clip = tracks
        .flatMap((t) => t.clips)
        .find((c) => c.id === dragInfo.clipId);

      if (!clip) return;

      switch (dragInfo.type) {
        case 'move': {
          const newPosition = Math.max(0, dragInfo.originalPosition + deltaTime);
          onClipUpdate(clip.id, { position: newPosition });
          break;
        }
        case 'trim-start': {
          const newTrimStart = Math.max(
            0,
            Math.min(
              dragInfo.originalTrimStart + deltaTime,
              clip.trimEndTime - 0.1
            )
          );
          const positionDelta = newTrimStart - dragInfo.originalTrimStart;
          onClipUpdate(clip.id, {
            trimStartTime: newTrimStart,
            position: dragInfo.originalPosition + positionDelta,
          });
          break;
        }
        case 'trim-end': {
          const newTrimEnd = Math.max(
            clip.trimStartTime + 0.1,
            Math.min(dragInfo.originalTrimEnd + deltaTime, clip.duration)
          );
          onClipUpdate(clip.id, { trimEndTime: newTrimEnd });
          break;
        }
      }
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      setDragInfo(null);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragInfo, tracks, onClipUpdate]);

  const formatTime = (time: number): string => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const renderTimeMarkers = () => {
    const markers = [];
    const duration = Math.max(totalDuration, 10);
    const interval = duration > 60 ? 10 : 5;
    
    for (let time = 0; time <= duration; time += interval) {
      markers.push(
        <div
          key={time}
          className="absolute top-0 h-full flex flex-col items-center pointer-events-none"
          style={{ left: `${time * pixelsPerSecond}px` }}
        >
          <div className="w-px h-2 bg-theme-muted-foreground" />
          <span className="text-xs text-theme-muted-foreground mt-1">{formatTime(time)}</span>
        </div>
      );
    }
    return markers;
  };

  return (
    <div className="bg-theme-card rounded-xl border border-theme-border overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 bg-theme-muted/50 border-b border-theme-border">
        <h3 className="text-sm font-medium text-theme-foreground">时间轴</h3>
        <div className="text-xs text-theme-muted-foreground">
          总时长: {formatTime(totalDuration)}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div
          ref={timelineRef}
          className="relative min-h-48"
          style={{ minWidth: `${Math.max(totalDuration * pixelsPerSecond + 100, 800)}px` }}
          onClick={handleTimelineClick}
        >
          <div className="absolute top-0 left-0 right-0 h-8 border-b border-theme-border">
            {renderTimeMarkers()}
          </div>

          <div
            className="absolute top-0 bottom-0 w-0.5 bg-theme-destructive z-20 pointer-events-none"
            style={{ left: `${currentTime * pixelsPerSecond}px` }}
          >
            <div className="absolute -top-0.5 -left-1.5 w-3 h-3 bg-theme-destructive rounded-full" />
          </div>

          {tracks.map((track, trackIndex) => (
            <div
              key={track.id}
              className="relative h-24 border-b border-theme-border"
              style={{ top: `${trackIndex * 96 + 32}px` }}
            >
              <div className="absolute left-0 top-0 bottom-0 w-24 bg-theme-muted/50 border-r border-theme-border flex items-center px-2">
                <span className="text-xs text-theme-muted-foreground font-medium truncate">
                  {track.name}
                </span>
              </div>

              <div className="absolute left-24 top-2 bottom-2 right-2">
                {track.clips.map((clip) => {
                  const clipDuration = clip.trimEndTime - clip.trimStartTime;
                  const isSelected = clip.id === selectedClipId;

                  return (
                    <div
                      key={clip.id}
                      className={`
                        absolute top-0 bottom-0 rounded-lg cursor-pointer
                        transition-all duration-150 flex items-center
                        ${isSelected 
                          ? 'bg-theme-primary ring-2 ring-theme-primary/50' 
                          : 'bg-theme-muted hover:bg-theme-card-hover'
                        }
                      `}
                      style={{
                        left: `${clip.position * pixelsPerSecond}px`,
                        width: `${clipDuration * pixelsPerSecond}px`,
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectClip(clip.id);
                      }}
                      onMouseDown={(e) => handleClipMouseDown(e, clip, 'move')}
                    >
                      <div
                        className="absolute left-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-theme-primary/50 rounded-l-lg"
                        onMouseDown={(e) => handleClipMouseDown(e, clip, 'trim-start')}
                      />

                      <div className="flex-1 px-3 overflow-hidden">
                        <p className="text-xs font-medium text-theme-foreground truncate">
                          {clip.fileName}
                        </p>
                        {clip.filter && (
                          <p className="text-xs text-theme-primary-foreground/80 truncate">
                            滤镜: {clip.filter}
                          </p>
                        )}
                      </div>

                      <div
                        className="absolute right-0 top-0 bottom-0 w-2 cursor-ew-resize hover:bg-theme-primary/50 rounded-r-lg"
                        onMouseDown={(e) => handleClipMouseDown(e, clip, 'trim-end')}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
