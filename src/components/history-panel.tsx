import React from 'react';
import { Trash2, Star, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { HistoryItem } from '@/hooks/use-history';
import { formatDistanceToNow } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

interface HistoryPanelProps {
  history: HistoryItem[];
  onSelect: (item: HistoryItem) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}

export function HistoryPanel({ history, onSelect, onDelete, onToggleFavorite }: HistoryPanelProps) {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const handleCopy = (e: React.MouseEvent, text: string, id: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast({ title: "Prompt copied to clipboard" });
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (history.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p>No history yet. Generate some prompts to see them here!</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-[600px] pr-4">
      <div className="space-y-4">
        {history.map((item) => (
          <div
            key={item.id}
            className="group relative flex flex-col gap-2 p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors cursor-pointer"
            onClick={() => onSelect(item)}
          >
            <div className="flex justify-between items-start">
              <div className="flex-1 min-w-0">
                <h4 className="font-semibold truncate pr-2">{item.title || "Untitled Prompt"}</h4>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-[10px] h-5">
                    {item.imageType.replace('_', ' ')}
                  </Badge>
                  <span className="text-xs text-muted-foreground">
                    {formatDistanceToNow(item.timestamp, { addSuffix: true })}
                  </span>
                  {item.qualityScore > 0 && (
                    <span className="text-xs font-medium text-green-600">
                      Score: {item.qualityScore}/10
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-amber-500 hover:text-amber-600 hover:bg-amber-100 dark:hover:bg-amber-900/20"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(item.id);
                  }}
                >
                  <Star className={item.favorite ? "fill-current" : ""} size={16} />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(item.id);
                  }}
                >
                  <Trash2 size={16} />
                </Button>
              </div>
            </div>

            <p className="text-sm text-muted-foreground line-clamp-2">
              {item.input}
            </p>

            <div className="flex items-center justify-end mt-2 pt-2 border-t border-border/50">
              <Button
                variant="secondary"
                size="sm"
                className="h-7 text-xs ml-auto"
                onClick={(e) => {
                  let promptText = "";
                  if (item.result.type === 'text') {
                    promptText = item.result.data.masterPrompt || item.result.data.imagePrompt || "";
                  } else if (item.result.type === 'image-screenshot') {
                    promptText = item.result.data.masterPrompt || item.result.data.newImagePrompt || "";
                  }
                  handleCopy(e, promptText, item.id);
                }}
              >
                {copiedId === item.id ? <Check size={12} className="mr-1" /> : <Copy size={12} className="mr-1" />}
                {copiedId === item.id ? "Copied" : "Copy Prompt"}
              </Button>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
