import crypto from 'crypto';

const GIB_BASE_URL = 'https://earsivportal.efatura.gov.tr';

const defaultHeaders: Record<string, string> = {
  'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
  'Accept': 'application/json, text/plain, */*',
  'Origin': GIB_BASE_URL,
  'Referer': `${GIB_BASE_URL}/intragiris.html`,
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
};
async function safeJson(res: Response) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`GİB HTTP ${res.status}: ${text.replace(/<[^>]+>/g, ' ').trim().slice(0, 110)}`);
  }
}


function packSession(token: string, cookie: string): string {
  return cookie ? `${token}|||${cookie}` : token;
}

function unpackSession(packed: string): { token: string; cookie: string } {
  if (!packed) return { token: '', cookie: '' };
  const [token, cookie = ''] = packed.split('|||');
  return { token, cookie };
}

export async function gibLogin(kullaniciKodu: string, sifre: string): Promise<string> {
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

  const setCookie = res.headers.get('set-cookie') || '';
  const sessionCookie = setCookie
    ? setCookie.split(',').map((c) => c.split(';')[0].trim()).join('; ')
    : '';

  const data = await safeJson(res);
  if (!data || !data.token) {
    throw new Error(data?.messages?.[0]?.text || 'GİB Portal girişi başarısız. Kullanıcı kodu veya şifre hatalı.');
  }

  const packed = packSession(data.token, sessionCookie);
  await gibDispatch(packed, 'EARSIV_PORTAL_KULLANICI_BILGILERI_GETIR', 'RG_KULLANICI', {}).catch(() => null);
  return packed;
}

export async function gibDispatch(packedSession: string, cmd: string, pageName: string, jpData: any = {}) {
  const { token, cookie } = unpackSession(packedSession);
  const callid = `${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}-1`;
  const params = new URLSearchParams({
    cmd,
    callid,
    pageName,
    token,
    jp: JSON.stringify(jpData)
  });

  const res = await fetch(`${GIB_BASE_URL}/earsiv-services/dispatch`, {
    method: 'POST',
    headers: {
      ...defaultHeaders,
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: params.toString()
  });

  const data = await safeJson(res);
  if (data?.error) {
    throw new Error(data?.messages?.[0]?.text || 'GİB servis hatası oluştu.');
  }
  return data?.data !== undefined ? data.data : data;
}
export async function gibCheckRecipient(packedSession: string, vknTckn: string) {
  return await gibDispatch(packedSession, 'SICIL_VEYA_MERNISTEN_BILGILERI_GETIR', 'RG_BASITFATURA', {
    vknTcknn: String(vknTckn || '').trim()
  });
}


export async function gibGetHistory(packedSession: string, _start?: string, _end?: string) {
  const formatTr = (d: Date) => {
    const gun = String(d.getDate()).padStart(2, '0');
    const ay = String(d.getMonth() + 1).padStart(2, '0');
    const yil = d.getFullYear();
    return `${gun}/${ay}/${yil}`;
  };

  const now = new Date();
  const ranges = [];
  for (let i = 0; i < 9; i++) {
    const endDate = new Date(now.getTime() - i * 7 * 86400000);
    const startDate = new Date(now.getTime() - (i * 7 + 6) * 86400000);
    ranges.push({ start: formatTr(startDate), end: formatTr(endDate) });
  }

    const responses = await Promise.all(
    ranges.flatMap((r) => [
      gibDispatch(packedSession, 'EARSIV_PORTAL_TASLAKLARI_GETIR', 'RG_BASITTASLAKLAR', {
        baslangic: r.start,
        bitis: r.end,
        hangiTip: '5000/30000'
      }).catch(() => []),
      gibDispatch(packedSession, 'EARSIV_PORTAL_TASLAKLARI_GETIR', 'RG_BASITTASLAKLAR', {
        baslangic: r.start,
        bitis: r.end,
        hangiTip: 'EARSIV'
      }).catch(() => [])
    ])
  );


  const allResults: any[] = [];
  for (const res of responses) {
    if (Array.isArray(res)) allResults.push(...res);
  }

  const seen = new Set();
  return allResults.filter((item) => {
    const id = item?.ettn || item?.faturaUuid;
    if (!id || seen.has(id) || item?.onayDurumu === 'Silinmiş') return false;
    seen.add(id);
    return true;
  });
}

export async function gibCreateDraft(packedSession: string, p: any) {
  const malHizmetList = (p.malHizmetTable || []).map((item: any) => ({
    ...item,
    kdvOrani: String(item.kdvOrani ?? '20')
  }));

  const payload = {
    faturaUuid: '',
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
    irsaliyeNumarasi: '',
    irsaliyeTarihi: '',
    mahalleSemtIlce: '',
    sehir: ' ',
    postaKodu: '',
    tel: '',
    fax: '',
    eposta: '',
    websitesi: '',
    iadeTable: [],
    ihracKayitliKarsiBelgeNo: '',
    yatirimTesvikNumarasi: '',
    yatirimTesvikTarihi: p.tarih,
    kdvOranKontrolMuafiyeti: false,
    vergiCesidi: ' ',
    malHizmetTable: malHizmetList,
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
    fisNo: '',
    fisTarihi: '',
    fisSaati: ' ',
    fisTipi: ' ',
    zRaporNo: '',
    okcSeriNo: ''
  };

  const res = await gibDispatch(packedSession, 'EARSIV_PORTAL_FATURA_OLUSTUR', 'RG_BASITFATURA', payload);
  const msg = typeof res === 'string' ? res : JSON.stringify(res || '');
  if (!msg.toLowerCase().includes('başarı')) {
    throw new Error(`GİB Taslak Oluşturamadı: ${msg}`);
  }

  // GİB'in yeni oluşturduğu taslağın gerçek ETTN'sini çek
  const hist = await gibGetHistory(packedSession);
  const latest = Array.isArray(hist)
    ? hist.find((x: any) => x.onayDurumu === 'Onaylanmadı' && String(x.aliciVknTckn || x.vknTckn || '') === String(p.vknTckn)) || hist[0]
    : null;

  return latest?.ettn || latest?.faturaUuid || '';
}

export async function gibGetPhoneAndSendSms(packedSession: string) {
  const telData = await gibDispatch(packedSession, 'EARSIV_PORTAL_TELEFONNO_SORGULA', 'RG_SMSONAY', {});
  const cepTel = telData?.telefon || '';
  if (!cepTel) throw new Error('GİB Portal üzerinde kayıtlı cep telefonu bulunamadı.');

  const smsRes = await gibDispatch(packedSession, 'EARSIV_PORTAL_SMSSIFRE_GONDER', 'RG_SMSONAY', {
    CEPTEL: cepTel,
    KCEPTEL: false,
    TIP: ''
  });
  return { oid: smsRes?.oid, maskedPhone: cepTel };
}

export async function gibConfirmSms(packedSession: string, smsSifre: string, oid: string, ettn: string) {
  return await gibDispatch(packedSession, '0lQQGJvkEypYSQDQ', 'RG_SMSONAY', {
    SIFRE: String(smsSifre || '').trim(),
    OID: oid,
    OPR: 1,
    DATA: [{ ettn, onayDurumu: 'Onaylanmadı' }]
  });
}
