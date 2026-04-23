'use client';

import { useRef, useState, useCallback } from 'react';
import { VideoClip } from '@/lib/types';
import { getVideoInfo } from '@/lib/ffmpeg';

interface VideoUploaderProps {
  onUpload: (clips: VideoClip[]) => void;
  multiple?: boolean;
}

export default function VideoUploader({ onUpload, multiple = true }: VideoUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    const fileArray = Array.from(files);
    const videoFiles = fileArray.filter(file => 
      file.type.startsWith('video/') || 
      file.name.match(/\.(mp4|webm|mov|avi|mkv|flv|wmv)$/i)
    );

    if (videoFiles.length === 0) {
      alert('请选择视频文件');
      return;
    }

    setUploading(true);

    try {
      const clips: VideoClip[] = [];
      
      for (const file of videoFiles) {
        try {
          const info = await getVideoInfo(file);
          
          const clip: VideoClip = {
            id: `clip_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            file,
            fileName: file.name,
            duration: info.duration,
            startTime: 0,
            endTime: info.duration,
            trimStartTime: 0,
            trimEndTime: info.duration,
            width: info.width,
            height: info.height,
            filter: null,
            trackIndex: 0,
            position: 0,
          };
          
          clips.push(clip);
        } catch (error) {
          console.error(`Error loading video ${file.name}:`, error);
          alert(`无法加载视频 ${file.name}`);
        }
      }

      onUpload(clips);
    } finally {
      setUploading(false);
    }
  }, [onUpload]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(e.target.files);
    }
  }, [handleFiles]);

  return (
    <div
      onClick={handleClick}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
        transition-all duration-200
        ${isDragging 
          ? 'border-theme-primary bg-theme-primary/10' 
          : 'border-theme-border bg-theme-card/50 hover:border-theme-primary hover:bg-theme-card'
        }
      `}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*,.mp4,.webm,.mov,.avi,.mkv,.flv,.wmv"
        multiple={multiple}
        onChange={handleInputChange}
        className="hidden"
      />
      
      {uploading ? (
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-4 border-theme-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-theme-muted-foreground">正在加载视频...</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 flex items-center justify-center rounded-full bg-theme-muted">
            <svg 
              className="w-8 h-8 text-theme-primary" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" 
              />
            </svg>
          </div>
          <div>
            <p className="text-lg font-medium text-theme-foreground">
              拖放视频文件到这里
            </p>
            <p className="text-sm text-theme-muted-foreground mt-1">
              或点击选择文件（支持 MP4, WebM, MOV 等格式）
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
