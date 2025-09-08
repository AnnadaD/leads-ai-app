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
      const analysis: MessageAnalysis = JSON.parse(rawJson);
      return analysis;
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
      return JSON.parse(rawJson);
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