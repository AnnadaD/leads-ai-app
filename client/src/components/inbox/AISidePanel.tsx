import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Brain, Lightbulb, Copy, ThumbsUp, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface AISidePanelProps {
  threadId: string;
}

interface AISuggestion {
  type: string;
  text: string;
  confidence: number;
}

interface AIAnalysis {
  summary: string;
  keyPoints: string[];
  nextAction: string;
  sentiment: string;
}

export default function AISidePanel({ threadId }: AISidePanelProps) {
  const { toast } = useToast();

  // Fetch AI suggestions
  const { data: suggestions = [], isLoading: suggestionsLoading } = useQuery({
    queryKey: ["/api/ai/suggest-replies", threadId],
    queryFn: async () => {
      const response = await fetch('/api/ai/suggest-replies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ threadId, language: 'en' })
      });
      if (!response.ok) throw new Error('Failed to get AI suggestions');
      return response.json();
    },
    enabled: !!threadId,
  });

  // Fetch thread summary
  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ["/api/ai/summarize-thread", threadId],
    queryFn: async () => {
      const response = await fetch('/api/ai/summarize-thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ threadId })
      });
      if (!response.ok) throw new Error('Failed to get thread summary');
      return response.json();
    },
    enabled: !!threadId,
  });

  const copyToComposer = (text: string) => {
    // In a real implementation, this would copy to the composer component
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "Suggestion copied. Paste it in the composer below.",
    });
  };

  return (
    <div className="p-4 space-y-4" data-testid="ai-side-panel">
      {/* Suggested Replies */}
      <div>
        <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3 flex items-center">
          <Brain className="w-4 h-4 text-primary-500 mr-2" />
          Suggested Replies
        </h4>
        
        {suggestionsLoading ? (
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="animate-pulse">
                <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            {suggestions.map((suggestion: AISuggestion, index: number) => (
              <Button
                key={index}
                variant="outline"
                className="w-full text-left p-3 h-auto justify-start hover:border-primary-300"
                onClick={() => copyToComposer(suggestion.text)}
                data-testid={`ai-suggestion-${index}`}
              >
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-gray-900 dark:text-white capitalize">
                      {suggestion.type} Response
                    </span>
                    <div className="flex items-center space-x-1">
                      <Badge variant="secondary" className="text-xs">
                        {Math.round(suggestion.confidence * 100)}%
                      </Badge>
                      <Copy className="w-3 h-3 text-gray-400" />
                    </div>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                    "{suggestion.text}"
                  </p>
                </div>
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Next Best Action */}
      <div>
        <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2 flex items-center">
          <Lightbulb className="w-4 h-4 text-yellow-500 mr-2" />
          Next Best Action
        </h4>
        
        {summaryLoading ? (
          <div className="animate-pulse">
            <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
            </div>
          </div>
        ) : summary && (
          <Card className="p-3 bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
            <div className="flex items-center space-x-2">
              <Lightbulb className="w-4 h-4 text-green-500" />
              <span className="text-sm text-green-800 dark:text-green-200" data-testid="ai-next-action">
                {summary.nextAction}
              </span>
            </div>
          </Card>
        )}
      </div>

      {/* Thread Summary */}
      <div>
        <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2 flex items-center">
          <MessageSquare className="w-4 h-4 text-blue-500 mr-2" />
          Thread Summary
        </h4>
        
        {summaryLoading ? (
          <div className="animate-pulse">
            <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-lg">
              <div className="space-y-2">
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-full"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-3/4"></div>
                <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2"></div>
              </div>
            </div>
          </div>
        ) : summary && (
          <Card className="p-3 bg-white dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700">
            <p className="text-sm text-gray-600 dark:text-gray-300 mb-3" data-testid="ai-thread-summary">
              {summary.summary}
            </p>
            
            {summary.keyPoints && summary.keyPoints.length > 0 && (
              <div>
                <h5 className="text-xs font-medium text-gray-900 dark:text-white mb-2">Key Points:</h5>
                <ul className="space-y-1">
                  {summary.keyPoints.map((point: string, index: number) => (
                    <li key={index} className="text-xs text-gray-600 dark:text-gray-300 flex items-start">
                      <span className="w-1 h-1 bg-primary-500 rounded-full mt-2 mr-2 flex-shrink-0"></span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {summary.sentiment && (
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-neutral-700">
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Overall Sentiment:</span>
                  <Badge 
                    variant={summary.sentiment === 'positive' ? 'default' : 
                             summary.sentiment === 'negative' ? 'destructive' : 'secondary'}
                    className="text-xs capitalize"
                    data-testid="ai-sentiment-summary"
                  >
                    {summary.sentiment}
                  </Badge>
                </div>
              </div>
            )}
          </Card>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex space-x-2">
        <Button variant="ghost" size="sm" data-testid="button-refresh-ai">
          <Brain className="w-4 h-4 mr-1" />
          Refresh AI
        </Button>
        <Button variant="ghost" size="sm" data-testid="button-ai-feedback">
          <ThumbsUp className="w-4 h-4 mr-1" />
          Feedback
        </Button>
      </div>
    </div>
  );
}
