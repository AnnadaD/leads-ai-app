import { storage } from "./storage";
import { db } from "./db";
import { whatsappConfigs } from "../shared/schema";
import { eq, and } from "drizzle-orm";

interface WhatsAppMessageResponse {
  messaging_product: string;
  contacts: Array<{
    input: string;
    wa_id: string;
  }>;
  messages: Array<{
    id: string;
  }>;
}

export class WhatsAppSender {
  static async sendMessage(
    phoneNumberId: string,
    accessToken: string,
    to: string,
    message: string,
  ): Promise<WhatsAppMessageResponse | null> {
    try {
      const url = `https://graph.facebook.com/v17.0/${phoneNumberId}/messages`;

      const payload = {
        messaging_product: "whatsapp",
        to: to.replace(/^\+/, ""), // Remove + prefix if present
        type: "text",
        text: {
          body: message,
        },
      };

      console.log("Sending WhatsApp message:", {
        to: payload.to,
        message: payload.text.body,
        url,
      });

      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error("WhatsApp API error:", response.status, errorText);
        throw new Error(
          `WhatsApp API error: ${response.status} - ${errorText}`,
        );
      }

      const result = (await response.json()) as WhatsAppMessageResponse;
      console.log("WhatsApp message sent successfully:", result);

      return result;
    } catch (error) {
      console.error("Failed to send WhatsApp message:", error);
      return null;
    }
  }

  static async sendMessageToCustomer(
    customerId: string,
    message: string,
    userId: string,
  ): Promise<WhatsAppMessageResponse | null> {
    try {
      // Get customer phone number
      const customer = await storage.getCustomer(customerId);
      if (!customer?.phone) {
        console.error("Customer phone not found:", customerId);
        return null;
      }

      // Get any active WhatsApp config (we'll use the first one found)
      const configs = await db
        .select()
        .from(whatsappConfigs)
        .where(
          and(
            eq(whatsappConfigs.userId, userId),
            eq(whatsappConfigs.isActive, true),
          ),
        );

      if (configs.length === 0) {
        console.error(
          "No active WhatsApp configuration found for user:",
          userId,
        );
        return null;
      }

      const config = configs[0];

      console.log(
        "Using WhatsApp config for user:",
        userId,
        "phoneNumberId:",
        config.phoneNumberId,
      );

      return await WhatsAppSender.sendMessage(
        config.phoneNumberId,
        config.accessToken,
        customer.phone,
        message,
      );
    } catch (error) {
      console.error("Failed to send message to customer:", error);
      return null;
    }
  }
}
