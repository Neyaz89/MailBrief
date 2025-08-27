import {
  GmailApiClient,
  GmailMessage,
  GmailListResponse,
  GmailProfile,
  ProcessedEmail,
  EmailSummary,
  AuthUser,
  EmailProcessor
} from '@shared/gmail';

class GmailApiClientImpl implements GmailApiClient {
  private baseUrl = 'https://gmail.googleapis.com/gmail/v1';
  private accessToken: string | null = null;

  constructor() {
    // Initialize with stored token if available
    const storedUser = localStorage.getItem('gmail_auth_user');
    if (storedUser) {
      try {
        const user: AuthUser = JSON.parse(storedUser);
        this.accessToken = user.accessToken;
      } catch (error) {
        console.error('Error parsing stored user:', error);
      }
    }
  }

  setAccessToken(token: string): void {
    this.accessToken = token;
  }

  private async makeRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    if (!this.accessToken) {
      throw new Error('No access token available');
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Authentication failed. Please log in again.');
      }
      throw new Error(`Gmail API request failed: ${response.statusText}`);
    }

    return response.json();
  }

  async authenticate(): Promise<AuthUser> {
    // This method is handled by the AuthContext
    throw new Error('Authentication should be handled by AuthContext');
  }

  async getProfile(): Promise<GmailProfile> {
    return this.makeRequest<GmailProfile>('/users/me/profile');
  }

  async listMessages(query: string = '', maxResults: number = 50, pageToken?: string): Promise<GmailListResponse> {
    const params = new URLSearchParams({
      maxResults: String(Math.min(Math.max(maxResults, 1), 500)),
      ...(query && { q: query }),
      ...(pageToken && { pageToken }),
    });
    return this.makeRequest<GmailListResponse>(`/users/me/messages?${params}`);
  }

  async getMessage(messageId: string): Promise<GmailMessage> {
    return this.makeRequest<GmailMessage>(`/users/me/messages/${messageId}`);
  }

  async markAsRead(messageId: string): Promise<void> {
    await this.makeRequest(`/users/me/messages/${messageId}/modify`, {
      method: 'POST',
      body: JSON.stringify({
        removeLabelIds: ['UNREAD']
      }),
    });
  }

  async refreshToken(): Promise<AuthUser> {
    // This method is handled by the AuthContext
    throw new Error('Token refresh should be handled by AuthContext');
  }

  logout(): void {
    this.accessToken = null;
    localStorage.removeItem('gmail_auth_user');
  }
}

class EmailProcessorImpl implements EmailProcessor {
  processGmailMessage(message: GmailMessage): ProcessedEmail {
    const headers = message.payload.headers;
    const subject = this.getHeader(headers, 'Subject') || 'No Subject';
    const from = this.getHeader(headers, 'From') || 'Unknown Sender';
    const date = this.getHeader(headers, 'Date') || message.internalDate;

    // Extract sender name and email
    const senderMatch = from.match(/^(.*?)\s*<(.+?)>$/) || [null, from, from];
    const senderName = senderMatch[1]?.trim() || from;
    const senderEmail = senderMatch[2]?.trim() || from;

    // Check if email is read
    const isRead = !message.labelIds.includes('UNREAD');

    // Get body preview
    const bodyPreview = this.extractBodyPreview(message);

    const processedEmail: ProcessedEmail = {
      id: message.id,
      subject,
      sender: senderName,
      senderEmail,
      priority: 'fyi', // Will be set by categorizeEmail
      timestamp: new Date(parseInt(message.internalDate)),
      snippet: message.snippet,
      isRead,
      labels: message.labelIds,
      threadId: message.threadId,
      bodyPreview,
    };

    // Categorize the email
    processedEmail.priority = this.categorizeEmail(processedEmail);

    return processedEmail;
  }

  categorizeEmail(email: ProcessedEmail): 'urgent' | 'important' | 'fyi' {
    const subject = email.subject.toLowerCase();
    const snippet = email.snippet.toLowerCase();
    const sender = email.senderEmail.toLowerCase();

    // Urgent keywords and patterns
    const urgentKeywords = [
      'urgent', 'asap', 'emergency', 'critical', 'immediate', 'deadline',
      'expires today', 'action required', 'needs attention', 'time sensitive'
    ];

    // Important keywords and patterns
    const importantKeywords = [
      'important', 'priority', 'meeting', 'conference', 'interview',
      'proposal', 'contract', 'invoice', 'payment', 'security',
      'password', 'account', 'verification'
    ];

    // Check for urgent patterns
    if (urgentKeywords.some(keyword => 
      subject.includes(keyword) || snippet.includes(keyword)
    )) {
      return 'urgent';
    }

    // Check for important senders (common business domains)
    const importantDomains = [
      'noreply', 'admin', 'support', 'security', 'billing',
      'hr', 'payroll', 'legal', 'compliance'
    ];

    if (importantDomains.some(domain => sender.includes(domain))) {
      return 'important';
    }

    // Check for important keywords
    if (importantKeywords.some(keyword => 
      subject.includes(keyword) || snippet.includes(keyword)
    )) {
      return 'important';
    }

    // Check if email is in IMPORTANT label
    if (email.labels.includes('IMPORTANT')) {
      return 'important';
    }

    // Check if email is in CATEGORY_PROMOTIONS or CATEGORY_SOCIAL (less priority)
    if (email.labels.includes('CATEGORY_PROMOTIONS') || 
        email.labels.includes('CATEGORY_SOCIAL')) {
      return 'fyi';
    }

    // Default to FYI
    return 'fyi';
  }

