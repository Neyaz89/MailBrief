import { EmailSummary, EmailBriefResponse, EmailApiClient } from '@shared/email';

class EmailApiClientImpl implements EmailApiClient {
  private baseUrl = '/api';

  async fetchEmailSummary(): Promise<EmailSummary> {
    try {
      const response = await fetch(`${this.baseUrl}/emails/summary`);
      if (!response.ok) {
        throw new Error(`Failed to fetch email summary: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching email summary:', error);
      throw error;
    }
  }

  async fetchEmailBrief(): Promise<EmailBriefResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/emails/brief`);
      if (!response.ok) {
        throw new Error(`Failed to fetch email brief: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching email brief:', error);
      throw error;
    }
  }

  async markEmailAsRead(emailId: string): Promise<void> {
    try {
      const response = await fetch(`${this.baseUrl}/emails/${emailId}/read`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(`Failed to mark email as read: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error marking email as read:', error);
      throw error;
    }
  }

  async refreshEmails(): Promise<EmailSummary> {
    try {
      const response = await fetch(`${this.baseUrl}/emails/refresh`, {
        method: 'POST',
      });
      if (!response.ok) {
        throw new Error(`Failed to refresh emails: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error refreshing emails:', error);
      throw error;
    }
  }
}

export const emailApi = new EmailApiClientImpl();

// Error boundary for email data loading
export class EmailApiError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
    this.name = 'EmailApiError';
  }
}
