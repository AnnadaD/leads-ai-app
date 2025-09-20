/**
 * AI service adapters for the CRM system
 * These provide clean interfaces for AI functionality that can be swapped with real services
 */

export interface AITriageResult {
  intent: "new_order" | "order_status" | "return" | "complaint" | "general";
  sentiment: "positive" | "neutral" | "negative";
  priorityScore: number;
  autoTags: string[];
  keyEntities: Array<{
    type: "orderId" | "sku" | "pincode" | "amount";
    value: string;
  }>;
  language?: "en" | "hi" | "hi-hi";
}

export interface AISuggestedReply {
  type: "quick" | "empathetic" | "informative";
  text: string;
  confidence: number;
  language?: string;
}

export interface AIThreadSummary {
  summary: string;
  keyPoints: string[];
  nextAction: string;
  sentiment: "positive" | "neutral" | "negative";
  riskLevel: "low" | "medium" | "high";
}

export interface AISearchResult {
  type: "thread" | "customer" | "message";
  id: string;
  title: string;
  snippet: string;
  relevanceScore: number;
  highlights: string[];
}

/**
 * AI Triage Adapter
 * Analyzes messages to determine intent, sentiment, and priority
 */
export class AITriageAdapter {
  async analyzeMessage(
    text: string,
    language?: string,
  ): Promise<AITriageResult> {
    // This would call the actual AI service in production
    // For now, we'll use deterministic logic based on keywords

    const lowerText = text.toLowerCase();

    // Intent detection
    let intent: AITriageResult["intent"] = "general";
    if (
      lowerText.includes("order") &&
      (lowerText.includes("status") || lowerText.includes("track"))
    ) {
      intent = "order_status";
    } else if (lowerText.includes("return") || lowerText.includes("refund")) {
      intent = "return";
    } else if (
      lowerText.includes("complaint") ||
      lowerText.includes("problem") ||
      lowerText.includes("issue")
    ) {
      intent = "complaint";
    } else if (lowerText.includes("new") && lowerText.includes("order")) {
      intent = "new_order";
    }

    // Sentiment analysis
    let sentiment: AITriageResult["sentiment"] = "neutral";
    const positiveWords = [
      "good",
      "great",
      "excellent",
      "thank",
      "happy",
      "satisfied",
    ];
    const negativeWords = [
      "bad",
      "terrible",
      "angry",
      "frustrated",
      "disappointed",
      "complaint",
    ];

    const hasPositive = positiveWords.some((word) => lowerText.includes(word));
    const hasNegative = negativeWords.some((word) => lowerText.includes(word));

    if (hasPositive && !hasNegative) sentiment = "positive";
    else if (hasNegative && !hasPositive) sentiment = "negative";

    // Priority scoring (0-100)
    let priorityScore = 50; // Default
    if (intent === "complaint") priorityScore += 30;
    if (intent === "return") priorityScore += 20;
    if (sentiment === "negative") priorityScore += 20;
    if (lowerText.includes("urgent") || lowerText.includes("asap"))
      priorityScore += 25;

    // Auto-tagging
    const autoTags: string[] = [];
    if (intent !== "general") autoTags.push(intent.replace("_", "-"));
    if (sentiment === "negative") autoTags.push("negative-sentiment");
    if (lowerText.includes("vip") || lowerText.includes("premium"))
      autoTags.push("vip");
    if (lowerText.includes("cod") || lowerText.includes("cash on delivery"))
      autoTags.push("cod");

    // Entity extraction
    const keyEntities: AITriageResult["keyEntities"] = [];

    // Order IDs
    const orderIdMatches = text.match(/#\w*\d+\w*/g);
    if (orderIdMatches) {
      orderIdMatches.forEach((match) => {
        keyEntities.push({ type: "orderId", value: match });
      });
    }

    // Amounts
    const amountMatches = text.match(/₹\s*\d+(?:,\d+)*(?:\.\d+)?/g);
    if (amountMatches) {
      amountMatches.forEach((match) => {
        keyEntities.push({ type: "amount", value: match });
      });
    }

    // Pincode
    const pincodeMatches = text.match(/\b\d{6}\b/g);
    if (pincodeMatches) {
      pincodeMatches.forEach((match) => {
        keyEntities.push({ type: "pincode", value: match });
      });
    }

    // Language detection
    let detectedLanguage: AITriageResult["language"] = "en";
    const hindiPattern = /[\u0900-\u097F]/;
    const englishPattern = /[a-zA-Z]/;

    if (hindiPattern.test(text) && englishPattern.test(text)) {
      detectedLanguage = "hi-hi"; // Hinglish
    } else if (hindiPattern.test(text)) {
      detectedLanguage = "hi";
    }

    return {
      intent,
      sentiment,
      priorityScore: Math.min(100, priorityScore),
      autoTags,
      keyEntities,
      language: detectedLanguage,
    };
  }
}

/**
 * AI Reply Suggestion Adapter
 * Generates contextual reply suggestions
 */
export class AIReplySuggestionAdapter {
  async generateSuggestions(
    threadId: string,
    context: string,
    language: string = "en",
  ): Promise<AISuggestedReply[]> {
    // This would call the actual AI service in production
    // For now, we'll return template-based suggestions

    const contextLower = context.toLowerCase();
    const suggestions: AISuggestedReply[] = [];

    // Quick responses
    if (contextLower.includes("order") && contextLower.includes("status")) {
      suggestions.push({
        type: "quick",
        text: "Let me check your order status right away and get back to you.",
        confidence: 0.9,
        language,
      });
    } else if (
      contextLower.includes("return") ||
      contextLower.includes("refund")
    ) {
      suggestions.push({
        type: "empathetic",
        text: "I understand your concern about the return. I'll help you process this immediately.",
        confidence: 0.85,
        language,
      });
    } else {
      suggestions.push({
        type: "quick",
        text: "Thank you for reaching out. I'm here to help you with any questions.",
        confidence: 0.8,
        language,
      });
    }

    // Empathetic responses
    if (contextLower.includes("problem") || contextLower.includes("issue")) {
      suggestions.push({
        type: "empathetic",
        text: "I sincerely apologize for the inconvenience. Let me personally ensure this gets resolved.",
        confidence: 0.9,
        language,
      });
    }

    // Informative responses
    suggestions.push({
      type: "informative",
      text: "I have all the details of your inquiry. Here's what I can help you with today.",
      confidence: 0.75,
      language,
    });

    return suggestions;
  }
}

/**
 * AI Summary Adapter
 * Generates thread and customer summaries
 */
export class AISummaryAdapter {
  async summarizeThread(
    threadId: string,
    messages: any[],
  ): Promise<AIThreadSummary> {
    // This would call the actual AI service in production
    // For now, we'll create a basic summary based on message content

    if (!messages.length) {
      return {
        summary: "No messages in this thread yet.",
        keyPoints: [],
        nextAction: "Wait for customer response",
        sentiment: "neutral",
        riskLevel: "low",
      };
    }

    const lastMessage = messages[messages.length - 1];
    const customerMessages = messages.filter((m) => m.from === "customer");
    const businessMessages = messages.filter((m) => m.from === "business");

    // Basic sentiment analysis
    const allText = messages
      .map((m) => m.text || "")
      .join(" ")
      .toLowerCase();
    let sentiment: AIThreadSummary["sentiment"] = "neutral";

    if (
      allText.includes("thank") ||
      allText.includes("good") ||
      allText.includes("satisfied")
    ) {
      sentiment = "positive";
    } else if (
      allText.includes("problem") ||
      allText.includes("angry") ||
      allText.includes("complaint")
    ) {
      sentiment = "negative";
    }

    // Risk assessment
    let riskLevel: AIThreadSummary["riskLevel"] = "low";
    if (
      sentiment === "negative" &&
      customerMessages.length > businessMessages.length
    ) {
      riskLevel = "high";
    } else if (allText.includes("urgent") || allText.includes("asap")) {
      riskLevel = "medium";
    }

    // Generate summary
    let summary = "";
    if (allText.includes("order") && allText.includes("status")) {
      summary =
        "Customer inquiring about order status. Agent provided tracking information.";
    } else if (allText.includes("return") || allText.includes("refund")) {
      summary =
        "Customer requesting return/refund. Agent processing the request.";
    } else {
      summary = "General customer inquiry. Agent providing assistance.";
    }

    // Key points
    const keyPoints: string[] = [];
    if (allText.includes("order")) keyPoints.push("Order-related inquiry");
    if (allText.includes("payment")) keyPoints.push("Payment discussion");
    if (allText.includes("delivery")) keyPoints.push("Delivery concern");
    if (sentiment === "negative")
      keyPoints.push("Customer expressing dissatisfaction");

    // Next action
    let nextAction = "Continue conversation";
    if (lastMessage.from === "customer") {
      nextAction = "Respond to customer inquiry";
    } else if (sentiment === "positive") {
      nextAction = "Consider marking as resolved";
    } else if (riskLevel === "high") {
      nextAction = "Escalate to supervisor";
    }

    return {
      summary,
      keyPoints,
      nextAction,
      sentiment,
      riskLevel,
    };
  }

