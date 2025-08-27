// Gmail API Response Types
export interface GmailMessage {
  id: string;
  threadId: string;
  labelIds: string[];
  snippet: string;
  payload: {
    headers: Array<{
      name: string;
      value: string;
    }>;
    parts?: Array<{
      mimeType: string;
      body: {
        data?: string;
        size: number;
      };
    }>;
    body: {
      data?: string;
      size: number;
    };
  };
  sizeEstimate: number;
  historyId: string;
  internalDate: string;
}

export interface GmailThread {
  id: string;
  historyId: string;
  messages: GmailMessage[];
}

export interface GmailListResponse {
  messages: Array<{
    id: string;
    threadId: string;
  }>;
  nextPageToken?: string;
  resultSizeEstimate: number;
}

export interface GmailProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
  historyId: string;
}

// Converted Email Types (from Gmail to our app format)
export interface ProcessedEmail {
  id: string;
  subject: string;
  sender: string;
  senderEmail: string;
  priority: 'urgent' | 'important' | 'fyi';
  timestamp: Date;
  snippet: string;
  isRead: boolean;
  labels: string[];
  threadId: string;
  bodyPreview: string;
}

export interface EmailSummary {
  urgentCount: number;
  importantCount: number;
  fyiCount: number;
  totalCount: number;
  lastUpdated: Date;
  hasNewEmails: boolean;
  userEmail: string;
}

export interface AuthUser {
  email: string;
  name: string;
  picture: string;
  accessToken: string;
  refreshToken?: string;
  expiresAt: number;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isLoading: boolean;
  error: string | null;
}

// Gmail API Client Interface
export interface GmailApiClient {
  authenticate(): Promise<AuthUser>;
  getProfile(): Promise<GmailProfile>;
  listMessages(query?: string, maxResults?: number): Promise<GmailListResponse>;
  getMessage(messageId: string): Promise<GmailMessage>;
  markAsRead(messageId: string): Promise<void>;
  refreshToken(): Promise<AuthUser>;
  logout(): void;
}

// Email Processing Utils
export interface EmailProcessor {
  processGmailMessage(message: GmailMessage): ProcessedEmail;
  categorizeEmail(email: ProcessedEmail): 'urgent' | 'important' | 'fyi';
  generateSummary(emails: ProcessedEmail[]): EmailSummary;
}
