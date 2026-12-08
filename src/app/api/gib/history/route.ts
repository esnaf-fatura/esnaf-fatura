import { NextResponse } from 'next/server';
import { gibLogin, gibGetHistory, gibDispatch } from '@/lib/gibPortalService';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { gibUser, gibPass, action, ettn } = body;
    const token = await gibLogin(gibUser, gibPass);

        if (action === 'detail' && ettn) {
      let detail = await gibDispatch(token, 'EARSIV_PORTAL_FATURA_GETIR', 'RG_BASITFATURA', { ettn, onayDurumu: 'Onaylandı' }).catch(() => null);
      if (!detail || !detail.malHizmetTable) {
        detail = await gibDispatch(token, 'EARSIV_PORTAL_FATURA_GETIR', 'RG_BASITTASLAKLAR', { ettn }).catch(() => null);
      }
      return NextResponse.json({ success: true, detail });
    }

    const now = new Date();
    const endStr = now.toLocaleDateString('tr-TR');
    const startObj = new Date(now.getTime() - 90 * 24 * 3600000);
    const startStr = startObj.toLocaleDateString('tr-TR');

    const invoices = await gibGetHistory(token, startStr, endStr);
    return NextResponse.json({ success: true, invoices: Array.isArray(invoices) ? invoices : [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
