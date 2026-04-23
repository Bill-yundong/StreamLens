'use client';

import { useState } from 'react';
import { ExportFormat } from '@/lib/types';

interface ExportPanelProps {
  onExport: (format: ExportFormat) => void;
  isExporting: boolean;
  progress: number;
  disabled?: boolean;
}

const FORMATS: { id: ExportFormat; name: string; description: string; icon: string }[] = [
  { id: 'mp4', name: 'MP4', description: '最通用的视频格式，兼容性最好', icon: '📹' },
  { id: 'webm', name: 'WebM', description: 'Web 优化格式，文件更小', icon: '🌐' },
  { id: 'gif', name: 'GIF', description: '动图格式，适合社交媒体', icon: '🎭' },
];

export default function ExportPanel({
  onExport,
  isExporting,
  progress,
  disabled = false,
}: ExportPanelProps) {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('mp4');

  return (
    <div className="bg-theme-card rounded-xl border border-theme-border overflow-hidden">
      <div className="px-4 py-3 bg-theme-muted/50 border-b border-theme-border">
        <h3 className="text-sm font-medium text-theme-foreground">导出</h3>
      </div>

      <div className="p-4">
        <h4 className="text-xs font-medium text-theme-muted-foreground mb-3 uppercase tracking-wider">
          输出格式
        </h4>
        <div className="space-y-2 mb-4">
          {FORMATS.map((format) => (
            <button
              key={format.id}
              onClick={() => setSelectedFormat(format.id)}
              disabled={isExporting}
              className={`
                w-full flex items-center gap-3 p-3 rounded-lg text-left transition-all
                ${selectedFormat === format.id
                  ? 'bg-theme-primary/20 border border-theme-primary'
                  : 'bg-theme-card border border-theme-border hover:bg-theme-card-hover'
                }
                ${isExporting ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
              `}
            >
              <span className="text-2xl">{format.icon}</span>
              <div className="flex-1">
                <p className={`text-sm font-medium ${selectedFormat === format.id ? 'text-theme-primary' : 'text-theme-foreground'}`}>
                  {format.name}
                </p>
                <p className="text-xs text-theme-muted-foreground">{format.description}</p>
              </div>
              <div className={`
                w-5 h-5 rounded-full border-2 flex items-center justify-center
                ${selectedFormat === format.id ? 'border-theme-primary' : 'border-theme-muted-foreground'}
              `}>
                {selectedFormat === format.id && (
                  <div className="w-2 h-2 rounded-full bg-theme-primary" />
                )}
              </div>
            </button>
          ))}
        </div>

        {isExporting && (
          <div className="mb-4 p-3 bg-theme-muted rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-theme-foreground">正在导出...</span>
              <span className="text-sm text-theme-primary">{Math.round(progress * 100)}%</span>
            </div>
            <div className="w-full h-2 bg-theme-card rounded-full overflow-hidden">
              <div
                className="h-full bg-theme-primary transition-all duration-300"
                style={{ width: `${progress * 100}%` }}
              />
            </div>
          </div>
        )}

        <button
          onClick={() => onExport(selectedFormat)}
          disabled={isExporting || disabled}
          className={`
            w-full py-3 px-4 rounded-lg font-medium text-theme-primary-foreground
            transition-all duration-200 flex items-center justify-center gap-2
            ${isExporting || disabled
              ? 'bg-theme-muted cursor-not-allowed'
              : 'bg-theme-primary hover:bg-theme-primary-hover active:bg-theme-primary/80'
            }
          `}
        >
          {isExporting ? (
            <>
              <div className="w-5 h-5 border-2 border-theme-primary-foreground border-t-transparent rounded-full animate-spin" />
              <span>处理中...</span>
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>导出视频</span>
            </>
          )}
        </button>

        {disabled && !isExporting && (
          <p className="text-xs text-theme-muted-foreground/60 text-center mt-2">
            请先添加视频到时间轴
          </p>
        )}
      </div>
    </div>
  );
}
