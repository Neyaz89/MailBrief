import { RequestHandler } from 'express';
import { AuthUser } from '@shared/gmail';

interface GoogleTokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
  token_type: string;
}

interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email: boolean;
  name: string;
  given_name: string;
  family_name: string;
  picture: string;
  locale: string;
}

// OAuth callback handler
export const handleOAuthCallback: RequestHandler = async (req, res) => {
  try {
    const { code, redirectUri: clientRedirectUri } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code is required' });
    }

    const clientId = process.env.VITE_GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    const redirectUri = (typeof clientRedirectUri === 'string' && clientRedirectUri.length > 0)
      ? clientRedirectUri
      : (process.env.VITE_OAUTH_REDIRECT_URI || `${process.env.VITE_APP_URL}/auth/callback`);

    if (!clientId || !clientSecret) {
      return res.status(500).json({ 
        error: 'OAuth credentials not configured. Please check your environment variables.' 
      });
    }

    // Exchange authorization code for access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResponse.ok) {
      let detail: any;
      try {
        detail = await tokenResponse.json();
      } catch {
        detail = await tokenResponse.text();
      }
      console.error('Token exchange failed:', detail);
      return res.status(400).json({ error: 'Failed to exchange authorization code', detail });
    }

    const tokens: GoogleTokenResponse = await tokenResponse.json();

    // Get user information
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
      headers: {
        'Authorization': `Bearer ${tokens.access_token}`,
      },
    });

    if (!userInfoResponse.ok) {
      return res.status(400).json({ error: 'Failed to get user information' });
    }

    const userInfo: GoogleUserInfo = await userInfoResponse.json();

    // Create user object
    const user: AuthUser = {
      email: userInfo.email,
      name: userInfo.name,
      picture: userInfo.picture,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiresAt: Date.now() + (tokens.expires_in * 1000),
    };

    res.json(user);
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Authentication failed' 
    });
  }
};

// Token refresh handler
export const handleTokenRefresh: RequestHandler = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required' });
    }

    const clientId = process.env.VITE_GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
      return res.status(500).json({ 
        error: 'OAuth credentials not configured' 
      });
    }

    // Refresh the access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'refresh_token',
      }),
    });

    if (!tokenResponse.ok) {
      const error = await tokenResponse.text();
      console.error('Token refresh failed:', error);
      return res.status(401).json({ error: 'Failed to refresh token' });
    }

    const tokens: GoogleTokenResponse = await tokenResponse.json();

    // Get updated user information
    const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v1/userinfo', {
      headers: {
        'Authorization': `Bearer ${tokens.access_token}`,
      },
    });

    if (!userInfoResponse.ok) {
      return res.status(400).json({ error: 'Failed to get user information' });
    }

    const userInfo: GoogleUserInfo = await userInfoResponse.json();

    // Create updated user object
    const user: AuthUser = {
      email: userInfo.email,
      name: userInfo.name,
      picture: userInfo.picture,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token || refreshToken, // Keep old refresh token if new one not provided
      expiresAt: Date.now() + (tokens.expires_in * 1000),
    };

    res.json(user);
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Token refresh failed' 
    });
  }
};

// Logout handler
export const handleLogout: RequestHandler = async (req, res) => {
  try {
    const { accessToken } = req.body;

    if (accessToken) {
      // Revoke the token with Google
      await fetch(`https://oauth2.googleapis.com/revoke?token=${accessToken}`, {
        method: 'POST',
      }).catch(console.error); // Don't fail logout if revoke fails
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ 
      error: error instanceof Error ? error.message : 'Logout failed' 
    });
  }
};