  generateSummary(emails: ProcessedEmail[]): EmailSummary {
    const urgentEmails = emails.filter(email => email.priority === 'urgent');
    const importantEmails = emails.filter(email => email.priority === 'important');
    const fyiEmails = emails.filter(email => email.priority === 'fyi');

    const unreadEmails = emails.filter(email => !email.isRead);
    const hasNewEmails = unreadEmails.length > 0;

    // Get the most recent email timestamp
    const latestTimestamp = emails.reduce((latest, email) => {
      return email.timestamp > latest ? email.timestamp : latest;
    }, new Date(0));

    return {
      urgentCount: urgentEmails.length,
      importantCount: importantEmails.length,
      fyiCount: fyiEmails.length,
      totalCount: emails.length,
      lastUpdated: latestTimestamp,
      hasNewEmails,
      userEmail: '', // Will be set by the calling component
    };
  }

  private getHeader(headers: Array<{ name: string; value: string }>, name: string): string | null {
    const header = headers.find(h => h.name.toLowerCase() === name.toLowerCase());
    return header ? header.value : null;
  }

  private extractBodyPreview(message: GmailMessage): string {
    try {
      // Try to get text from body
      if (message.payload.body.data) {
        return this.decodeBase64(message.payload.body.data);
      }

      // Try to get text from parts
      if (message.payload.parts) {
        for (const part of message.payload.parts) {
          if (part.mimeType === 'text/plain' && part.body.data) {
            return this.decodeBase64(part.body.data);
          }
        }
      }

      // Fallback to snippet
      return message.snippet;
    } catch (error) {
      console.error('Error extracting body preview:', error);
      return message.snippet;
    }
  }

  private decodeBase64(data: string): string {
    try {
      // Gmail API returns base64url encoded data
      const base64 = data.replace(/-/g, '+').replace(/_/g, '/');
      return atob(base64);
    } catch (error) {
      console.error('Error decoding base64:', error);
      return '';
    }
  }
}

// Create singleton instances
export const gmailApi = new GmailApiClientImpl();
export const emailProcessor = new EmailProcessorImpl();

// Email service class that combines Gmail API and processing
export class EmailService {
  private gmailApi: GmailApiClientImpl;
  private processor: EmailProcessorImpl;

  constructor() {
    this.gmailApi = gmailApi;
    this.processor = emailProcessor;
  }

  setAccessToken(token: string): void {
    this.gmailApi.setAccessToken(token);
  }

  private getTodayQuery(): string {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const epoch = Math.floor(start.getTime() / 1000);
    return `after:${epoch}`; // all messages from today (local time)
  }

  async fetchEmailSummary(): Promise<EmailSummary> {
    try {
      const emails = await this.fetchDetailedEmails();
      if (!emails || emails.length === 0) {
        return {
          urgentCount: 0,
          importantCount: 0,
          fyiCount: 0,
          totalCount: 0,
          lastUpdated: new Date(),
          hasNewEmails: false,
          userEmail: '',
        };
      }
      const summary = this.processor.generateSummary(emails);
      try {
        const profile = await this.gmailApi.getProfile();
        summary.userEmail = profile.emailAddress;
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
      return summary;
    } catch (error) {
      console.error('Error fetching email summary:', error);
      throw error;
    }
  }

  async fetchDetailedEmails(): Promise<ProcessedEmail[]> {
    try {
      const query = this.getTodayQuery();
      const allMessageIds: { id: string; threadId: string }[] = [];
      let pageToken: string | undefined = undefined;
      let pages = 0;
      const maxPages = 10; // safety cap

      do {
        const page = await this.gmailApi.listMessages(query, 100, pageToken);
        if (page.messages) allMessageIds.push(...page.messages);
        pageToken = page.nextPageToken;
        pages += 1;
      } while (pageToken && pages < maxPages);

      if (allMessageIds.length === 0) return [];

      const batchSize = 10;
      const processedEmails: ProcessedEmail[] = [];
      for (let i = 0; i < allMessageIds.length; i += batchSize) {
        const batch = allMessageIds.slice(i, i + batchSize);
        try {
          const batchMessages = await Promise.all(batch.map(msg => this.gmailApi.getMessage(msg.id)));
          processedEmails.push(...batchMessages.map(msg => this.processor.processGmailMessage(msg)));
        } catch (error) {
          console.error('Error processing batch:', error);
        }
      }
      return processedEmails;
    } catch (error) {
      console.error('Error fetching detailed emails:', error);
      throw error;
    }
  }
}

export const emailService = new EmailService();
