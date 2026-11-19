import { NextResponse } from 'next/server';

export async function POST() {
  const res = NextResponse.json({
    success: true,
    message: 'Guest session started',
    redirect: '/',
  });

  // Set 30-day guest session cookie
  res.cookies.set('blizzplay_guest', 'true', {
    path: '/',
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 30, // 30 days
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  return res;
}
