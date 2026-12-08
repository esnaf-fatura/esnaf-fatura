import { NextResponse } from 'next/server';
import { gibLogin, gibDispatch } from '@/lib/gibPortalService';

export async function POST(req: Request) {
  try {
    const { gibUser, gibPass, ettn, onayDurumu } = await req.json();
    const token = await gibLogin(gibUser, gibPass);

    // GİB Portal'dan faturanın resmi HTML görüntüsünü çeker
    let htmlRes = await gibDispatch(token, 'EARSIV_PORTAL_FATURA_GOSTER', 'RG_BASITFATURA', {
      ettn,
      onayDurumu: onayDurumu || 'Onaylandı'
    }).catch(() => null);

    if (!htmlRes) {
      htmlRes = await gibDispatch(token, 'EARSIV_PORTAL_FATURA_GOSTER', 'RG_BASITTASLAKLAR', {
        ettn,
        onayDurumu: onayDurumu || 'Onaylanmadı'
      }).catch(() => null);
    }

    const htmlContent = typeof htmlRes === 'string' ? htmlRes : (htmlRes?.data || '');
    if (!htmlContent) {
      return NextResponse.json({ success: false, error: 'GİB fatura görüntüsü henüz hazır değil.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, html: htmlContent });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
