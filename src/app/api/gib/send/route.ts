import { NextResponse } from 'next/server';
import { gibLogin, gibCreateDraft, gibGetPhoneAndSendSms, gibConfirmSms, gibDispatch } from '@/lib/gibPortalService';

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (body.action === 'confirm_sms') {
      const { token, smsSifre, oid, ettn } = body;
      const result = await gibConfirmSms(token, smsSifre, oid, ettn);
      return NextResponse.json({ success: true, ettn, result });
    }

    const { gibUser, gibPass, invoice, onlyDraft } = body;
    const token = await gibLogin(gibUser, gibPass);
    const ettn = await gibCreateDraft(token, invoice);

    if (onlyDraft) {
      let htmlRes = await gibDispatch(token, 'EARSIV_PORTAL_FATURA_GOSTER', 'RG_BASITFATURA', {
        ettn,
        onayDurumu: 'Onaylanmadı'
      }).catch(() => null);

      if (!htmlRes) {
        htmlRes = await gibDispatch(token, 'EARSIV_PORTAL_FATURA_GOSTER', 'RG_BASITTASLAKLAR', {
          ettn,
          onayDurumu: 'Onaylanmadı'
        }).catch(() => null);
      }

      const draftHtml = typeof htmlRes === 'string' ? htmlRes : (htmlRes?.data || '');
      return NextResponse.json({ success: true, token, ettn, onlyDraft: true, draftHtml });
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
