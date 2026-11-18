import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import type { EmailOtpType } from '@supabase/supabase-js';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');
  const tokenHash = requestUrl.searchParams.get('token_hash');
  const type = requestUrl.searchParams.get('type') as EmailOtpType | null;
  const next = requestUrl.searchParams.get('next') || '/';

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key';

  if (code) {
    const response = NextResponse.redirect(new URL(next, request.url));
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax',
              path: '/',
            })
          );
        },
      },
    });
    await supabase.auth.exchangeCodeForSession(code);
    return response;
  }

  if (tokenHash && type) {
    const response = NextResponse.redirect(new URL(next, request.url));
    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, {
              ...options,
              httpOnly: true,
              secure: process.env.NODE_ENV === 'production',
              sameSite: 'lax',
              path: '/',
            })
          );
        },
      },
    });
    await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    return response;
  }

  // If Supabase returned tokens in hash fragment (#access_token=...):
  // The server receives no query params, so render a client-side bridge that extracts the tokens:
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Verifying Sign-In | Blizzplay</title>
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <style>
    body {
      margin: 0;
      background: #13072E;
      color: #ffffff;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
    }
    .card {
      background: #1C0D42;
      border: 1px solid rgba(168, 85, 247, 0.4);
      border-radius: 24px;
      padding: 40px 32px;
      text-align: center;
      max-width: 400px;
      width: 90%;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }
    .spinner {
      width: 52px;
      height: 52px;
      border: 4px solid #FACC15;
      border-top-color: transparent;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin: 0 auto 20px;
    }
    h2 { margin: 0 0 8px; font-size: 22px; font-weight: 800; }
    p { margin: 0; font-size: 13px; color: rgba(233, 213, 255, 0.8); }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="card">
    <div class="spinner"></div>
    <h2>Entering Game Lobby...</h2>
    <p>Verifying your sign-in link and preparing games.</p>
  </div>
  <script>
    (function() {
      try {
        var hash = window.location.hash ? window.location.hash.substring(1) : '';
        var params = new URLSearchParams(hash);
        var errDesc = params.get('error_description') || params.get('error');

        if (errDesc) {
          window.location.replace('/login?error=' + encodeURIComponent(errDesc));
          return;
        }

        var accessToken = params.get('access_token');
        var refreshToken = params.get('refresh_token');

        if (accessToken) {
          fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              access_token: accessToken,
              refresh_token: refreshToken || ''
            })
          })
          .then(function(res) {
            if (res.ok) {
              window.location.replace('${next}');
            } else {
              window.location.replace('/login?error=expired');
            }
          })
          .catch(function() {
            window.location.replace('/login?error=network');
          });
        } else {
          window.location.replace('/login');
        }
      } catch (e) {
        window.location.replace('/login');
      }
    })();
  </script>
</body>
</html>`;

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
    },
  });
}
