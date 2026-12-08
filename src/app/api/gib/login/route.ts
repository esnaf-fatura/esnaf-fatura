import { NextResponse } from 'next/server';
import { gibLogin } from '@/lib/gibPortalService';

export async function POST(req: Request) {
  try {
    const { gibUser, gibPass } = await req.json();
    if (!gibUser || !gibPass) {
      return NextResponse.json({ success: false, error: 'Kullanıcı kodu ve şifre zorunludur.' }, { status: 400 });
    }
    const token = await gibLogin(gibUser, gibPass);
    return NextResponse.json({ success: true, token });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 401 });
  }
}
