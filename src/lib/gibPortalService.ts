// src/lib/gibPortalService.ts
import crypto from 'crypto';

const GIB_BASE_URL = 'https://earsivportal.efatura.gov.tr';

const defaultHeaders = {
  'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
  'Accept': 'application/json, text/plain, */*',
  'Origin': GIB_BASE_URL,
  'Referer': `${GIB_BASE_URL}/intragiris.html`,
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
};

let activeSessionCookie = '';

export async function gibLogin(kullaniciKodu: string, sifre: string) {
  const params = new URLSearchParams({
    assoscmd: 'anologin',
    rtype: 'json',
    userid: String(kullaniciKodu || '').trim(),
    sifre: String(sifre || '').trim(),
    sifre2: String(sifre || '').trim(),
    parola: '1'
  });

  const res = await fetch(`${GIB_BASE_URL}/earsiv-services/assos-login`, {
    method: 'POST',
    headers: defaultHeaders,
    body: params.toString()
  });

  const cookies = typeof (res.headers as any).getSetCookie === 'function'
    ? (res.headers as any).getSetCookie()
    : [res.headers.get('set-cookie') || ''];
  activeSessionCookie = cookies.map((c: string) => c.split(';')[0]).filter(Boolean).join('; ');

  const data = await res.json();
  if (!data || !data.token) {
    throw new Error(data?.messages?.[0]?.text || 'GİB Portal girişi başarısız.');
  }

  // GİB oturumunu başlatan zorunlu kullanıcı bilgisi sorgusu
  await gibDispatch(data.token, 'EARSIV_PORTAL_KULLANICI_BILGILERI_GETIR', 'RG_KULLANICI', {}).catch(() => null);

  return data.token as string;
}

export async function gibDispatch(token: string, cmd: string, pageName: string, jpData: Record<string, any> = {}) {
  const params = new URLSearchParams({
    cmd,
    callid: `${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}-1`,
    pageName,
    token,
    jp: JSON.stringify(jpData)
  });

  const res = await fetch(`${GIB_BASE_URL}/earsiv-services/dispatch`, {
    method: 'POST',
    headers: {
      ...defaultHeaders,
      ...(activeSessionCookie ? { Cookie: activeSessionCookie } : {})
    },
    body: params.toString()
  });

  const data = await res.json();
  if (data?.error) {
    throw new Error(data?.messages?.[0]?.text || 'GİB servis hatası oluştu.');
  }
  return data?.data !== undefined ? data.data : data;
}

export async function gibCheckRecipient(token: string, vknTckn: string) {
  return await gibDispatch(token, 'SICIL_VEYA_MERNISTEN_BILGILERI_GETIR', 'RG_BASITFATURA', {
    vknTcknn: String(vknTckn || '').trim()
  });
}

export async function gibGetHistory(token: string, baslangic: string, bitis: string) {
  const formatTr = (d: Date) => {
    const gun = String(d.getDate()).padStart(2, '0');
    const ay = String(d.getMonth() + 1).padStart(2, '0');
    const yil = d.getFullYear();
    return `${gun}/${ay}/${yil}`;
  };

  // GİB'in maksimum 7 günlük sorgu kuralına uygun olarak son 63 günü 7'şer günlük dilimlere böler
  const now = new Date();
  const ranges: { start: string; end: string }[] = [];

  for (let i = 0; i < 9; i++) {
    const endDate = new Date(now.getTime() - i * 7 * 86400000);
    const startDate = new Date(now.getTime() - (i * 7 + 6) * 86400000);
    ranges.push({ start: formatTr(startDate), end: formatTr(endDate) });
  }

  const responses = await Promise.all(
    ranges.map((r) =>
      gibDispatch(token, 'EARSIV_PORTAL_TASLAKLARI_GETIR', 'RG_BASITTASLAKLAR', {
        baslangic: r.start,
        bitis: r.end,
        hangiTip: '5000/30000'
      }).catch(() => [])
    )
  );

  const allResults: any[] = [];
  for (const res of responses) {
    if (Array.isArray(res)) allResults.push(...res);
  }

  const seen = new Set();
  return allResults.filter((item: any) => {
    const id = item?.ettn || item?.faturaUuid;
    if (!id || seen.has(id) || item?.onayDurumu === 'Silinmiş') return false;
    seen.add(id);
    return true;
  });
}




export async function gibCreateDraft(token: string, p: any) {
  const ettn = crypto.randomUUID();
  const payload = {
    faturaUuid: ettn,
    belgeNumarasi: '',
    faturaTarihi: p.tarih,
    saat: p.saat,
    paraBirimi: 'TRY',
    dovzTLkur: '0',
    faturaTipi: p.faturaTipi || 'SATIS',
    hangiTip: '5000/30000',
    vknTckn: p.vknTckn,
    aliciUnvan: p.aliciUnvan || '',
    aliciAdi: p.aliciAdi || '',
    aliciSoyadi: p.aliciSoyadi || '',
    binaAdi: '',
    binaNo: '',
    kapiNo: '',
    kasabaKoy: '',
    vergiDairesi: p.vergiDairesi || '',
    ulke: 'Türkiye',
    bulvarcaddesokak: p.adres || '',
    mahalleSemtIlce: '',
    sehir: ' ',
    postaKodu: '',
    tel: '',
    fax: '',
    eposta: '',
    websitesi: '',
    iadeTable: [],
    vergiCesidi: ' ',
    malHizmetTable: p.malHizmetTable,
    tip: 'İskonto',
    matrah: Number(p.matrah).toFixed(2),
    malhizmetToplamTutari: Number(p.matrah).toFixed(2),
    toplamIskonto: '0',
    hesaplanankdv: Number(p.kdvTutar).toFixed(2),
    vergilerToplami: Number(p.kdvTutar).toFixed(2),
    vergilerDahilToplamTutar: Number(p.vergilerDahil).toFixed(2),
    odenecekTutar: Number(p.odenecekTutar).toFixed(2),
    not: p.not || '',
    siparisNumarasi: '',
    siparisTarihi: '',
    irsaliyeNumarasi: '',
    irsaliyeTarihi: '',
    fisNo: '',
    fisTarihi: '',
    fisSaati: ' ',
    fisTipi: ' ',
    zRaporNo: '',
    okcSeriNo: ''
  };

  await gibDispatch(token, 'EARSIV_PORTAL_FATURA_OLUSTUR', 'RG_BASITFATURA', payload);
  return ettn;
}

export async function gibGetPhoneAndSendSms(token: string) {
  const telData = await gibDispatch(token, 'EARSIV_PORTAL_TELEFONNO_SORGULA', 'RG_SMSONAY', {});
  const cepTel = telData?.telefon || '';
  if (!cepTel) throw new Error('GİB Portal üzerinde kayıtlı cep telefonu bulunamadı.');

  const smsRes = await gibDispatch(token, 'EARSIV_PORTAL_SMSSIFRE_GONDER', 'RG_SMSONAY', {
    CEPTEL: cepTel,
    KCEPTEL: false,
    TIP: ''
  });
  return { oid: smsRes?.oid, maskedPhone: cepTel };
}

export async function gibConfirmSms(token: string, smsSifre: string, oid: string, ettn: string) {
  return await gibDispatch(token, '0lQQGJvkEypYSQDQ', 'RG_SMSONAY', {
    SIFRE: String(smsSifre || '').trim(),
    OID: oid,
    OPR: 1,
    DATA: [{ ettn, onayDurumu: 'Onaylanmadı' }]
  });
}
