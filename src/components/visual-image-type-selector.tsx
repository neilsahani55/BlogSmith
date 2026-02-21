import React from 'react';
import { 
  User, 
  BarChart3, 
  Smartphone, 
  Image as ImageIcon, 
  Hexagon, 
  Box, 
  Sticker, 
  PieChart 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ImageType } from '@/ai/prompt-schema';

interface VisualImageTypeSelectorProps {
  value: ImageType;
  onChange: (value: ImageType) => void;
}

const IMAGE_TYPES: { id: ImageType; label: string; description: string; icon: React.ReactNode }[] = [
  { 
    id: 'scene_illustration', 
    label: 'Scene Illustration', 
    description: 'Full scene with people and environment.', 
    icon: <ImageIcon className="w-5 h-5" /> 
  },
  { 
    id: 'ui_mockup', 
    label: 'UI Mockup', 
    description: 'Screens, dashboards, product UI.', 
    icon: <Smartphone className="w-5 h-5" /> 
  },
  { 
    id: 'infographic', 
    label: 'Infographic', 
    description: 'Data visuals, charts, and labeled sections.', 
    icon: <BarChart3 className="w-5 h-5" /> 
  },
  { 
    id: 'character', 
    label: 'Character', 
    description: 'Single person/mascot in focus.', 
    icon: <User className="w-5 h-5" /> 
  },
  { 
    id: 'abstract_visual', 
    label: 'Abstract', 
    description: 'Shapes and colors, metaphor for an idea.', 
    icon: <Hexagon className="w-5 h-5" /> 
  },
  { 
    id: 'product_render', 
    label: 'Product Render', 
    description: 'Photorealistic studio product shot.', 
    icon: <Box className="w-5 h-5" /> 
  },
  { 
    id: 'icon_or_sticker', 
    label: 'Icon / Sticker', 
    description: 'Simple, isolated graphic element.', 
    icon: <Sticker className="w-5 h-5" /> 
  },
  { 
    id: 'data_viz', 
    label: 'Data Viz', 
    description: 'Complex charts and graphs.', 
    icon: <PieChart className="w-5 h-5" /> 
  },
];

export function VisualImageTypeSelector({ value, onChange }: VisualImageTypeSelectorProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
      {IMAGE_TYPES.map((type) => {
        const isSelected = value === type.id;
        return (
          <button
            key={type.id}
            type="button"
            onClick={() => onChange(type.id)}
            className={cn(
              "relative flex flex-col items-start p-3 rounded-lg border text-left transition-all hover:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20",
              isSelected 
                ? "border-primary bg-primary/5 ring-1 ring-primary" 
                : "border-muted bg-card hover:bg-muted/50"
            )}
          >
            <div className={cn(
              "p-2 rounded-md mb-2 transition-colors",
              isSelected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
              {type.icon}
            </div>
            <div className="space-y-1">
              <span className={cn("text-sm font-medium leading-none", isSelected ? "text-primary" : "text-foreground")}>
                {type.label}
              </span>
              <p className="text-xs text-muted-foreground line-clamp-2 leading-tight">
                {type.description}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
