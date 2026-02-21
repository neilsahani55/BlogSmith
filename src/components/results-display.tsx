"use client"

import { AppResult } from "@/lib/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Copy, AlertTriangle, Check, Sparkles, Image as ImageIcon, Palette, Zap, Layers, Globe, HelpCircle, ExternalLink, ThumbsUp, ThumbsDown, FileText, Loader2, Download } from "lucide-react";
import { Textarea } from "./ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { useEffect, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { submitFeedback } from "@/app/actions";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { QuickFixChips, FixType } from "@/components/quick-fix-chips";
import { styleProfiles, BrandStyle } from "@/ai/utils/style-profiles";

const copyToClipboard = (text: string, toast: (options: any) => void, onCopySuccess?: () => void) => {
  const fallbackCopy = () => {
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    textArea.style.left = "-9999px";
    textArea.setAttribute("readonly", "");
    document.body.appendChild(textArea);
    textArea.select();
    try {
      document.execCommand('copy');
      toast({
        title: "Copied to clipboard!",
      });
      if (onCopySuccess) onCopySuccess();
    } catch (err) {
      console.error('Fallback copy failed', err);
      toast({
        variant: "destructive",
        title: "Copy Failed",
        description: "Your browser does not support automatic copying. Please copy the text manually.",
      });
    }
    document.body.removeChild(textArea);
  };

  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => {
      toast({
        title: "Copied to clipboard!",
      });
      if (onCopySuccess) onCopySuccess();
    }).catch(() => {
      fallbackCopy();
    });
  } else {
    fallbackCopy();
  }
};

