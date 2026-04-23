'use client';

import { useState, useCallback, useEffect } from 'react';
import { VideoClip, Track, ExportFormat } from '@/lib/types';
import { useTheme } from '@/context/ThemeContext';
import VideoUploader from '@/components/VideoUploader';
import VideoPlayer from '@/components/VideoPlayer';
import Timeline from '@/components/Timeline';
import FilterPanel from '@/components/FilterPanel';
import ExportPanel from '@/components/ExportPanel';
import ThemeSwitcher from '@/components/ThemeSwitcher';
import { 
  loadVideo, 
  trimVideo, 
  applyFilter, 
  mergeVideos, 
  exportVideo as exportVideoFFmpeg,
  cleanup,
  getVideoInfo 
} from '@/lib/ffmpeg';
import { fetchFile } from '@ffmpeg/util';

export default function Home() {
  const { currentTheme } = useTheme();
  const [clips, setClips] = useState<VideoClip[]>([]);
  const [tracks, setTracks] = useState<Track[]>([
    {
      id: 'track_0',
      name: '视频轨道 1',
      type: 'video',
      clips: [],
      muted: false,
      visible: true,
    },
  ]);
  const [selectedClipId, setSelectedClipId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [filteredVideoUrl, setFilteredVideoUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  const selectedClip = clips.find((c) => c.id === selectedClipId) || null;

  const totalDuration = tracks.reduce((max, track) => {
    const trackEnd = track.clips.reduce((trackMax, clip) => {
      const clipEnd = clip.position + (clip.trimEndTime - clip.trimStartTime);
      return Math.max(trackMax, clipEnd);
    }, 0);
    return Math.max(max, trackEnd);
  }, 0);

  const handleUpload = useCallback((newClips: VideoClip[]) => {
    setClips((prev) => [...prev, ...newClips]);
    
    setTracks((prev) => {
      const newTracks = [...prev];
      const firstTrack = newTracks[0];
      
      let lastPosition = firstTrack.clips.reduce((max, clip) => {
        return Math.max(max, clip.position + (clip.trimEndTime - clip.trimStartTime));
      }, 0);

      const updatedClips = [...firstTrack.clips];
      
      for (const clip of newClips) {
        updatedClips.push({
          ...clip,
          trackIndex: 0,
          position: lastPosition,
        });
        lastPosition += clip.duration;
      }

      newTracks[0] = { ...firstTrack, clips: updatedClips };
      return newTracks;
    });

    if (newClips.length > 0 && !selectedClipId) {
      setSelectedClipId(newClips[0].id);
    }
  }, [selectedClipId]);

  const handleSelectClip = useCallback((clipId: string) => {
    setSelectedClipId(clipId);
    setIsPlaying(false);
    setCurrentTime(0);
    setFilteredVideoUrl(null);
  }, []);

  const handleClipUpdate = useCallback((clipId: string, updates: Partial<VideoClip>) => {
    setClips((prev) => prev.map((c) => c.id === clipId ? { ...c, ...updates } : c));
    
    setTracks((prev) => prev.map((track) => ({
      ...track,
      clips: track.clips.map((c) => c.id === clipId ? { ...c, ...updates } : c),
    })));
  }, []);

  const handleFilterChange = useCallback(async (filter: string | null) => {
    if (!selectedClip) return;

    handleClipUpdate(selectedClip.id, { filter });

    if (filter) {
      setIsLoading(true);
      setLoadingMessage(`应用 ${filter} 滤镜...`);

      try {
        const inputName = `clip_${selectedClip.id}`;
        await loadVideo(selectedClip.file);
        
        const data = await applyFilter('input.mp4', filter);
        const blob = new Blob([data as unknown as ArrayBuffer], { type: 'video/mp4' });
        const url = URL.createObjectURL(blob);
        
        if (filteredVideoUrl) {
          URL.revokeObjectURL(filteredVideoUrl);
        }
        
        setFilteredVideoUrl(url);
      } catch (error) {
        console.error('Filter error:', error);
        alert('应用滤镜失败，请重试');
      } finally {
        setIsLoading(false);
        setLoadingMessage('');
      }
    } else {
      if (filteredVideoUrl) {
        URL.revokeObjectURL(filteredVideoUrl);
        setFilteredVideoUrl(null);
      }
    }
  }, [selectedClip, handleClipUpdate, filteredVideoUrl]);

  const handleExport = useCallback(async (format: ExportFormat) => {
    if (tracks.length === 0 || tracks[0].clips.length === 0) {
      alert('请先添加视频到时间轴');
      return;
    }

    setIsExporting(true);
    setExportProgress(0);

    try {
      const videoClips = tracks[0].clips;
      const processedClips: string[] = [];
      
      const { getFFmpeg } = await import('@/lib/ffmpeg');
      const ffmpeg = await getFFmpeg();

      for (let i = 0; i < videoClips.length; i++) {
        const clip = videoClips[i];
        setExportProgress((i / (videoClips.length + 1)) * 0.5);

        const inputName = `clip_${i}`;
        const data = await fetchFile(clip.file);
        await ffmpeg.writeFile(inputName, data);

        let currentInput = inputName;

        if (clip.trimStartTime > 0 || clip.trimEndTime < clip.duration) {
          const trimmedData = await trimVideo(
            currentInput,
            clip.trimStartTime,
            clip.trimEndTime - clip.trimStartTime
          );
          const trimmedName = `trimmed_${i}.mp4`;
          await ffmpeg.writeFile(trimmedName, trimmedData);
          currentInput = trimmedName;
        }

        if (clip.filter) {
          const filteredData = await applyFilter(currentInput, clip.filter);
          const filteredName = `filtered_${i}.mp4`;
          await ffmpeg.writeFile(filteredName, filteredData);
          currentInput = filteredName;
        }

        processedClips.push(currentInput);
      }

      setExportProgress(0.6);

      let finalInput: string;
      if (processedClips.length > 1) {
        const mergedData = await mergeVideos(processedClips);
        await ffmpeg.writeFile('merged.mp4', mergedData);
        finalInput = 'merged.mp4';
      } else {
        finalInput = processedClips[0];
      }

      setExportProgress(0.8);

      const exportData = await exportVideoFFmpeg(finalInput, format);
      
      const blob = new Blob([exportData as unknown as ArrayBuffer], { 
        type: format === 'mp4' ? 'video/mp4' : format === 'webm' ? 'video/webm' : 'image/gif' 
      });
      const url = URL.createObjectURL(blob);

      const a = document.createElement('a');
      a.href = url;
      a.download = `streamlens_export_${Date.now()}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      
      URL.revokeObjectURL(url);

      setExportProgress(1);
    } catch (error) {
      console.error('Export error:', error);
      alert('导出失败，请重试');
    } finally {
      setTimeout(() => {
        setIsExporting(false);
        setExportProgress(0);
        cleanup();
      }, 1000);
    }
  }, [tracks]);

  useEffect(() => {
    return () => {
      if (filteredVideoUrl) {
        URL.revokeObjectURL(filteredVideoUrl);
      }
    };
  }, [filteredVideoUrl]);

  return (
    <main className="min-h-screen bg-theme-background text-theme-foreground">
      <header className="border-b border-theme-border bg-theme-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-theme-primary to-theme-accent flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-theme-primary to-theme-accent bg-clip-text text-transparent">
                StreamLens
              </h1>
              <p className="text-xs text-theme-muted-foreground">浏览器视频处理引擎</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 text-xs text-theme-muted-foreground">
              <div className="w-2 h-2 rounded-full bg-theme-success" />
              <span>WebAssembly 就绪</span>
            </div>
            
            <div className="text-xs text-theme-muted-foreground">
              已添加 {clips.length} 个视频
            </div>
            
            <ThemeSwitcher />
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto p-4">
        {(isLoading || isExporting) && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-theme-card rounded-xl p-6 flex flex-col items-center gap-4 border border-theme-border">
              <div className="w-12 h-12 border-4 border-theme-primary border-t-transparent rounded-full animate-spin" />
              <p className="text-theme-foreground">{loadingMessage || (isExporting ? '正在导出视频...' : '处理中...')}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-4">
          <div className="lg:col-span-3">
            <VideoPlayer
              clip={selectedClip}
              currentTime={currentTime}
              isPlaying={isPlaying}
              onTimeUpdate={setCurrentTime}
              onPlayStateChange={setIsPlaying}
              filteredUrl={filteredVideoUrl || undefined}
            />
          </div>

          <div className="space-y-4">
            <FilterPanel
              selectedFilter={selectedClip?.filter || null}
              onFilterChange={handleFilterChange}
              disabled={!selectedClip || isLoading}
            />
            
            <ExportPanel
              onExport={handleExport}
              isExporting={isExporting}
              progress={exportProgress}
              disabled={tracks[0]?.clips.length === 0}
            />
          </div>
        </div>

        <div className="mb-4">
          {clips.length === 0 ? (
            <VideoUploader onUpload={handleUpload} />
          ) : (
            <div className="bg-theme-card rounded-xl border border-theme-border overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 bg-theme-muted/50 border-b border-theme-border">
                <h3 className="text-sm font-medium text-theme-foreground">已添加的视频</h3>
                <button
                  onClick={async () => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = 'video/*';
                    input.multiple = true;
                    input.onchange = async (e) => {
                      const files = (e.target as HTMLInputElement).files;
                      if (files && files.length > 0) {
                        const newClips: VideoClip[] = [];
                        
                        for (const file of Array.from(files)) {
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
                            newClips.push(clip);
                          } catch (error) {
                            console.error('Error loading video:', error);
                          }
                        }
                        
                        if (newClips.length > 0) {
                          handleUpload(newClips);
                        }
                      }
                    };
                    input.click();
                  }}
                  className="px-3 py-1.5 bg-theme-primary hover:bg-theme-primary-hover text-theme-primary-foreground text-sm rounded-lg transition-colors flex items-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  添加视频
                </button>
              </div>

              <div className="p-3 flex gap-3 overflow-x-auto">
                {clips.map((clip, index) => {
                  const isSelected = clip.id === selectedClipId;
                  return (
                    <button
                      key={clip.id}
                      onClick={() => handleSelectClip(clip.id)}
                      className={`
                        flex-shrink-0 w-48 p-3 rounded-lg text-left transition-all
                        ${isSelected
                          ? 'bg-theme-primary/20 border border-theme-primary ring-2 ring-theme-primary/30'
                          : 'bg-theme-card border border-theme-border hover:bg-theme-card-hover'
                        }
                      `}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs text-theme-muted-foreground">#{index + 1}</span>
                        {clip.filter && (
                          <span className="text-xs bg-theme-primary text-theme-primary-foreground px-2 py-0.5 rounded">
                            {clip.filter}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-theme-foreground truncate">{clip.fileName}</p>
                      <p className="text-xs text-theme-muted-foreground mt-1">
                        {clip.width} × {clip.height} • {(clip.trimEndTime - clip.trimStartTime).toFixed(1)}s
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <Timeline
          tracks={tracks}
          selectedClipId={selectedClipId}
          currentTime={currentTime}
          totalDuration={totalDuration}
          onSelectClip={handleSelectClip}
          onTimeChange={setCurrentTime}
          onClipUpdate={handleClipUpdate}
        />

        <div className="mt-6 p-4 bg-theme-card rounded-xl border border-theme-border">
          <h3 className="text-sm font-medium text-theme-foreground mb-3">使用说明</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm text-theme-muted-foreground">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-theme-primary/20 flex items-center justify-center flex-shrink-0">
                <span className="text-theme-primary font-bold">1</span>
              </div>
              <div>
                <p className="text-theme-foreground font-medium">上传视频</p>
                <p className="text-xs mt-1">拖放或点击上传视频文件</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-theme-primary/20 flex items-center justify-center flex-shrink-0">
                <span className="text-theme-primary font-bold">2</span>
              </div>
              <div>
                <p className="text-theme-foreground font-medium">剪辑视频</p>
                <p className="text-xs mt-1">在时间轴上拖动片段边缘进行裁剪</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-theme-primary/20 flex items-center justify-center flex-shrink-0">
                <span className="text-theme-primary font-bold">3</span>
              </div>
              <div>
                <p className="text-theme-foreground font-medium">应用滤镜</p>
                <p className="text-xs mt-1">选择视频片段后点击滤镜实时预览</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-theme-primary/20 flex items-center justify-center flex-shrink-0">
                <span className="text-theme-primary font-bold">4</span>
              </div>
              <div>
                <p className="text-theme-foreground font-medium">导出视频</p>
                <p className="text-xs mt-1">选择输出格式，浏览器端直接导出</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
