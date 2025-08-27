export interface EmailData {
  id: string;
  subject: string;
  sender: string;
  priority: 'urgent' | 'important' | 'fyi';
  timestamp: Date;
  snippet: string;
  isRead: boolean;
}

export interface EmailSummary {
  urgentCount: number;
  importantCount: number;
  fyiCount: number;
  totalCount: number;
  lastUpdated: Date;
  hasNewEmails: boolean;
}

export interface BriefStatus {
  isAvailable: boolean;
  isPlaying: boolean;
  progress: number;
  duration: number;
  lastGenerated: Date;
}

export interface EmailBriefResponse {
  summary: EmailSummary;
  briefStatus: BriefStatus;
  emails: EmailData[];
}

export interface EmailApiClient {
  fetchEmailSummary(): Promise<EmailSummary>;
  fetchEmailBrief(): Promise<EmailBriefResponse>;
  markEmailAsRead(emailId: string): Promise<void>;
  refreshEmails(): Promise<EmailSummary>;
}