function PromptDisplay({ 
  title, 
  content, 
  onCopy, 
  onGenerate,
  isGenerating,
  generatedImage,
  generationError,
  platform
}: { 
  title: string; 
  content: string; 
  onCopy: () => void;
  onGenerate?: () => void;
  isGenerating?: boolean;
  generatedImage?: string | null;
  generationError?: string | null;
  platform?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    onCopy();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canGenerate = platform === 'flux' || platform === 'stableDiffusion';

  return (
    <div className="group relative">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-semibold uppercase text-muted-foreground flex items-center gap-2">
          {title}
        </h3>
        <Button 
          variant="ghost" 
          size="sm" 
          className="h-7 text-xs gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity" 
          onClick={handleCopy}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <div className="relative mb-4">
        <Textarea 
          value={content} 
          readOnly 
          className="pr-12 text-base bg-muted/50 border-muted-foreground/20 focus-visible:ring-offset-0 min-h-[120px] resize-none" 
        />
        <Button 
          variant="secondary" 
          size="icon" 
          className="absolute top-2 right-2 h-8 w-8 shadow-sm" 
          onClick={handleCopy}
        >
          {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>

      {canGenerate && onGenerate && (
        <div className="space-y-4">
            <Button 
                onClick={onGenerate} 
                disabled={isGenerating} 
                className="w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 text-white border-0 hover:opacity-90"
            >
                {isGenerating ? (
                    <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating Image...
                    </>
                ) : (
                    <>
                        <ImageIcon className="w-4 h-4 mr-2" />
                        Generate with {platform === 'flux' ? 'Flux' : 'SD 3.5'}
                    </>
                )}
            </Button>

            {generationError && (
                <div className="p-3 bg-red-50 text-red-600 text-sm rounded-md border border-red-200">
                    Error: {generationError}
                </div>
            )}

            {generatedImage && (
                <div className="mt-4 animate-in fade-in slide-in-from-bottom-2">
                    <div className="relative rounded-lg overflow-hidden border shadow-md bg-muted/20">
                        <img src={generatedImage} alt="Generated result" className="w-full h-auto object-contain max-h-[500px]" />
                    </div>
                    <div className="flex gap-2 mt-2">
                        <Button variant="outline" size="sm" className="flex-1" onClick={() => window.open(generatedImage, '_blank')}>
                            <ExternalLink className="w-4 h-4 mr-2" /> Open Full
                        </Button>
                        <a href={generatedImage} download={`blogsmith-${platform}-${Date.now()}.png`} className="flex-1">
                            <Button variant="outline" size="sm" className="w-full">
                                <Download className="w-4 h-4 mr-2" /> Download
                            </Button>
                        </a>
                    </div>
                </div>
            )}
        </div>
      )}
    </div>
  );
}

function MultiPlatformPrompt({ 
  prompts, 
  qualityMetrics,
  variants,
  masterPrompt,
  onFix,
  isFixing,
  designBrief
}: { 
  prompts?: Record<string, string>, 
  qualityMetrics?: any,
  variants?: any[],
  masterPrompt?: string,
  onFix?: (fix: FixType) => void,
  isFixing?: boolean,
  designBrief?: {
    primaryColorPalette: string;
    typographySummary: string;
    componentStyle: string;
  }
}) {
  const { toast } = useToast();
  const [activeVariantIndex, setActiveVariantIndex] = useState(-1); // -1 = Primary (Default)
  const [feedbackStatus, setFeedbackStatus] = useState<'none' | 'liked' | 'disliked'>('none');
  const [selectedStyle, setSelectedStyle] = useState<BrandStyle>('modern_saas_3d');

  // Generation State
  const [genState, setGenState] = useState<Record<string, 'idle' | 'loading' | 'done' | 'error'>>({});
  const [generatedImages, setGeneratedImages] = useState<Record<string, string | null>>({});
  const [genErrors, setGenErrors] = useState<Record<string, string | null>>({});

  const handleGenerate = async (platform: string, prompt: string) => {
    // Map platform to model ID
    const model = platform === 'flux' ? 'flux' : 'sd35';
    
    setGenState(prev => ({ ...prev, [platform]: 'loading' }));
    setGenErrors(prev => ({ ...prev, [platform]: null }));

    try {
        const res = await fetch('/api/generate-image', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model,
                prompt,
                // negativePrompt: platform === 'stableDiffusion' ? "bad quality, blurry, distorted" : undefined, // Optional: Add default negative
                aspectRatio: qualityMetrics?.suggestedAspectRatio || '16:9',
                stylePreset: selectedStyle
            }),
        });

        const text = await res.text();
        let data: any = null;
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(`Server Error (${res.status}): ${text.slice(0, 200)}`);
        }

        if (!res.ok || !data.image) {
            console.error("Generation failed:", data);
            throw new Error(data.details || data.error || 'Generation failed');
        }

        const imageUrl = data.image.url || data.image.base64;
        
        if (!imageUrl) throw new Error("No image data received");

        setGeneratedImages(prev => ({ ...prev, [platform]: imageUrl }));
        setGenState(prev => ({ ...prev, [platform]: 'done' }));
        
        toast({
            title: "Image Generated!",
            description: `Successfully generated with ${model === 'flux' ? 'Flux' : 'Stable Diffusion'}.`
        });

    } catch (e: any) {
        console.error("Generation error:", e);
        setGenErrors(prev => ({ ...prev, [platform]: e.message || "Failed to generate image" }));
        setGenState(prev => ({ ...prev, [platform]: 'error' }));
    }
  };

  const handleFeedback = async (rating: number) => {
    if (feedbackStatus !== 'none') return;
    
    // Optimistic update
    setFeedbackStatus(rating > 3 ? 'liked' : 'disliked');
    
    // Hash content simply (placeholder)
    const encoder = new TextEncoder();
    const data = encoder.encode(masterPrompt || "");
    const buffer = await crypto.subtle.digest('SHA-256', data);
    const hex = Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, '0')).join('');
    const contentHash = hex.slice(0, 10);
    
    await submitFeedback({
        content_hash: contentHash,
        master_prompt: masterPrompt || "",
        image_type: "unknown", // passed from props if needed, or inferred
        platform: "master",
        rating
    });
    
    toast({
        title: "Thanks for feedback!",
        description: "We use this to improve prompt quality."
    });
  };

  if (!prompts) return null;

  // Determine which set of prompts to display
  const currentPrompts = activeVariantIndex === -1 
    ? prompts 
    : variants && variants[activeVariantIndex] ? variants[activeVariantIndex].prompts : prompts;

  const getPlatformIcon = (platform: string) => {
    switch(platform) {
      case 'master': return <Globe className="w-4 h-4" />;
      case 'midjourney': return <ImageIcon className="w-4 h-4" />;
      case 'dalle': return <Palette className="w-4 h-4" />;
      case 'stableDiffusion': return <Zap className="w-4 h-4" />;
      case 'flux': return <Sparkles className="w-4 h-4" />;
      default: return <ImageIcon className="w-4 h-4" />;
    }
  };

  const getPlatformName = (platform: string) => {
    switch(platform) {
      case 'master': return 'Master (Universal)';
      case 'midjourney': return 'Midjourney';
      case 'dalle': return 'DALL-E 3';
      case 'stableDiffusion': return 'Stable Diffusion';
      case 'flux': return 'Flux';
      default: return platform;
    }
  };
  
  const getScoreLabel = (score: number) => {
    if (score >= 8) return "Excellent (Ready)";
    if (score >= 6) return "Good (Works in most cases)";
    return "Needs Improvement";
  };

  return (
    <div className="space-y-6">
      {/* Style Preset Selector */}
      <div className="space-y-3 p-4 bg-muted/20 rounded-lg border border-primary/5">
        <h4 className="text-sm font-semibold flex items-center gap-2">
            <Palette className="w-4 h-4 text-primary" /> 
            Visual Style Preset
        </h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(styleProfiles)
                .filter(([key]) => ['modern_saas_3d', 'minimal_abstract', 'editorial_tech'].includes(key))
                .map(([key, profile]) => (
                <div 
                    key={key}
                    onClick={() => setSelectedStyle(key as BrandStyle)}
                    className={`
                        cursor-pointer p-3 rounded-md border transition-all hover:shadow-sm relative overflow-hidden
                        ${selectedStyle === key 
                            ? 'bg-background border-primary shadow-sm ring-1 ring-primary/20' 
                            : 'bg-background/50 border-transparent hover:bg-background hover:border-border'
                        }
                    `}
                >
                    <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-sm">{profile.label}</span>
                        {selectedStyle === key && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{profile.visualStyle}</p>
                </div>
            ))}
        </div>
      </div>

      {/* Variant Selector */}
      <div className="flex items-center justify-between">
         {variants && variants.length > 0 && (
          <div className="flex flex-wrap gap-2 p-1 bg-muted/30 rounded-lg">
             <Button 
               variant={activeVariantIndex === -1 ? "secondary" : "ghost"}
               size="sm"
               onClick={() => setActiveVariantIndex(-1)}
               className="gap-2"
             >
               <Layers className="w-4 h-4" />
               Standard (Balanced)
             </Button>
             {variants.map((variant, idx) => (
               <Button
                 key={idx}
                 variant={activeVariantIndex === idx ? "secondary" : "ghost"}
                 size="sm"
                 onClick={() => setActiveVariantIndex(idx)}
               >
                 {variant.name}
               </Button>
             ))}
          </div>
      )}
      
      <div className="flex gap-2">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => handleFeedback(5)}
            disabled={feedbackStatus !== 'none'}
            className={feedbackStatus === 'liked' ? "text-green-600 bg-green-50" : ""}
          >
              <ThumbsUp className="w-4 h-4 mr-1" />
              Good
          </Button>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => handleFeedback(1)}
            disabled={feedbackStatus !== 'none'}
            className={feedbackStatus === 'disliked' ? "text-red-600 bg-red-50" : ""}
          >
              <ThumbsDown className="w-4 h-4 mr-1" />
              Bad
          </Button>
      </div>
      </div>

      {qualityMetrics && activeVariantIndex === -1 && (
        <Card className="bg-muted/30 border-dashed">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <span className="font-medium">Prompt Quality Score</span>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <HelpCircle className="w-4 h-4 text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent className="w-80 p-4">
                      <div className="space-y-2">
                        <p className="font-semibold">Score Breakdown</p>
                        {qualityMetrics.breakdown ? (
                          <>
                            <div className="flex justify-between text-xs">
                              <span>Completeness</span>
                              <span>{Math.round(qualityMetrics.breakdown.completeness * 10)}/10</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span>Specificity</span>
                              <span>{Math.round(qualityMetrics.breakdown.specificity * 10)}/10</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span>Coherence</span>
                              <span>{Math.round(qualityMetrics.breakdown.coherence * 10)}/10</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span>Length Optimization</span>
                              <span>{Math.round(qualityMetrics.breakdown.lengthOptimization * 10)}/10</span>
                            </div>
                          </>
                        ) : (
                          <p className="text-xs">Detailed breakdown not available.</p>
                        )}
                        <p className="text-xs text-muted-foreground mt-2 border-t pt-2">
                          Based on our 10-part framework. <a href="file:///c:/Users/ADMIN/Desktop/Ai_image_prompt/GUIDE.md" className="underline hover:text-primary">Learn more</a>
                        </p>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="text-right">
                <span className="font-bold text-lg">{qualityMetrics.overallScore}/10</span>
                <span className="text-xs text-muted-foreground block font-normal">
                  {getScoreLabel(qualityMetrics.overallScore)}
                </span>
              </div>
            </div>
            <Progress value={qualityMetrics.overallScore * 10} className="h-2 mb-4" />
            <div className="flex flex-wrap gap-2">
               {qualityMetrics.suggestions?.map((suggestion: string, i: number) => (
                 <Badge 
                   key={i} 
                   variant="outline" 
                   className={`text-xs bg-background cursor-pointer hover:bg-primary/10 transition-colors ${qualityMetrics.overallScore < 8 ? 'border-amber-500/50 text-amber-700' : ''}`}
                   onClick={() => {
                     if (onFix && qualityMetrics.overallScore < 8) {
                        // Map suggestion text to a FixType roughly
                        // This is a simple heuristic; a real implementation might need structured suggestion objects
                        if (suggestion.toLowerCase().includes('detail')) onFix('more_realistic');
                        else if (suggestion.toLowerCase().includes('lighting')) onFix('more_stylized');
                        else if (suggestion.toLowerCase().includes('mood')) onFix('more_colorful');
                        else if (suggestion.toLowerCase().includes('composition')) onFix('less_busy');
                        else onFix('more_minimal');
                     }
                   }}
                 >
                   {suggestion}
                   {qualityMetrics.overallScore < 8 && onFix && <Zap className="w-3 h-3 ml-1 inline-block" />}
                 </Badge>
               ))}
            </div>
          </CardContent>
        </Card>
      )}

      {currentPrompts && (
      <Tabs defaultValue="master" className="w-full">
        <TabsList className="grid w-full grid-cols-5 p-1 bg-muted/50">
          <TabsTrigger value="master" className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
            {getPlatformIcon('master')}
            <span className="hidden sm:inline">{getPlatformName('master')}</span>
          </TabsTrigger>
          {Object.keys(currentPrompts).map((platform) => (
            <TabsTrigger key={platform} value={platform} className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
              {getPlatformIcon(platform)}
              <span className="hidden sm:inline">{getPlatformName(platform)}</span>
            </TabsTrigger>
          ))}
          {designBrief && (
            <TabsTrigger value="design-brief" className="flex items-center gap-2 data-[state=active]:bg-background data-[state=active]:shadow-sm transition-all">
                <Palette className="w-4 h-4" />
                <span className="hidden sm:inline">Design Brief</span>
            </TabsTrigger>
          )}
        </TabsList>
        
        <TabsContent value="master" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="mb-2">
                <Alert className="bg-primary/5 border-primary/20">
                    <Globe className="h-4 w-4 text-primary" />
                    <AlertTitle className="text-sm font-semibold text-primary">Universal Format</AlertTitle>
                    <AlertDescription className="text-xs text-muted-foreground">
                        Works in any modern image model (Gemini, DALL-E, Midjourney, SD, Flux, etc.)
                    </AlertDescription>
                </Alert>
            </div>
            <PromptDisplay
              title="Master Universal Prompt"
              content={masterPrompt || "Master prompt not available."}
              onCopy={() => copyToClipboard(masterPrompt || "", toast)}
            />
            
            {onFix && activeVariantIndex === -1 && (
              <QuickFixChips onFix={onFix} isLoading={isFixing} />
            )}
        </TabsContent>

        {Object.entries(currentPrompts).map(([platform, prompt]) => (
          <TabsContent key={platform} value={platform} className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <PromptDisplay
              title={`${getPlatformName(platform)} Prompt`}
              content={prompt as string}
              onCopy={() => copyToClipboard(prompt as string, toast)}
              platform={platform}
              onGenerate={() => handleGenerate(platform, prompt as string)}
              isGenerating={genState[platform] === 'loading'}
              generatedImage={generatedImages[platform]}
              generationError={genErrors[platform]}
            />
          </TabsContent>
        ))}

        {designBrief && (
            <TabsContent value="design-brief" className="mt-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                <div className="grid gap-4 md:grid-cols-2">
                    <Card className="bg-muted/30">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold uppercase text-muted-foreground flex items-center gap-2">
                                <Palette className="w-4 h-4" /> Palette
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm">{designBrief.primaryColorPalette}</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-muted/30">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold uppercase text-muted-foreground flex items-center gap-2">
                                <FileText className="w-4 h-4" /> Typography
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm">{designBrief.typographySummary}</p>
                        </CardContent>
                    </Card>
                    <Card className="bg-muted/30 col-span-2">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-semibold uppercase text-muted-foreground flex items-center gap-2">
                                <Layers className="w-4 h-4" /> Component Style
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm">{designBrief.componentStyle}</p>
                        </CardContent>
                    </Card>
                </div>
            </TabsContent>
        )}
      </Tabs>
      )}
    </div>
  );
}

