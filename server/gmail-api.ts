import { google } from 'googleapis';

const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI || `https://${process.env.REPLIT_DEV_DOMAIN || 'localhost:5000'}/api/auth/gmail/callback`;

// Gmail OAuth scopes needed for reading and sending emails
const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.compose',
  'https://www.googleapis.com/auth/userinfo.email'
];

export class GmailClient {
  private oauth2Client: any;
  private gmail: any;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      CLIENT_ID,
      CLIENT_SECRET,
      REDIRECT_URI
    );
    this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  /**
   * Generate OAuth2 authorization URL with CSRF protection
   */
  getAuthUrl(state: string): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: SCOPES,
      prompt: 'consent select_account', // Forces refresh token + account selection
      state: state, // CSRF protection
      redirect_uri: REDIRECT_URI, // Explicitly set redirect URI
    });
  }

  /**
   * Exchange authorization code for tokens
   */
  async getTokens(code: string) {
    const { tokens } = await this.oauth2Client.getToken(code);
    return tokens;
  }

  /**
   * Set credentials for API calls
   */
  setCredentials(tokens: any) {
    this.oauth2Client.setCredentials(tokens);
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshToken(refreshToken: string) {
    this.oauth2Client.setCredentials({
      refresh_token: refreshToken
    });
    
    const { credentials } = await this.oauth2Client.refreshAccessToken();
    return credentials;
  }

  /**
   * Get user's Gmail profile information
   */
  async getProfile() {
    const response = await this.gmail.users.getProfile({ userId: 'me' });
    return response.data;
  }

  /**
   * List Gmail threads with optional query
   */
  async listThreads(query?: string, maxResults: number = 50, pageToken?: string) {
    const params: any = {
      userId: 'me',
      maxResults,
    };

    if (query) params.q = query;
    if (pageToken) params.pageToken = pageToken;

    const response = await this.gmail.users.threads.list(params);
    return response.data;
  }

  /**
   * Get specific Gmail thread with all messages
   */
  async getThread(threadId: string) {
    const response = await this.gmail.users.threads.get({
      userId: 'me',
      id: threadId,
      format: 'full'
    });
    return response.data;
  }

  /**
   * Get specific Gmail message
   */
  async getMessage(messageId: string) {
    const response = await this.gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full'
    });
    return response.data;
  }

  /**
   * Download Gmail attachment
   */
  async getAttachment(messageId: string, attachmentId: string) {
    const response = await this.gmail.users.messages.attachments.get({
      userId: 'me',
      messageId: messageId,
      id: attachmentId
    });
    
    // Gmail API returns base64url-encoded data
    const attachmentData = response.data.data;
    const buffer = Buffer.from(attachmentData, 'base64url');
    
    return {
      data: buffer,
      size: response.data.size
    };
  }

  /**
   * Send an email
   */
  async sendEmail(emailData: {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    textContent?: string;
    htmlContent?: string;
    threadId?: string;
    attachments?: Array<{
      filename: string;
      content: Buffer;
      contentType: string;
    }>;
  }) {
    const { to, cc, bcc, subject, textContent, htmlContent, threadId, attachments } = emailData;

    // Build email headers
    const headers = [
      `To: ${to.join(', ')}`,
      `Subject: ${subject}`,
    ];

    if (cc && cc.length > 0) {
      headers.push(`Cc: ${cc.join(', ')}`);
    }

    if (bcc && bcc.length > 0) {
      headers.push(`Bcc: ${bcc.join(', ')}`);
    }

    // Build email body
    let emailBody = headers.join('\r\n');
    emailBody += '\r\n\r\n';

    if (htmlContent) {
      emailBody += `Content-Type: text/html; charset=utf-8\r\n\r\n${htmlContent}`;
    } else {
      emailBody += textContent || '';
    }

    // Base64 encode the email
    const encodedEmail = Buffer.from(emailBody).toString('base64url');

    const sendParams: any = {
      userId: 'me',
      requestBody: {
        raw: encodedEmail,
      },
    };

    if (threadId) {
      sendParams.requestBody.threadId = threadId;
    }

    const response = await this.gmail.users.messages.send(sendParams);
    return response.data;
  }

  /**
   * Get Gmail history for incremental sync
   */
  async getHistory(startHistoryId: string) {
    const response = await this.gmail.users.history.list({
      userId: 'me',
      startHistoryId,
    });
    return response.data;
  }

  /**
   * Watch Gmail mailbox for changes (webhook setup)
   */
  async watchMailbox(topicName: string) {
    const response = await this.gmail.users.watch({
      userId: 'me',
      requestBody: {
        topicName,
        labelIds: ['INBOX'], // Only watch inbox
      },
    });
    return response.data;
  }

  /**
   * Stop watching Gmail mailbox
   */
  async stopWatch() {
    await this.gmail.users.stop({ userId: 'me' });
  }

  /**
   * Parse email headers to extract recipients, subject, etc.
   */
  parseEmailHeaders(headers: any[]) {
    const headerMap: { [key: string]: string } = {};
    
    headers.forEach((header: any) => {
      headerMap[header.name.toLowerCase()] = header.value;
    });

    return {
      to: this.parseEmailAddresses(headerMap['to'] || ''),
      cc: this.parseEmailAddresses(headerMap['cc'] || ''),
      bcc: this.parseEmailAddresses(headerMap['bcc'] || ''),
      from: headerMap['from'] || '',
      subject: headerMap['subject'] || '',
      date: headerMap['date'] || '',
      messageId: headerMap['message-id'] || '',
    };
  }

  /**
   * Parse email addresses from header string
   */
  parseEmailAddresses(addressString: string): string[] {
    if (!addressString) return [];
    
    // Simple email extraction - could be enhanced for complex formats
    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
    return addressString.match(emailRegex) || [];
  }

  /**
   * Extract email content from Gmail message parts
   */
  extractEmailContent(payload: any): { textContent: string; htmlContent: string; attachments: any[] } {
    let textContent = '';
    let htmlContent = '';
    const attachments: any[] = [];

    const extractParts = (parts: any[]) => {
      parts.forEach((part: any) => {
        if (part.parts) {
          extractParts(part.parts);
        } else {
          const mimeType = part.mimeType;
          const body = part.body;

          if (mimeType === 'text/plain' && body.data) {
            textContent += Buffer.from(body.data, 'base64').toString('utf-8');
          } else if (mimeType === 'text/html' && body.data) {
            htmlContent += Buffer.from(body.data, 'base64').toString('utf-8');
          } else if (part.filename && body.attachmentId) {
            attachments.push({
              filename: part.filename,
              mimeType,
              attachmentId: body.attachmentId,
              size: body.size,
            });
          }
        }
      });
    };

    if (payload.parts) {
      extractParts(payload.parts);
    } else if (payload.body.data) {
      // Single part message
      if (payload.mimeType === 'text/plain') {
        textContent = Buffer.from(payload.body.data, 'base64').toString('utf-8');
      } else if (payload.mimeType === 'text/html') {
        htmlContent = Buffer.from(payload.body.data, 'base64').toString('utf-8');
      }
    }

    return { textContent, htmlContent, attachments };
  }
}

export const gmailClient = new GmailClient();