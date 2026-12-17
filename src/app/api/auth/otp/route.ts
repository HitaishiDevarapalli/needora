import { NextResponse } from 'next/server';

export async function POST() {
  return NextResponse.json(
    { error: 'OTP sign-in has been removed. Please use your email & password or Google sign-in.' },
    { status: 410 }
  );
}
