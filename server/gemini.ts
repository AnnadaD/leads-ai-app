import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface MessageAnalysis {
  intent: string;
  sentiment: string;
  priorityScore: number;
  autoTags: string[];
  keyEntities: Array<{ type: string; value: string }>;
  language: string;
}

export async function analyzeMessage(text: string, language: string = 'en'): Promise<MessageAnalysis> {
  try {
    const systemPrompt = `You are an AI assistant for an Indian small business customer service platform. 
Analyze the following customer message and provide structured analysis.

For Indian SMBs, common intents include:
- order_inquiry: Questions about order status, delivery
- product_inquiry: Questions about products, pricing
- complaint: Issues, problems, dissatisfaction
- support: Technical help, how-to questions
- general: Greetings, casual conversation

Respond with JSON in this format:
{
  "intent": "one of: order_inquiry, product_inquiry, complaint, support, general",
  "sentiment": "one of: positive, neutral, negative",
  "priorityScore": "number from 1-100 (higher = more urgent)",
  "autoTags": ["array of 1-3 relevant tags"],
  "keyEntities": [{"type": "entity_type", "value": "extracted_value"}],
  "language": "detected language: en, hi, or hi-hi"
}`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            intent: { type: "string" },
            sentiment: { type: "string" },
            priorityScore: { type: "number" },
            autoTags: { type: "array", items: { type: "string" } },
            keyEntities: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string" },
                  value: { type: "string" }
                }
              }
            },
            language: { type: "string" }
          }
        }
      },
      contents: `Customer message: "${text}"`
    });

    const rawJson = response.text;
    if (rawJson) {
      try {
        const analysis: MessageAnalysis = JSON.parse(rawJson);
        // Validate required fields
        if (analysis.intent && analysis.sentiment) {
          return analysis;
        } else {
          throw new Error("Invalid analysis structure");
        }
      } catch (parseError) {
        console.error("JSON parse error for analysis:", parseError, "Raw response:", rawJson?.substring(0, 200));
        throw parseError;
      }
    } else {
      throw new Error("Empty response from Gemini");
    }
  } catch (error) {
    console.error("Gemini analysis failed:", error);
    // Fallback analysis
    return {
      intent: 'general',
      sentiment: 'neutral',
      priorityScore: 50,
      autoTags: ['unclassified'],
      keyEntities: [],
      language: language
    };
  }
}

export interface ThreadSummary {
  summary: string;
  keyPoints: string[];
  nextAction: string;
  sentiment: string;
  riskLevel?: string;
  customerSatisfaction?: string;
}

export async function summarizeThread(messages: any[], threadInfo: any): Promise<ThreadSummary> {
  try {
    // Build conversation context
    const conversationText = messages.map(msg => 
      `[${msg.from}]: ${msg.text || ''}`
    ).join('\n');
    
    const systemPrompt = `You are an AI assistant analyzing customer service conversations for Indian small businesses. 
Analyze the entire conversation thread and provide a comprehensive summary.

For Indian SMB context consider:
- UPI payments, cash on delivery, EMI options
- Hindi/English mixed communication (Hinglish)
- WhatsApp as primary communication channel
- Small business challenges like inventory, delivery, customer relations
- Family-owned business dynamics

Provide analysis in this exact JSON format:
{
  "summary": "2-3 sentence summary of the entire conversation",
  "keyPoints": ["3-5 most important points discussed"],
  "nextAction": "Specific recommended next step for agent",
  "sentiment": "overall customer sentiment: positive, neutral, or negative",
  "riskLevel": "low, medium, or high - risk of customer churn",
  "customerSatisfaction": "satisfied, neutral, or dissatisfied"
}`;

    const prompt = `Thread Info:
- Channel: ${threadInfo.channel}
- Status: ${threadInfo.status}
- Priority: ${threadInfo.priority}
- Total Messages: ${messages.length}

Conversation:
${conversationText}

Analyze this customer service conversation and provide the summary in the requested JSON format.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            keyPoints: { type: "array", items: { type: "string" } },
            nextAction: { type: "string" },
            sentiment: { type: "string" },
            riskLevel: { type: "string" },
            customerSatisfaction: { type: "string" }
          },
          required: ["summary", "keyPoints", "nextAction", "sentiment"]
        }
      },
      contents: prompt
    });

    const rawJson = response.text;
    if (rawJson) {
      try {
        const analysis: ThreadSummary = JSON.parse(rawJson);
        // Validate required fields
        if (analysis.summary && analysis.keyPoints && analysis.nextAction) {
          return analysis;
        } else {
          throw new Error("Invalid summary structure");
        }
      } catch (parseError) {
        console.error("JSON parse error for summary:", parseError, "Raw response:", rawJson?.substring(0, 200));
        throw parseError;
      }
    } else {
      throw new Error("Empty response from Gemini");
    }
  } catch (error) {
    console.error("Gemini thread summarization failed:", error);
    // Fallback summary
    return {
      summary: `Conversation thread with ${messages.length} messages discussing customer inquiry.`,
      keyPoints: [
        `${messages.length} total messages exchanged`,
        `Channel: ${threadInfo.channel}`,
        `Current status: ${threadInfo.status}`
      ],
      nextAction: threadInfo.status === 'open' ? "Respond to customer inquiry" : "Follow up if needed",
      sentiment: "neutral",
      riskLevel: "low",
      customerSatisfaction: "neutral"
    };
  }
}

export async function generateReplyForIndianSMB(messageText: string, context: string = ''): Promise<string[]> {
  try {
    const prompt = `You are a customer service assistant for an Indian small business. 
Generate 3 helpful reply suggestions for this customer message: "${messageText}"

Context: ${context}

Make the replies:
- Professional but warm
- Appropriate for Indian business culture
- Concise and actionable
- Use simple English that works for both English and Hindi speakers

Provide 3 different reply options as a JSON array of strings.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "array",
          items: { type: "string" }
        }
      },
      contents: prompt
    });

    const rawJson = response.text;
    if (rawJson) {
      try {
        const replies = JSON.parse(rawJson);
        // Validate it's an array of strings
        if (Array.isArray(replies) && replies.length > 0) {
          return replies.filter(r => typeof r === 'string' && r.trim().length > 0);
        } else {
          throw new Error("Invalid replies structure");
        }
      } catch (parseError) {
        console.error("JSON parse error for replies:", parseError, "Raw response:", rawJson?.substring(0, 200));
        throw parseError;
      }
    } else {
      throw new Error("Empty response from Gemini");
    }
  } catch (error) {
    console.error("Reply generation failed:", error);
    return [
      "Thank you for contacting us. We'll get back to you shortly.",
      "I understand your concern. Let me help you with this.",
      "Thank you for reaching out. How can I assist you today?"
    ];
  }
}