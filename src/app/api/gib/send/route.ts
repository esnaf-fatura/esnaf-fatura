import { NextResponse } from 'next/server';
import { gibLogin, gibCreateDraft, gibGetPhoneAndSendSms, gibConfirmSms } from '@/lib/gibPortalService';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // AŞAMA 2: SMS Kodu Geldiyse Onayla ve Resmileştir
    if (body.action === 'confirm_sms') {
      const { token, smsSifre, oid, ettn } = body;
      const result = await gibConfirmSms(token, smsSifre, oid, ettn);
      return NextResponse.json({ success: true, ettn, result });
    }

    // AŞAMA 1: Taslak Oluştur (onlyDraft ise SMS gönderme!)
    const { gibUser, gibPass, invoice, onlyDraft } = body;
    const token = await gibLogin(gibUser, gibPass);
    const ettn = await gibCreateDraft(token, invoice);

    if (onlyDraft) {
      return NextResponse.json({ success: true, token, ettn, onlyDraft: true });
    }

    const smsInfo = await gibGetPhoneAndSendSms(token);

    return NextResponse.json({
      success: true,
      token,
      ettn,
      oid: smsInfo.oid,
      maskedPhone: smsInfo.maskedPhone
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
