import { NextResponse } from 'next/server';
import { gibLogin, gibCheckRecipient } from '@/lib/gibPortalService';

export async function POST(req: Request) {
  try {
    const { gibUser, gibPass, vkn } = await req.json();
    const token = await gibLogin(gibUser, gibPass);
    const recipient = await gibCheckRecipient(token, vkn);
    return NextResponse.json({ success: true, recipient });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
