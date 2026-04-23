'use client';

import { Filter } from '@/lib/types';

interface FilterPanelProps {
  selectedFilter: string | null;
  onFilterChange: (filter: string | null) => void;
  disabled?: boolean;
}

const FILTERS: Filter[] = [
  { id: 'none', name: 'none', displayName: '无滤镜', category: 'color', icon: '🎬' },
  { id: 'grayscale', name: 'grayscale', displayName: '黑白', category: 'color', icon: '⬛' },
  { id: 'sepia', name: 'sepia', displayName: '复古', category: 'color', icon: '🟫' },
  { id: 'vintage', name: 'vintage', displayName: '怀旧', category: 'stylize', icon: '📷' },
  { id: 'cold', name: 'cold', displayName: '冷色调', category: 'color', icon: '❄️' },
  { id: 'warm', name: 'warm', displayName: '暖色调', category: 'color', icon: '☀️' },
  { id: 'brightness', name: 'brightness', displayName: '增亮', category: 'color', icon: '💡' },
  { id: 'contrast', name: 'contrast', displayName: '高对比度', category: 'effect', icon: '⚡' },
  { id: 'blur', name: 'blur', displayName: '模糊', category: 'effect', icon: '💨' },
  { id: 'sharpen', name: 'sharpen', displayName: '锐化', category: 'effect', icon: '🔪' },
];

export default function FilterPanel({
  selectedFilter,
  onFilterChange,
  disabled = false,
}: FilterPanelProps) {
  const categories = [
    { key: 'color', name: '颜色调整' },
    { key: 'effect', name: '特效' },
    { key: 'stylize', name: '风格化' },
  ];

  return (
    <div className="bg-theme-card rounded-xl border border-theme-border overflow-hidden">
      <div className="px-4 py-3 bg-theme-muted/50 border-b border-theme-border">
        <h3 className="text-sm font-medium text-theme-foreground">滤镜</h3>
      </div>

      <div className="p-3 max-h-80 overflow-y-auto">
        {categories.map((category) => {
          const categoryFilters = FILTERS.filter((f) => f.category === category.key);
          if (categoryFilters.length === 0) return null;

          return (
            <div key={category.key} className="mb-4">
              <h4 className="text-xs font-medium text-theme-muted-foreground mb-2 uppercase tracking-wider">
                {category.name}
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {categoryFilters.map((filter) => {
                  const isSelected = (filter.name === 'none' && !selectedFilter) || 
                    selectedFilter === filter.name;

                  return (
                    <button
                      key={filter.id}
                      onClick={() => onFilterChange(filter.name === 'none' ? null : filter.name)}
                      disabled={disabled}
                      className={`
                        flex items-center gap-2 p-2 rounded-lg text-sm transition-all
                        ${isSelected
                          ? 'bg-theme-primary text-theme-primary-foreground ring-2 ring-theme-primary/50'
                          : 'bg-theme-card text-theme-foreground hover:bg-theme-card-hover'
                        }
                        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                      `}
                    >
                      <span className="text-lg">{filter.icon}</span>
                      <span className="truncate">{filter.displayName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}

        {selectedFilter && (
          <div className="mt-4 p-3 bg-theme-primary/20 rounded-lg border border-theme-primary/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-lg">
                  {FILTERS.find((f) => f.name === selectedFilter)?.icon || '🎬'}
                </span>
                <div>
                  <p className="text-sm font-medium text-theme-foreground">当前滤镜</p>
                  <p className="text-xs text-theme-primary">
                    {FILTERS.find((f) => f.name === selectedFilter)?.displayName || selectedFilter}
                  </p>
                </div>
              </div>
              <button
                onClick={() => onFilterChange(null)}
                className="px-2 py-1 text-xs text-theme-primary hover:text-theme-foreground hover:bg-theme-primary/30 rounded transition-colors"
              >
                清除
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
