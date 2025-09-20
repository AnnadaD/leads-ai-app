import { gmailClient } from './gmail-api';
import { storage } from './storage';
import type { InsertThread, InsertMessage } from '@shared/schema';

export class GmailSyncService {
  
  /**
   * Sync Gmail emails for a specific user
   */
  async syncUserEmails(userId: string, options: {
    maxResults?: number;
    syncAll?: boolean;
  } = {}) {
    try {
      console.log(`Starting Gmail sync for user ${userId}`);
      
      // Get user's Gmail configuration
      const gmailConfig = await storage.getUserGmailConfig(userId);
      
      if (!gmailConfig.isConnected || !gmailConfig.gmailAccessToken) {
        throw new Error('Gmail not connected for this user');
      }

      // Set credentials for Gmail API
      gmailClient.setCredentials({
        access_token: gmailConfig.gmailAccessToken,
        refresh_token: gmailConfig.gmailRefreshToken,
      });

      // Check if token needs refresh
      if (gmailConfig.gmailTokenExpiry && gmailConfig.gmailTokenExpiry < new Date()) {
        console.log('Refreshing Gmail access token...');
        await this.refreshUserToken(userId, gmailConfig.gmailRefreshToken!);
      }

      // Fetch Gmail threads
      const maxResults = options.maxResults || 50;
      const threadsResponse = await gmailClient.listThreads(undefined, maxResults);
      
      if (!threadsResponse.threads) {
        console.log('No Gmail threads found');
        return { synced: 0, errors: 0 };
      }

      console.log(`Found ${threadsResponse.threads.length} Gmail threads to process`);

      let syncedCount = 0;
      let errorCount = 0;

      // Process each Gmail thread
      for (const gmailThread of threadsResponse.threads) {
        try {
          await this.processGmailThread(userId, gmailThread.id!);
          syncedCount++;
        } catch (error) {
          console.error(`Error processing Gmail thread ${gmailThread.id}:`, error);
          errorCount++;
        }
      }

      console.log(`Gmail sync completed: ${syncedCount} synced, ${errorCount} errors`);
      return { synced: syncedCount, errors: errorCount };

    } catch (error) {
      console.error('Gmail sync failed:', error);
      throw error;
    }
  }

  /**
   * Process a single Gmail thread and convert to CRM format
   */
  private async processGmailThread(userId: string, gmailThreadId: string) {
    try {
      // Get full Gmail thread data
      const gmailThread = await gmailClient.getThread(gmailThreadId);
      
      if (!gmailThread.messages || gmailThread.messages.length === 0) {
        console.log(`No messages in Gmail thread ${gmailThreadId}`);
        return;
      }

      // Extract thread subject from first message
      const firstMessage = gmailThread.messages[0];
      const headers = gmailClient.parseEmailHeaders(firstMessage.payload?.headers || []);
      const threadSubject = headers.subject || 'No Subject';

      // Determine customer email from the thread
      const customerEmail = this.extractCustomerEmail(gmailThread.messages, userId);
      
      if (!customerEmail) {
        console.log(`Could not determine customer email for thread ${gmailThreadId}`);
        return;
      }

      // Get or create customer
      const customer = await this.getOrCreateCustomer(customerEmail);

      // Check if thread already exists in CRM
      let crmThread = await this.getCrmThreadByGmailId(userId, gmailThreadId);
      
      if (!crmThread) {
        // Create new CRM thread
        const threadData: InsertThread = {
          userId,
          customerId: customer.id,
          channel: 'email',
          subject: threadSubject,
          status: 'open',
          priority: 'p2',
          tags: ['gmail'],
          unreadCount: 0,
          gmailThreadId: gmailThreadId,
          emailSubject: threadSubject,
        };

        crmThread = await storage.createThread(userId, threadData);
        console.log(`Created new CRM thread ${crmThread.id} for Gmail thread ${gmailThreadId}`);
      }

      // Process each message in the Gmail thread
      for (const gmailMessage of gmailThread.messages) {
        await this.processGmailMessage(userId, crmThread.id, customer.id, gmailMessage);
      }

      // Update thread's last updated time
      await storage.updateThread(userId, crmThread.id, {
        lastUpdated: new Date(),
      });

    } catch (error) {
      console.error(`Error processing Gmail thread ${gmailThreadId}:`, error);
      throw error;
    }
  }

  /**
   * Process a single Gmail message and convert to CRM format
   */
  private async processGmailMessage(userId: string, threadId: string, customerId: string, gmailMessage: any) {
    try {
      // Check if message already exists in CRM
      const existingMessage = await this.getCrmMessageByGmailId(userId, gmailMessage.id);
      if (existingMessage) {
        console.log(`Message ${gmailMessage.id} already exists in CRM`);
        return;
      }

      // Parse message headers
      const headers = gmailClient.parseEmailHeaders(gmailMessage.payload?.headers || []);
      
      // Extract message content
      const content = gmailClient.extractEmailContent(gmailMessage.payload);
      
      // Determine sender (business vs customer)
      const gmailConfig = await storage.getUserGmailConfig(userId);
      const isFromBusiness = headers.from.includes(gmailConfig.gmailEmail || '');
      
      // Create CRM message
      const messageData: InsertMessage = {
        userId,
        threadId,
        customerId,
        channel: 'email',
        from: isFromBusiness ? 'business' : 'customer',
        text: content.textContent || content.htmlContent || '',
        htmlContent: content.htmlContent || undefined,
        gmailMessageId: gmailMessage.id,
        emailTo: headers.to,
        emailCc: headers.cc,
        emailBcc: headers.bcc,
        attachments: content.attachments.length > 0 ? content.attachments : undefined,
        timestamp: new Date(parseInt(gmailMessage.internalDate)),
        metadata: {
          messageId: headers.messageId,
          date: headers.date,
          gmailLabels: gmailMessage.labelIds,
        },
      };

      const crmMessage = await storage.createMessage(userId, messageData);
      console.log(`Created CRM message ${crmMessage.id} for Gmail message ${gmailMessage.id}`);

    } catch (error) {
      console.error(`Error processing Gmail message ${gmailMessage.id}:`, error);
      throw error;
    }
  }