export function ResultsDisplay({ 
  result, 
  onFix,
  isFixing 
}: { 
  result: AppResult, 
  onFix?: (fix: FixType) => void,
  isFixing?: boolean
}) {
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const renderLeftPanel = () => {
    switch (result.type) {
      case "text":
        return (
          <div className="space-y-4">
            {result.data.detailedPrompts ? (
              <MultiPlatformPrompt 
                prompts={result.data.detailedPrompts} 
                qualityMetrics={result.data.qualityMetrics}
                variants={result.data.variants}
                masterPrompt={result.data.masterPrompt}
                onFix={onFix}
                isFixing={isFixing}
              />
            ) : (
              <PromptDisplay title="Image Prompt" content={result.data.imagePrompt} onCopy={() => copyToClipboard(result.data.imagePrompt, toast)} />
            )}
            
            {result.data.debugInfo && (
                <div className="mt-8 pt-4 border-t text-xs text-muted-foreground font-mono">
                    <p className="font-bold mb-2">Explainability (Debug Mode)</p>
                    {result.data.debugInfo.sanityPreview && (
                        <div className="mb-4 p-3 bg-primary/5 rounded border border-primary/10">
                            <p className="font-semibold text-primary mb-1">Sanity Preview:</p>
                            <p className="italic">"{result.data.debugInfo.sanityPreview}"</p>
                        </div>
                    )}
                    <ul className="list-disc pl-4 space-y-1">
                        {result.data.debugInfo.appliedRules?.map((rule: string, i: number) => (
                            <li key={i}>{rule}</li>
                        ))}
                    </ul>
                </div>
            )}
          </div>
        );
      case "image-screenshot":
        if (result.data.verdict === "Perfect") {
          return (
            <div className="space-y-6">
              <Alert className="border-green-500/50 bg-green-500/10 text-green-900 dark:text-green-400">
                <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
                <AlertTitle className="font-semibold text-lg flex items-center gap-2">
                  Verdict: Perfect
                  <Badge variant="default" className="bg-green-600 hover:bg-green-700">Excellent</Badge>
                </AlertTitle>
                <AlertDescription className="mt-2 text-base">
                  {result.data.analysis}
                </AlertDescription>
              </Alert>
            </div>
          )
        }
        return (
          <div className="space-y-6">
            {result.data.transformationSummary && (
                <div className="p-4 bg-primary/5 border-l-4 border-primary rounded-r-lg shadow-sm">
                    <h3 className="text-xs font-bold uppercase text-primary mb-1 flex items-center gap-2">
                        <Sparkles className="w-3 h-3" /> Transformation Summary
                    </h3>
                    <div className="flex justify-between items-start gap-4">
                        <p className="text-lg font-medium leading-tight">{result.data.transformationSummary}</p>
                        <Button variant="ghost" size="icon" onClick={() => copyToClipboard(result.data.transformationSummary!, toast)} className="shrink-0 h-8 w-8">
                            <Copy className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            <Alert variant="default" className="border-amber-500/50 bg-amber-500/10 text-amber-900 dark:text-amber-500">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500" />
              <AlertTitle className="font-semibold text-lg flex items-center gap-2">
                Verdict: Needs Edit
                <Badge variant="outline" className="border-amber-500 text-amber-600">Optimization Needed</Badge>
              </AlertTitle>
              <AlertDescription className="mt-2 text-base dark:text-amber-400 leading-relaxed">
                {result.data.analysis}
              </AlertDescription>
            </Alert>

            {/* Layout Analysis Section */}
            {(result.data.layoutIntent || result.data.detectedLayoutElements?.length || result.data.ocrKeyPoints?.length) && (
                <div className="grid gap-4 p-4 bg-muted/30 rounded-lg border border-muted">
                    {result.data.issuesDetected && result.data.issuesDetected.length > 0 && (
                        <div className="mb-2 pb-4 border-b border-muted">
                             <h4 className="text-xs font-semibold uppercase text-red-500 mb-2 flex items-center gap-2">
                                <AlertTriangle className="h-3 w-3" /> Issues Detected
                             </h4>
                             <ul className="space-y-1">
                                {result.data.issuesDetected.map((issue, i) => (
                                    <li key={i} className="text-sm flex items-start gap-2">
                                        <span className="text-red-400 font-bold">•</span> {issue}
                                    </li>
                                ))}
                             </ul>
                        </div>
                    )}

                    {result.data.layoutIntent && (
                        <div>
                            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Layout Strategy</h4>
                            <p className="text-sm">{result.data.layoutIntent}</p>
                        </div>
                    )}
                    
                    {result.data.detectedLayoutElements && result.data.detectedLayoutElements.length > 0 && (
                        <div>
                            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Detected Structure</h4>
                            <div className="flex flex-wrap gap-2">
                                {result.data.detectedLayoutElements.map((tag: string, i: number) => (
                                    <Badge key={i} variant="secondary" className="text-xs bg-background border-primary/20 text-primary/80">
                                        <Layers className="w-3 h-3 mr-1" />
                                        {tag}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {result.data.ocrKeyPoints && result.data.ocrKeyPoints.length > 0 && (
                        <div>
                            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Key Context (OCR)</h4>
                            <div className="flex flex-wrap gap-2">
                                {result.data.ocrKeyPoints.map((point: string, i: number) => (
                                    <Badge key={i} variant="outline" className="text-xs border-dashed">
                                        {point}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {result.data.detailedPrompts ? (
              <MultiPlatformPrompt 
                prompts={result.data.detailedPrompts} 
                qualityMetrics={result.data.qualityMetrics}
                variants={result.data.variants}
                masterPrompt={result.data.masterPrompt}
                onFix={onFix}
                isFixing={isFixing}
                designBrief={result.data.designBrief}
              />
            ) : result.data.newImagePrompt && (
              <PromptDisplay
                title="New Image Prompt"
                content={result.data.newImagePrompt}
                onCopy={() => copyToClipboard(result.data.newImagePrompt!, toast)}
              />
            )}

            {result.data.debugInfo && (
                <div className="mt-8 pt-4 border-t text-xs text-muted-foreground font-mono">
                    <p className="font-bold mb-2">Explainability (Debug Mode)</p>
                    {result.data.debugInfo.sanityPreview && (
                        <div className="mb-4 p-3 bg-primary/5 rounded border border-primary/10">
                            <p className="font-semibold text-primary mb-1">Sanity Preview:</p>
                            <p className="italic">"{result.data.debugInfo.sanityPreview}"</p>
                        </div>
                    )}
                    <ul className="list-disc pl-4 space-y-1">
                        {result.data.debugInfo.appliedRules?.map((rule: string, i: number) => (
                            <li key={i}>{rule}</li>
                        ))}
                    </ul>
                </div>
            )}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="grid md:grid-cols-1 gap-8 items-start animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card className="shadow-lg border-primary/10 overflow-hidden">
        <CardHeader className="bg-muted/20 border-b">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
            <div>
              <CardTitle className="font-headline text-2xl">AI Suggestions</CardTitle>
              <CardDescription>Optimized prompts and insights generated for you.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6">
          {renderLeftPanel()}
        </CardContent>
      </Card>
    </div>
  );
}
