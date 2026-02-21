import React from 'react';
import { 
  Newspaper, 
  Share2, 
  BarChart, 
  User, 
  Smartphone, 
  Hexagon,
  ArrowRight
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { ImageType } from '@/ai/prompt-schema';
import { BrandStyle } from '@/ai/utils/style-profiles';
import { PromptIntent } from '@/ai/utils/intent-patterns';

export interface WizardPreset {
  label: string;
  description: string;
  icon: React.ReactNode;
  imageType: ImageType;
  intent: PromptIntent;
  style: BrandStyle;
  hint: string;
}

const WIZARD_OPTIONS: WizardPreset[] = [
  {
    label: "Blog Hero Image",
    description: "Header image for your article",
    icon: <Newspaper className="w-6 h-6 text-blue-500" />,
    imageType: 'scene_illustration',
    intent: 'blog_hero',
    style: 'minimalBlog',
    hint: "We'll keep room for your blog title on the left."
  },
  {
    label: "Social Media Post",
    description: "Engaging visual for feed",
    icon: <Share2 className="w-6 h-6 text-pink-500" />,
    imageType: 'scene_illustration',
    intent: 'social_story',
    style: 'modernSaaS',
    hint: "Optimized for vertical scrolling and quick engagement."
  },
  {
    label: "Infographic",
    description: "Explain data visually",
    icon: <BarChart className="w-6 h-6 text-green-500" />,
    imageType: 'infographic',
    intent: 'feature_highlight',
    style: 'modernSaaS',
    hint: "Focuses on clarity, charts, and readable labels."
  },
  {
    label: "Character / Mascot",
    description: "Brand personality",
    icon: <User className="w-6 h-6 text-orange-500" />,
    imageType: 'character',
    intent: 'general',
    style: 'none',
    hint: "Perfect for avatars or consistent brand mascots."
  },
  {
    label: "App / Dashboard UI",
    description: "Mockup of software",
    icon: <Smartphone className="w-6 h-6 text-purple-500" />,
    imageType: 'ui_mockup',
    intent: 'feature_highlight',
    style: 'modernSaaS',
    hint: "Clean, modern interface design with realistic details."
  },
  {
    label: "Abstract Concept",
    description: "Metaphorical visuals",
    icon: <Hexagon className="w-6 h-6 text-cyan-500" />,
    imageType: 'abstract_visual',
    intent: 'blog_hero',
    style: 'modernSaaS',
    hint: "Uses shapes and colors to represent complex ideas."
  }
];

interface WizardSelectorProps {
  onSelect: (preset: WizardPreset) => void;
}

export function WizardSelector({ onSelect }: WizardSelectorProps) {
  return (
    <div className="w-full animate-in fade-in slide-in-from-bottom-4 duration-500 mb-8">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold tracking-tight">What are you making today?</h2>
        <p className="text-muted-foreground">Select a starting point to auto-configure the best settings.</p>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {WIZARD_OPTIONS.map((option, idx) => (
          <Card 
            key={idx}
            className="group cursor-pointer hover:shadow-md transition-all border-muted hover:border-primary/50 relative overflow-hidden"
            onClick={() => onSelect(option)}
          >
            <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <CardContent className="p-5 flex items-start gap-4 relative">
              <div className="p-2.5 bg-muted/50 rounded-xl group-hover:bg-background group-hover:shadow-sm transition-all">
                {option.icon}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors flex items-center gap-1">
                  {option.label}
                  <ArrowRight className="w-3 h-3 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                </h3>
                <p className="text-sm text-muted-foreground leading-snug mb-2">
                  {option.description}
                </p>
                <p className="text-xs text-primary/80 italic border-t pt-2 border-border/50">
                  "{option.hint}"
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