  /**
   * Extract customer email from Gmail thread messages
   */
  private extractCustomerEmail(gmailMessages: any[], userGmailEmail: string): string | null {
    for (const message of gmailMessages) {
      const headers = gmailClient.parseEmailHeaders(message.payload?.headers || []);
      
      // Look for emails that are not from the business user
      const fromEmails = headers.from ? gmailClient.parseEmailAddresses(headers.from) : [];
      const customerEmails = fromEmails.filter(email => 
        email !== userGmailEmail && !email.includes('noreply') && !email.includes('no-reply')
      );
      
      if (customerEmails.length > 0) {
        return customerEmails[0];
      }
      
      // Also check 'to' field for outbound emails
      const toEmails = headers.to || [];
      const externalEmails = toEmails.filter(email => 
        email !== userGmailEmail && !email.includes('noreply') && !email.includes('no-reply')
      );
      
      if (externalEmails.length > 0) {
        return externalEmails[0];
      }
    }
    
    return null;
  }

  /**
   * Get or create customer by email
   */
  private async getOrCreateCustomer(email: string) {
    try {
      // Try to find existing customer by email
      const customers = await storage.getCustomers();
      const existingCustomer = customers.find(c => c.email === email);
      
      if (existingCustomer) {
        return existingCustomer;
      }

      // Create new customer
      const customerData = {
        name: email.split('@')[0], // Use email prefix as initial name
        email: email,
        locale: 'en' as const,
        labels: ['gmail'],
        kycStatus: 'unknown' as const,
      };

      const newCustomer = await storage.createCustomer(customerData);
      console.log(`Created new customer ${newCustomer.id} for email ${email}`);
      
      return newCustomer;
    } catch (error) {
      console.error(`Error getting/creating customer for email ${email}:`, error);
      throw error;
    }
  }

  /**
   * Get CRM thread by Gmail thread ID
   */
  private async getCrmThreadByGmailId(userId: string, gmailThreadId: string) {
    try {
      const threads = await storage.getThreads(userId, { limit: 1000 });
      return threads.find(t => t.gmailThreadId === gmailThreadId);
    } catch (error) {
      console.error(`Error finding CRM thread for Gmail thread ${gmailThreadId}:`, error);
      return null;
    }
  }

  /**
   * Get CRM message by Gmail message ID
   */
  private async getCrmMessageByGmailId(userId: string, gmailMessageId: string) {
    try {
      // This is a simplified check - in a production system you'd want a more efficient query
      const threads = await storage.getThreads(userId, { limit: 100 });
      
      for (const thread of threads) {
        const messages = await storage.getMessagesByThread(userId, thread.id);
        const existingMessage = messages.find(m => m.gmailMessageId === gmailMessageId);
        if (existingMessage) {
          return existingMessage;
        }
      }
      
      return null;
    } catch (error) {
      console.error(`Error finding CRM message for Gmail message ${gmailMessageId}:`, error);
      return null;
    }
  }

  /**
   * Refresh user's Gmail access token
   */
  private async refreshUserToken(userId: string, refreshToken: string) {
    try {
      const newTokens = await gmailClient.refreshToken(refreshToken);
      
      if (newTokens.access_token) {
        const gmailConfig = await storage.getUserGmailConfig(userId);
        
        await storage.updateUserGmailTokens(userId, {
          gmailAccessToken: newTokens.access_token,
          gmailRefreshToken: newTokens.refresh_token || refreshToken,
          gmailTokenExpiry: newTokens.expiry_date ? new Date(newTokens.expiry_date) : new Date(Date.now() + 3600000),
          gmailConnected: true,
          gmailEmail: gmailConfig.gmailEmail || '',
          gmailHistoryId: gmailConfig.gmailHistoryId || '',
        });
        
        console.log(`Refreshed Gmail tokens for user ${userId}`);
      }
    } catch (error) {
      console.error(`Error refreshing Gmail token for user ${userId}:`, error);
      throw error;
    }
  }

  /**
   * Send email through Gmail API
   */
  async sendEmail(userId: string, emailData: {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    textContent?: string;
    htmlContent?: string;
    threadId?: string; // CRM thread ID
    gmailThreadId?: string; // Gmail thread ID for replies
  }) {
    try {
      // Get user's Gmail configuration
      const gmailConfig = await storage.getUserGmailConfig(userId);
      
      if (!gmailConfig.isConnected || !gmailConfig.gmailAccessToken) {
        throw new Error('Gmail not connected for this user');
      }

      // Set credentials for Gmail API
      gmailClient.setCredentials({
        access_token: gmailConfig.gmailAccessToken,
        refresh_token: gmailConfig.gmailRefreshToken,
      });

      // Send email through Gmail API
      const sentMessage = await gmailClient.sendEmail({
        to: emailData.to,
        cc: emailData.cc,
        bcc: emailData.bcc,
        subject: emailData.subject,
        textContent: emailData.textContent,
        htmlContent: emailData.htmlContent,
        threadId: emailData.gmailThreadId, // Gmail thread ID for replies
      });

      console.log(`Email sent successfully via Gmail API: ${sentMessage.id}`);
      return sentMessage;

    } catch (error) {
      console.error('Error sending email via Gmail:', error);
      throw error;
    }
  }
}

export const gmailSyncService = new GmailSyncService();