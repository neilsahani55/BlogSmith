import React from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

export type FixType = 
  | 'less_busy' 
  | 'more_minimal' 
  | 'more_colorful' 
  | 'more_realistic' 
  | 'more_stylized';

interface QuickFixChipsProps {
  onFix: (fix: FixType) => void;
  isLoading?: boolean;
}

const FIXES: { id: FixType; label: string }[] = [
  { id: 'less_busy', label: 'Less busy background' },
  { id: 'more_minimal', label: 'More minimal' },
  { id: 'more_colorful', label: 'More colorful' },
  { id: 'more_realistic', label: 'More realistic' },
  { id: 'more_stylized', label: 'More stylized' },
];

export function QuickFixChips({ onFix, isLoading }: QuickFixChipsProps) {
  return (
    <div className="flex flex-wrap gap-2 mt-4 animate-in fade-in slide-in-from-bottom-2 duration-500">
      <div className="flex items-center gap-2 mr-2 text-sm text-muted-foreground font-medium">
        <Sparkles className="w-3.5 h-3.5" />
        <span>Quick Fixes:</span>
      </div>
      {FIXES.map((fix) => (
        <Button
          key={fix.id}
          variant="outline"
          size="sm"
          disabled={isLoading}
          onClick={() => onFix(fix.id)}
          className="h-7 text-xs rounded-full bg-background hover:bg-primary hover:text-primary-foreground transition-all"
        >
          {fix.label}
        </Button>
      ))}
    </div>
  );
}
