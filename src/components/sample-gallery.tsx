import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ImageType } from '@/ai/prompt-schema';
import { BrandStyle } from '@/ai/utils/style-profiles';

interface Sample {
  id: string;
  label: string;
  text: string;
  imageType: ImageType;
  style: BrandStyle;
}

const SAMPLES: Sample[] = [
  {
    id: 'remote-work',
    label: 'Remote Work Blog Hero',
    text: "A modern home office setup with natural light, ergonomic chair, and lush plants, representing the freedom and comfort of remote work for a tech blog header.",
    imageType: 'scene_illustration',
    style: 'minimalBlog'
  },
  {
    id: 'saas-dashboard',
    label: 'SaaS Dashboard Redesign',
    text: "A high-fidelity dark mode analytics dashboard showing real-time data visualization, user growth charts, and a clean sidebar navigation.",
    imageType: 'ui_mockup',
    style: 'modernSaaS'
  },
  {
    id: 'product-launch',
    label: 'Product Launch LinkedIn',
    text: "A sleek, professional product shot of a new smart coffee mug on a marble countertop, with steam rising and soft morning lighting.",
    imageType: 'product_render',
    style: 'ecomPremium'
  }
];

interface SampleGalleryProps {
  onSelect: (sample: Sample) => void;
}

export function SampleGallery({ onSelect }: SampleGalleryProps) {
  return (
    <div className="w-full mt-16 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="flex items-center gap-4 mb-6">
        <div className="h-px bg-border flex-1" />
        <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Try a Sample</span>
        <div className="h-px bg-border flex-1" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SAMPLES.map((sample) => (
          <Card 
            key={sample.id}
            className="group cursor-pointer hover:border-primary/50 hover:shadow-sm transition-all bg-muted/20"
            onClick={() => onSelect(sample)}
          >
            <CardContent className="p-4">
              <div className="flex justify-between items-start mb-2">
                <span className="font-semibold text-sm group-hover:text-primary transition-colors">
                  {sample.label}
                </span>
                <Badge variant="outline" className="text-[10px] h-5">
                  {sample.imageType.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground line-clamp-2 italic">
                "{sample.text}"
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