  async summarizeCustomer(
    customerId: string,
    interactions: any[],
  ): Promise<string> {
    // This would call the actual AI service in production
    if (!interactions.length) {
      return "New customer with no previous interactions.";
    }

    const totalInteractions = interactions.length;
    const recentInteractions = interactions.slice(-5);

    return `Customer with ${totalInteractions} total interactions. Recent activity shows engagement with order inquiries and general support requests.`;
  }
}

/**
 * AI Search Adapter
 * Provides semantic and keyword search capabilities
 */
export class AISearchAdapter {
  async search(query: string, filters?: any): Promise<AISearchResult[]> {
    // This would call the actual AI service in production
    // For now, we'll return mock search results

    const results: AISearchResult[] = [];

    // Mock results based on query
    if (query.toLowerCase().includes("order")) {
      results.push({
        type: "thread",
        id: "thread-1",
        title: "Order Status Inquiry - #12345",
        snippet: "Customer asking about order status for #12345...",
        relevanceScore: 0.95,
        highlights: ["order", "status", "#12345"],
      });
    }

    if (query.toLowerCase().includes("refund")) {
      results.push({
        type: "thread",
        id: "thread-2",
        title: "Refund Request - Product Quality Issue",
        snippet: "Customer requesting refund due to quality concerns...",
        relevanceScore: 0.88,
        highlights: ["refund", "quality"],
      });
    }

    return results;
  }
}

// Export singleton instances
export const aiTriageAdapter = new AITriageAdapter();
export const aiReplySuggestionAdapter = new AIReplySuggestionAdapter();
export const aiSummaryAdapter = new AISummaryAdapter();
export const aiSearchAdapter = new AISearchAdapter();
