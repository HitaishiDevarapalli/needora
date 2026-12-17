import { NextResponse } from 'next/server';

// Admin proof is issued only during the server-side PKCE exchange.
export function POST() {
  return NextResponse.json({error:'Start a new sign-in from the Admin portal.'},{status:403});
}
