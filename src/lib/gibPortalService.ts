// src/lib/gibPortalService.ts
import crypto from 'crypto';

const GIB_BASE_URL = 'https:earsivportal.efatura.gov.tr';
const defaultHeaders = {
  'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
  'Accept': 'application/json, text/plain, */*',
  'Origin': GIB_BASE_URL,
  'Referer': `${GIB_BASE_URL}/intragiris.html`,
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
};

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

  const data = await res.json();
  if (!data || !data.token) {
    throw new Error(data?.messages?.[0]?.text || 'GİB Portal girişi başarısız. Kullanıcı kodu veya şifre hatalı.');
  }
  return data.token as string;
}

export async function gibDispatch(token: string, cmd: string, pageName: string, jpData: Record<string, any> = {}) {
  const params = new URLSearchParams({
    callid: crypto.randomUUID().replace(/-/g, '').slice(0, 13),
    token,
    cmd,
    pageName,
    jp: JSON.stringify(jpData)
  });

  const res = await fetch(`${GIB_BASE_URL}/earsiv-services/dispatch`, {
    method: 'POST',
    headers: defaultHeaders,
    body: params.toString()
  });

  const data = await res.json();
  if (data?.error) {
    throw new Error(data?.messages?.[0]?.text || 'GİB servis hatası oluştu.');
  }
  return data?.data;
}

export async function gibCheckRecipient(token: string, vknTckn: string) {
  return await gibDispatch(token, 'SICIL_VEYA_MERNISTEN_BILGILERI_GETIR', 'RG_BASITFATURA', {
    vknTcknn: String(vknTckn || '').trim()
  });
}

export async function gibGetHistory(token: string, baslangic: string, bitis: string) {
  const [duzenlenen, taslak] = await Promise.all([
    gibDispatch(token, 'EARSIV_PORTAL_DUZENLENEN_BELGELERI_GETIR', 'RG_BASITDUZENLENEN', {
      baslangic,
      bitis,
      hangiTip: '5000/30000',
      table: []
    }).catch(() => []),
    gibDispatch(token, 'EARSIV_PORTAL_TASLAKLARI_GETIR', 'RG_BASITTASLAKLAR', {
      baslangic,
      bitis,
      hangiTip: '5000/30000',
      table: []
    }).catch(() => [])
  ]);

  const listA = Array.isArray(duzenlenen) ? duzenlenen : (Array.isArray(duzenlenen?.data) ? duzenlenen.data : []);
  const listB = Array.isArray(taslak) ? taslak : (Array.isArray(taslak?.data) ? taslak.data : []);
  return [...listA, ...listB].filter((item: any) => item && (item.ettn || item.faturaUuid || item.belgeNumarasi));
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
