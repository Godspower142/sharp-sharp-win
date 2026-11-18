export interface AuthRequestContext {
  ip: string;
  userAgent?: string;
  captchaToken?: string;
  mode?: 'signin' | 'signup';
  appUrl?: string;
}

export interface AuthRequestResult {
  success: boolean;
  message: string;
  code?: string;
  error?: string;
  retryAfterSeconds?: number;
  expiresInSeconds?: number;
}

export interface AuthVerifyContext {
  ip: string;
  userAgent?: string;
}

export interface AuthVerifyResult {
  success: boolean;
  message: string;
  error?: string;
  locked?: boolean;
  retryAfterSeconds?: number;
  session?: {
    userId: string;
    email?: string;
    role?: string;
  };
}

/**
 * Pluggable identity provider interface.
 * Allows adding PhoneAuthMethod later without changing callers.
 */
export interface AuthMethod {
  readonly type: 'email' | 'phone';
  requestCode(identifier: string, context: AuthRequestContext): Promise<AuthRequestResult>;
  verifyCode(identifier: string, code: string, context: AuthVerifyContext): Promise<AuthVerifyResult>;
}
