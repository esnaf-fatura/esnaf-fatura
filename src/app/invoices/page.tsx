"use client";

import { useState, useEffect } from "react";

const KATALOG = {
  yuk: [
    { ad: "Yük Taşıma Hizmeti", kdv: 20, tevOran: 0.2, tevKod: "624" },
    { ad: "Şehir İçi Nakliye", kdv: 20, tevOran: 0.2, tevKod: "624" },
    { ad: "Ticari Reklam Hizmeti", kdv: 20, tevOran: 0.3, tevKod: "627" }
  ],
  yolcu: [
    { ad: "Yolcu Taşıma Hizmeti", kdv: 20, tevOran: 0, tevKod: "" },
    { ad: "Taksi Yolcu Taşıma", kdv: 20, tevOran: 0, tevKod: "" },
    { ad: "Öğrenci Taşıma Servisi", kdv: 10, tevOran: 0.5, tevKod: "614" },
    { ad: "Personel Servis Hizmeti", kdv: 20, tevOran: 0.5, tevKod: "614" }
  ]
};

export default function EsnafMobilHome() {
  const [tab, setTab] = useState<"Kes" | "Gecmis" | "Ayar">("Kes");
  const [gibUser, setGibUser] = useState("");
  const [gibPass, setGibPass] = useState("");
  const [taxRegime, setTaxRegime] = useState<"gercek" | "basit">("gercek");
  const [plakaNot, setPlakaNot] = useState("");
  const [ayarMsg, setAyarMsg] = useState("");
  const [gibConnected, setGibConnected] = useState(false);

  const [vkn, setVkn] = useState("");
  const [aliciTitle, setAliciTitle] = useState("");
  const [aliciVd, setAliciVd] = useState("");
  const [aliciStatus, setAliciStatus] = useState("");
    const [invoiceDate, setInvoiceDate] = useState("");
  const [customDesc, setCustomDesc] = useState("");
    const [grup, setGrup] = useState<"yolcu" | "yuk">("yolcu");
  const [extraLines, setExtraLines] = useState<{ desc: string; qty: string; price: string; kdv: number }[]>([]);
  const [idx, setIdx] = useState(0);
  const [calcMode, setCalcMode] = useState<"total" | "qty">("total");
  const [rawAmount, setRawAmount] = useState("");
  const [qty, setQty] = useState("10");
  const [unitPrice, setUnitPrice] = useState("");
  const [kdvDahil, setKdvDahil] = useState(true);
  const [pay, setPay] = useState<"nakit" | "kart" | "havale">("nakit");
  const [previewInvoice, setPreviewInvoice] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [histLoading, setHistLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [smsStep, setSmsStep] = useState<{ token: string; ettn: string; oid: string; maskedPhone: string } | null>(null);
  const [smsCode, setSmsCode] = useState("");

  useEffect(() => {
    const u = localStorage.getItem("esnaffatura_gib_user") || "";
    const p = localStorage.getItem("esnaffatura_gib_pass") || "";
    const r = (localStorage.getItem("esnaffatura_regime") as "gercek" | "basit") || "gercek";
    const plk = localStorage.getItem("esnaffatura_plaka") || "";
    setGibUser(u); setGibPass(p); setTaxRegime(r); setPlakaNot(plk);
    if (u && p) setGibConnected(true);
    
  }, []);
  const h = KATALOG[grup][idx] || KATALOG[grup][0];
  const isKurumsal = vkn.trim().length === 10;
  const isBasit = taxRegime === "basit";
  const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
  const extraMatrah = extraLines.reduce((acc, l) => acc + r2((Number(String(l.qty || "0").replace(",", ".")) || 0) * (Number(String(l.price || "0").replace(",", ".")) || 0)), 0);
  const extraKdv = extraLines.reduce((acc, l) => {
    const m = r2((Number(String(l.qty || "0").replace(",", ".")) || 0) * (Number(String(l.price || "0").replace(",", ".")) || 0));
    return acc + (isBasit ? 0 : r2(m * ((l.kdv || h.kdv) / 100)));
  }, 0);

  const raw = calcMode === "qty" ? r2((Number(qty) || 1) * (Number(unitPrice) || 0)) : r2(Number(rawAmount) || 0);
  const baseMatrah = isBasit ? raw : r2(kdvDahil ? raw / (1 + h.kdv / 100) : raw);
  const baseKdv = isBasit ? 0 : r2(baseMatrah * (h.kdv / 100));

  const matrah = r2(baseMatrah + extraMatrah);
  const kdv = r2(baseKdv + extraKdv);
  const kdvToplam = r2(matrah + kdv);
  const tevAktif = !isBasit && h.tevOran > 0 && isKurumsal && kdvToplam > 12000;
  const tev = tevAktif ? r2(kdv * h.tevOran) : 0;
  const odenecek = r2(kdvToplam - tev);

  const sorgulaVkn = async (targetVkn?: string) => {
    const q = (targetVkn ?? vkn).trim();
    if (q.length < 10) return;
    if (!gibUser || !gibPass) { setAliciStatus("Önce Ayarlar sekmesinden GİB bilgilerinizi girin."); return; }
    setAliciStatus("GİB Portal sorgulanıyor...");
    try {
      const res = await fetch("/api/gib/recipient", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gibUser, gibPass, vkn: q }) });
      const d = await res.json();
      if (d.success && d.recipient) {
        const title = d.recipient.unvan || `${d.recipient.adi || ""} ${d.recipient.soyadi || ""}`.trim() || "Müşteri";
        setAliciTitle(title); setAliciVd(d.recipient.vergiDairesi || ""); setAliciStatus(`✅ ${title}`);
      } else { setAliciStatus("Kayıt bulunamadı (Manuel kesebilirsiniz)"); }
    } catch { setAliciStatus("GİB sorgu bağlantısı kurulamadı."); }
  };

  const ayarKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setAyarMsg("GİB e-Arşiv Portal bağlantısı test ediliyor...");
    try {
      const res = await fetch("/api/gib/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gibUser, gibPass }) });
      const d = await res.json();
      if (!d.success) throw new Error(d.error);
      localStorage.setItem("esnaffatura_gib_user", gibUser.trim());
      localStorage.setItem("esnaffatura_gib_pass", gibPass.trim());
      localStorage.setItem("esnaffatura_regime", taxRegime);
      localStorage.setItem("esnaffatura_plaka", plakaNot.trim());
            const regRes = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "register_login", gibUser: gibUser.trim(), title: plakaNot })
      });
      const regData = await regRes.json();
      if (regData.subscriber && new Date(regData.subscriber.expires_at) < new Date()) {
        setGibConnected(false);
        return setAyarMsg("❌ 7 günlük deneme veya yıllık abonelik süreniz dolmuştur. Yenileme için destek hattıyla iletişime geçin.");
      }

      setGibConnected(true); setAyarMsg("✅ GİB Portal doğrulandı ve cihaza kaydedildi!");
    } catch (err: any) { setAyarMsg("❌ " + err.message); }
  };

  const yukleGecmis = async () => {
    if (!gibUser || !gibPass) return;
    setHistLoading(true);
    try {
      const res = await fetch("/api/gib/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gibUser, gibPass }) });
      const d = await res.json();
      if (d.success) setHistory(d.invoices || []);
    } catch {}
    setHistLoading(false);
  };

  const yenidenKes = async (inv: any) => {
    const ettn = inv.ettn || inv.faturaUuid;
    if (!ettn) return;
    setHistLoading(true);
    try {
      const res = await fetch("/api/gib/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gibUser, gibPass, action: "detail", ettn }) });
      const d = await res.json();
      if (d.success && d.detail) {
        const det = d.detail;
        setVkn(det.vknTckn || "");
        const title = det.aliciUnvan || `${det.aliciAdi || ""} ${det.aliciSoyadi || ""}`.trim();
        setAliciTitle(title); setAliciVd(det.vergiDairesi || ""); setAliciStatus(`✅ ${title}`);
        const liste = Array.isArray(det.malHizmetTable) ? det.malHizmetTable : [];
        if (liste.length > 0) {
          const ilk = liste[0];
          setCustomDesc(ilk.malHizmet || "");
          const m = Number(String(ilk.miktar || "1").replace(",", ".")) || 1;
          const bf = Number(String(ilk.birimFiyat || "0").replace(",", ".")) || 0;
          if (liste.length > 1 || (m > 1 && bf > 0)) {
            setCalcMode("qty"); setKdvDahil(false); setQty(String(m)); setUnitPrice(String(bf));
          } else {
            const toplam = Number(String(det.odenecekTutar || "0").replace(",", "."));
            setCalcMode("total"); setKdvDahil(true); setRawAmount(String(toplam));
          }
          setExtraLines(liste.slice(1).map((k: any) => ({
            desc: k.malHizmet || "Ek Hizmet",
            qty: String(Number(String(k.miktar || "1").replace(",", ".")) || 1),
            price: String(Number(String(k.birimFiyat || "0").replace(",", ".")) || 0),
            kdv: Number(k.kdvOrani) || h.kdv
          })));
        }
        setTab("Kes");
      }
    } catch {}
    setHistLoading(false);
  };

  const faturaKes = async (sadeceTaslak = false) => {
    if (!gibUser || !gibPass) { setTab("Ayar"); return alert("Lütfen önce GİB Kullanıcı Kodu ve Şifrenizi girin."); }
    if (vkn.trim().length < 10) return alert("Geçerli 10 veya 11 haneli VKN/TCKN girin.");
    if (odenecek <= 0) return alert("Lütfen geçerli bir tutar girin.");
    setLoading(true);
    try {
      const seciliTarih = invoiceDate || new Date().toISOString().split("T")[0];
      const [y, m, g] = seciliTarih.split("-");
            const tarih = `${g}/${m}/${y}`;
      const saat = new Date().toTimeString().slice(0, 8);
      const miktar = calcMode === "qty" ? (Number(qty) || 1) : 1;
      const birimFiyat = calcMode === "qty" ? (Number(unitPrice) || 0) : baseMatrah;
      const aciklama = customDesc.trim() || h.ad;
      const payLabel = pay === "kart" ? "Kredi Kartı" : (pay === "havale" ? "Havale/EFT" : "Nakit");
      const fullNote = [plakaNot, `Ödeme: ${payLabel}`].filter(Boolean).join(" | ");
      const tumKalemler = [
        { malHizmet: aciklama, miktar, birim: "C62", birimFiyat: birimFiyat.toFixed(2), fiyat: baseMatrah.toFixed(2), iskontoOrani: 0, iskontoTutari: "0", iskontoNedeni: "", malHizmetTutari: baseMatrah.toFixed(2), kdvOrani: isBasit ? 0 : h.kdv, vergiOrani: 0, kdvTutari: baseKdv.toFixed(2), vergininKdvTutari: "0", ozelMatrahTutari: "0", hesaplananotvtevkifatakatkisi: "0" },
        ...extraLines.map(l => {
          const lQty = Number(l.qty) || 1;
          const lPrice = Number(String(l.price || "0").replace(",", ".")) || 0;
          const lMatrah = r2(lQty * lPrice);
          const lKdvOran = isBasit ? 0 : (l.kdv || h.kdv);
          const lKdv = r2(lMatrah * (lKdvOran / 100));
          return { malHizmet: l.desc || "Ek Hizmet Bedeli", miktar: lQty, birim: "C62", birimFiyat: lPrice.toFixed(2), fiyat: lMatrah.toFixed(2), iskontoOrani: 0, iskontoTutari: "0", iskontoNedeni: "", malHizmetTutari: lMatrah.toFixed(2), kdvOrani: lKdvOran, vergiOrani: 0, kdvTutari: lKdv.toFixed(2), vergininKdvTutari: "0", ozelMatrahTutari: "0", hesaplananotvtevkifatakatkisi: "0" };
        })
      ];
      const res = await fetch("/api/gib/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
                    gibUser, gibPass, onlyDraft: sadeceTaslak,
          invoice: {
            tarih, saat, vknTckn: vkn.trim(),
            aliciUnvan: isKurumsal ? (aliciTitle || "KURUMSAL MÜŞTERİ") : "",
            aliciAdi: !isKurumsal ? (aliciTitle.split(" ")[0] || "SAYIN") : "",
            aliciSoyadi: !isKurumsal ? (aliciTitle.split(" ").slice(1).join(" ") || "MÜŞTERİ") : "",
            vergiDairesi: aliciVd,
            malHizmetTable: tumKalemler,
            matrah, kdvTutar: kdv, vergilerDahil: kdvToplam, odenecekTutar: odenecek, not: fullNote
          }
        })
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.error);
      if (sadeceTaslak) {
                setPreviewInvoice({
          ettn: d.ettn,
          tarih,
          aliciTitle: aliciTitle || "Müşteri",
          vkn: vkn.trim(),
          kalemler: tumKalemler,
          matrah,
          kdv,
          tev,
          odenecek,
          not: fullNote
        });

        setLoading(false);
        return;
      }
      setSmsStep({ token: d.token, ettn: d.ettn, oid: d.oid, maskedPhone: d.maskedPhone });
    } catch (err: any) { alert("GİB Hatası: " + err.message); }
    setLoading(false);
  };

  const onaylaSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsStep || !smsCode) return;
    setLoading(true);
    try {
      const res = await fetch("/api/gib/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "confirm_sms", token: smsStep.token, oid: smsStep.oid, ettn: smsStep.ettn, smsSifre: smsCode }) });
      const d = await res.json();
      if (!d.success) throw new Error(d.error);
      alert("✅ Resmi GİB e-Arşiv Faturanız onaylandı ve kesildi!");
      setSmsStep(null); setSmsCode(""); setRawAmount(""); setTab("Gecmis"); yukleGecmis();
    } catch (err: any) { alert("SMS Hatası: " + err.message); }
    setLoading(false);
  };
  const acGibPdf = async (inv: any) => {
    const ettn = inv.ettn || inv.faturaUuid;
    if (!ettn) return alert("Fatura kimliği bulunamadı.");
    setHistLoading(true);
    try {
      const res = await fetch("/api/gib/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gibUser, gibPass, ettn, onayDurumu: inv.onayDurumu || "Onaylandı" })
      });
      const d = await res.json();
      if (!d.success) throw new Error(d.error);
      const win = window.open("", "_blank");
      if (win) {
        win.document.write(d.html + `<script>setTimeout(()=>window.print(), 600);</script>`);
        win.document.close();
      }
    } catch (err: any) {
      alert("PDF Hatası: " + err.message);
    }
    setHistLoading(false);
  };

  const paylasWhatsapp = (inv: any) => {
    const alici = inv.aliciUnvanAdSoyad || inv.aliciUnvan || "Sayın Müşterimiz";
    const tarih = inv.belgeTarihi || new Date().toLocaleDateString("tr-TR");
    const tutar = inv.odenecekTutar || "";
    const no = inv.belgeNumarasi || "";
    const mesaj = `Sayın ${alici},\n${tarih} tarihli ${no ? no + " nolu " : ""}e-Arşiv faturanız (${tutar} TL) düzenlenmiştir.\nİyi çalışmalar dileriz.`;
    window.open("https://wa.me" + encodeURIComponent(mesaj), "_blank");
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f1f5f9", color: "#0f172a", fontFamily: "sans-serif" }}>
      <div style={{ background: "linear-gradient(135deg,#0f172a,#1e3a8a)", color: "#fff", padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div><h1 style={{ margin: 0, fontSize: "20px" }}>Esnaf Fatura</h1><span style={{ fontSize: "11px", opacity: 0.85 }}>Hızlı e-Arşiv & GİB Portal</span></div>
        <span style={{ padding: "4px 10px", borderRadius: "99px", fontSize: "11px", fontWeight: 800, background: gibConnected ? "#dcfce7" : "#fef3c7", color: gibConnected ? "#166534" : "#92400e" }}>{gibConnected ? "GİB BAĞLI" : "GİRİŞ BEKLİYOR"}</span>
      </div>

      <div style={{ maxWidth: "480px", margin: "0 auto", padding: "14px 14px 85px" }}>
        {smsStep && (
          <div style={{ background: "#d1ecf1", border: "2px solid #0c5460", padding: "16px", borderRadius: "16px", marginBottom: "14px", textAlign: "center" }}>
            <b style={{ color: "#0c5460", display: "block", marginBottom: "6px" }}>GİB SMS Onayı ({smsStep.maskedPhone})</b>
            <form onSubmit={onaylaSms} style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
              <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={smsCode} onChange={e => setSmsCode(e.target.value)} placeholder="6 Haneli Kod" style={{ padding: "12px", fontSize: "18px", textAlign: "center", width: "160px", borderRadius: "12px", border: "2px solid #0c5460", fontWeight: 800, background: "#fff" }} required />
              <button type="submit" disabled={loading} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "12px 18px", borderRadius: "12px", fontWeight: 800, cursor: "pointer" }}>{loading ? "..." : "Onayla"}</button>
            </form>
          </div>
        )}
        {previewInvoice && (
          <div style={{ background: "#fff", border: "2px solid #2563eb", borderRadius: "16px", padding: "16px", marginBottom: "14px", boxShadow: "0 4px 14px rgba(37,99,235,.15)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e2e8f0", paddingBottom: "8px", marginBottom: "10px" }}>
              <b style={{ color: "#1e3a8a", fontSize: "15px" }}>GİB Fatura Taslak Önizlemesi</b>
              <button type="button" onClick={() => setPreviewInvoice(null)} style={{ background: "none", border: "none", color: "#dc2626", fontWeight: 800, cursor: "pointer" }}>Kapat</button>
            </div>
            <div style={{ fontSize: "13px", marginBottom: "8px" }}>
              <div><b>Alıcı:</b> {previewInvoice.aliciTitle} ({previewInvoice.vkn})</div>
              <div><b>Tarih:</b> {previewInvoice.tarih}</div>
            </div>
            <div style={{ background: "#f8fafc", padding: "10px", borderRadius: "10px", marginBottom: "10px", fontSize: "12px" }}>
              {previewInvoice.kalemler.map((k: any, i: number) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px dashed #cbd5e1", padding: "4px 0" }}>
                  <span>{i + 1}. {k.malHizmet} ({k.miktar} × {k.birimFiyat} TL)</span>
                  <b>{k.fiyat} TL</b>
                </div>
              ))}
            </div>
            <div style={{ fontSize: "13px", textAlign: "right", marginBottom: "10px" }}>
              <div>Matrah: <b>{previewInvoice.matrah.toFixed(2)} TL</b> | KDV: <b>{previewInvoice.kdv.toFixed(2)} TL</b></div>
              {previewInvoice.tev > 0 && <div style={{ color: "#d97706" }}>Tevkifat: <b>-{previewInvoice.tev.toFixed(2)} TL</b></div>}
              <div style={{ fontSize: "17px", color: "#16a34a", fontWeight: 900 }}>Ödenecek: {previewInvoice.odenecek.toFixed(2)} TL</div>
            </div>
            <button type="button" onClick={() => { setPreviewInvoice(null); faturaKes(false); }} style={{ width: "100%", padding: "12px", border: "none", borderRadius: "10px", background: "#16a34a", color: "#fff", fontWeight: 800, fontSize: "15px", cursor: "pointer" }}>Kontrol Ettim, Onayla ve SMS Gönder</button>
          </div>
        )}

        {tab === "Kes" && (
          <div>
            <div style={{ background: "#fff", borderRadius: "16px", padding: "16px", marginBottom: "14px", boxShadow: "0 2px 10px rgba(0,0,0,.05)" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>1. ALICI VKN VEYA TC KİMLİK NO</div>
              <div style={{ display: "flex", gap: "8px" }}>
                <input type="tel" maxLength={11} value={vkn} onChange={e => { setVkn(e.target.value); if (e.target.value.trim().length >= 10) sorgulaVkn(e.target.value); }} placeholder="10 veya 11 hane girin" style={{ width: "100%", padding: "13px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "17px", fontWeight: 700 }} />
                <button type="button" onClick={() => sorgulaVkn()} style={{ padding: "0 16px", border: "none", borderRadius: "12px", background: "#2563eb", color: "#fff", fontWeight: 800, cursor: "pointer" }}>Sorgula</button>
              </div>
              {aliciStatus && <div style={{ marginTop: "8px", fontSize: "13px", fontWeight: 700, color: "#1e3a8a" }}>{aliciStatus}</div>}
            </div>
            <div style={{ background: "#fff", borderRadius: "16px", padding: "16px", marginBottom: "14px", boxShadow: "0 2px 10px rgba(0,0,0,.05)" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: "8px" }}>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>FATURA TARİHİ</div>
                  <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} style={{ width: "100%", padding: "10px", border: "2px solid #cbd5e1", borderRadius: "10px", fontSize: "14px", fontWeight: 700 }} />
                </div>
                <div>
                  <div style={{ fontSize: "11px", fontWeight: 700, color: "#475569", marginBottom: "4px" }}>FATURA AÇIKLAMASI</div>
                  <input type="text" value={customDesc} onChange={e => setCustomDesc(e.target.value)} placeholder={h.ad} style={{ width: "100%", padding: "10px", border: "2px solid #cbd5e1", borderRadius: "10px", fontSize: "14px", fontWeight: 700 }} />
                </div>
              </div>
            </div>

            <div style={{ background: "#fff", borderRadius: "16px", padding: "16px", marginBottom: "14px", boxShadow: "0 2px 10px rgba(0,0,0,.05)" }}>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "#475569", marginBottom: "6px" }}>2. HİZMET TÜRÜ (NACE)</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "10px" }}>
                <button type="button" onClick={() => { setGrup("yolcu"); setIdx(0); }} style={{ padding: "12px", border: "2px solid #1e3a8a", borderRadius: "12px", background: grup === "yolcu" ? "#1e3a8a" : "#f8fafc", color: grup === "yolcu" ? "#fff" : "#0f172a", fontWeight: 800, fontSize: "13px", cursor: "pointer" }}>Yolcu Taşıma (49.39)</button>
                <button type="button" onClick={() => { setGrup("yuk"); setIdx(0); }} style={{ padding: "12px", border: "2px solid #1e3a8a", borderRadius: "12px", background: grup === "yuk" ? "#1e3a8a" : "#f8fafc", color: grup === "yuk" ? "#fff" : "#0f172a", fontWeight: 800, fontSize: "13px", cursor: "pointer" }}>Yük Taşıma (49.41)</button>
                </div>
              {KATALOG[grup].map((item, i) => (
                <button key={i} type="button" onClick={() => setIdx(i)} style={{ width: "100%", padding: "12px 14px", border: idx === i ? "2px solid #2563eb" : "2px solid #e2e8f0", borderRadius: "12px", background: idx === i ? "#eff6ff" : "#fff", color: idx === i ? "#1e3a8a" : "#0f172a", fontWeight: 700, fontSize: "14px", cursor: "pointer", marginBottom: "7px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>{item.ad}</span>
                  <span style={{ padding: "3px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: 800, background: "#dbeafe", color: "#1e40af" }}>%{item.kdv} KDV</span>
                </button>
              ))}
            </div>
            <div style={{ background: "#fff", borderRadius: "16px", padding: "16px", marginBottom: "14px", boxShadow: "0 2px 10px rgba(0,0,0,.05)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "#475569" }}>3. TUTAR GİRİŞİ</span>
                <div style={{ display: "flex", gap: "4px" }}>
                  <button type="button" onClick={() => setCalcMode("total")} style={{ padding: "6px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: calcMode === "total" ? "#1e3a8a" : "#f8fafc", color: calcMode === "total" ? "#fff" : "#0f172a", fontWeight: 700, fontSize: "11px" }}>Toplam Tutar</button>
                  <button type="button" onClick={() => setCalcMode("qty")} style={{ padding: "6px 10px", border: "1px solid #cbd5e1", borderRadius: "8px", background: calcMode === "qty" ? "#1e3a8a" : "#f8fafc", color: calcMode === "qty" ? "#fff" : "#0f172a", fontWeight: 700, fontSize: "11px" }}>Kişi / Adet × Fiyat</button>
                </div>
              </div>
              {calcMode === "total" ? (
                <input type="number" inputMode="decimal" value={rawAmount} onChange={e => setRawAmount(e.target.value)} placeholder="Örn: 1500" style={{ width: "100%", padding: "13px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "18px", fontWeight: 800 }} />
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  <input type="number" value={qty} onChange={e => setQty(e.target.value)} placeholder="Adet / Kişi" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700 }} />
                  <input type="number" inputMode="decimal" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} placeholder="Birim Fiyat" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700 }} />
                </div>
              )}
              <div style={{ marginTop: "10px", display: "flex", gap: "14px", fontSize: "13px", fontWeight: 700 }}>
                <span onClick={() => setKdvDahil(true)} style={{ cursor: "pointer" }}>{kdvDahil ? "🔘" : "⚪"} KDV Dahil</span>
                <span onClick={() => setKdvDahil(false)} style={{ cursor: "pointer" }}>{!kdvDahil ? "🔘" : "⚪"} KDV Hariç</span>
              </div>              {extraLines.map((line, lIdx) => (
                <div key={lIdx} style={{ background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "10px", padding: "10px", marginTop: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span style={{ fontSize: "11px", fontWeight: 800, color: "#1e3a8a" }}>{lIdx + 2}. KALEM</span>
                    <button type="button" onClick={() => setExtraLines(extraLines.filter((_, idx2) => idx2 !== lIdx))} style={{ color: "#dc2626", background: "none", border: "none", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>Sil</button>
                  </div>
                  <input type="text" value={line.desc} onChange={e => { const n = [...extraLines]; n[lIdx].desc = e.target.value; setExtraLines(n); }} placeholder="Açıklama" style={{ width: "100%", padding: "8px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px", fontWeight: 700, marginBottom: "6px" }} />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                    <input type="number" value={line.qty} onChange={e => { const n = [...extraLines]; n[lIdx].qty = e.target.value; setExtraLines(n); }} placeholder="Adet/Gün" style={{ width: "100%", padding: "8px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px", fontWeight: 700 }} />
                    <input type="number" inputMode="decimal" value={line.price} onChange={e => { const n = [...extraLines]; n[lIdx].price = e.target.value; setExtraLines(n); }} placeholder="Birim Fiyat" style={{ width: "100%", padding: "8px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px", fontWeight: 700 }} />
                  </div>
                </div>
              ))}
              <button type="button" onClick={() => { setCalcMode("qty"); setKdvDahil(false); setExtraLines([...extraLines, { desc: "", qty: "1", price: "", kdv: h.kdv }]); }} style={{ width: "100%", marginTop: "8px", padding: "8px", border: "1px dashed #2563eb", borderRadius: "10px", background: "#eff6ff", color: "#1e3a8a", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>+ Yeni Kalem / Satır Ekle</button>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px", marginTop: "10px" }}>
                {(["nakit", "kart", "havale"] as const).map(p => (
                  <button key={p} type="button" onClick={() => setPay(p)} style={{ padding: "8px", border: "2px solid #cbd5e1", borderRadius: "10px", background: pay === p ? "#1e3a8a" : "#f8fafc", color: pay === p ? "#fff" : "#0f172a", fontWeight: 800, fontSize: "12px" }}>{p.toUpperCase()}</button>
                ))}
              </div>
              <div style={{ background: "#0f172a", color: "#fff", borderRadius: "14px", padding: "14px", marginTop: "12px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "5px" }}><span>Hizmet Bedeli (Matrah):</span><b>{matrah.toFixed(2)} TL</b></div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "5px" }}><span>KDV (%{isBasit ? 0 : h.kdv}):</span><b>{kdv.toFixed(2)} TL</b></div>
                {tevAktif && <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", color: "#fbbf24", marginBottom: "5px" }}><span>Tevkifat:</span><b>-{tev.toFixed(2)} TL</b></div>}
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "21px", fontWeight: 900, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: "8px", marginTop: "6px", color: "#38bdf8" }}><span>ÖDENECEK:</span><span>{odenecek.toFixed(2)} TL</span></div>
              </div>
                            <button type="button" onClick={() => faturaKes(true)} disabled={loading} style={{ width: "100%", padding: "12px", border: "2px solid #2563eb", borderRadius: "12px", background: "#eff6ff", color: "#1e3a8a", fontSize: "14px", fontWeight: 800, cursor: "pointer", marginTop: "12px" }}>GİB PORTAL'A TASLAK KAYDET (Önizle)</button>
              <button type="button" onClick={() => faturaKes(false)} disabled={loading} style={{ width: "100%", padding: "16px", border: "none", borderRadius: "14px", background: "#16a34a", color: "#fff", fontSize: "18px", fontWeight: 900, cursor: "pointer", marginTop: "10px" }}>{loading ? "GİB PORTAL'A İLETİLİYOR..." : "FATURAYI KES VE GÖNDER"}</button>

            </div>
          </div>
        )}

        {tab === "Gecmis" && (
          <div style={{ background: "#fff", borderRadius: "16px", padding: "16px", boxShadow: "0 2px 10px rgba(0,0,0,.05)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}><b style={{ fontSize: "16px" }}>GİB Geçmiş Faturalarım</b><button type="button" onClick={yukleGecmis} style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid #cbd5e1", fontWeight: 700 }}>{histLoading ? "..." : "Yenile"}</button></div>
            {history.length === 0 ? <p style={{ fontSize: "14px", color: "#64748b" }}>Kayıtlı fatura bulunamadı. Yenile butonuna basın.</p> : history.map((inv, i) => (
              <div key={i} style={{ borderBottom: "1px solid #e2e8f0", padding: "10px 0", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                <div><b style={{ fontSize: "13px" }}>{inv.aliciUnvanAdSoyad || inv.aliciVknTckn}</b><div style={{ fontSize: "12px", color: "#64748b" }}>{inv.belgeTarihi} • {inv.odenecekTutar} TL</div></div>
                <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <button type="button" onClick={() => acGibPdf(inv)} style={{ background: "#0f172a", color: "#fff", border: "none", padding: "7px 9px", borderRadius: "8px", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>PDF</button>
                  <button type="button" onClick={() => paylasWhatsapp(inv)} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "7px 9px", borderRadius: "8px", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>WP</button>
                  <button type="button" onClick={() => yenidenKes(inv)} style={{ background: "#2563eb", color: "#fff", border: "none", padding: "7px 9px", borderRadius: "8px", fontSize: "11px", fontWeight: 800, cursor: "pointer" }}>Yeniden Kes</button>
                </div>

              </div>
            ))}
          </div>
        )}

        {tab === "Ayar" && (
          <form onSubmit={ayarKaydet} style={{ background: "#fff", borderRadius: "16px", padding: "16px", boxShadow: "0 2px 10px rgba(0,0,0,.05)" }}>
            <b style={{ fontSize: "16px", display: "block", marginBottom: "12px" }}>GİB Portal & Esnaf Ayarları</b>
            <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>GİB Kullanıcı Kodu (8 Hane)</div>
            <input type="text" value={gibUser} onChange={e => setGibUser(e.target.value)} placeholder="Örn: 27817345" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700, marginBottom: "10px" }} required />
            <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>GİB Şifre</div>
            <input type="password" value={gibPass} onChange={e => setGibPass(e.target.value)} placeholder="GİB Portal şifreniz" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700, marginBottom: "10px" }} required />
            <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>Mükellefiyet Türü</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "10px" }}>
              <button type="button" onClick={() => setTaxRegime("gercek")} style={{ padding: "10px", border: "2px solid #1e3a8a", borderRadius: "10px", background: taxRegime === "gercek" ? "#1e3a8a" : "#fff", color: taxRegime === "gercek" ? "#fff" : "#0f172a", fontWeight: 700 }}>Gerçek Usul (KDV)</button>
              <button type="button" onClick={() => setTaxRegime("basit")} style={{ padding: "10px", border: "2px solid #1e3a8a", borderRadius: "10px", background: taxRegime === "basit" ? "#1e3a8a" : "#fff", color: taxRegime === "basit" ? "#fff" : "#0f172a", fontWeight: 700 }}>Basit Usul (%0)</button>
            </div>
            <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>Sabit Fatura Notu / Plaka No</div>
            <input type="text" value={plakaNot} onChange={e => setPlakaNot(e.target.value)} placeholder="Örn: 09 C 1234 Plakalı Araç" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "15px", fontWeight: 700, marginBottom: "12px" }} />
            <button type="submit" style={{ width: "100%", padding: "14px", border: "none", borderRadius: "12px", background: "#1e3a8a", color: "#fff", fontSize: "16px", fontWeight: 800, cursor: "pointer" }}>Kaydet ve GİB Bağla</button>
            {ayarMsg && <div style={{ marginTop: "10px", fontSize: "13px", fontWeight: 700 }}>{ayarMsg}</div>}
          </form>
        )}
      </div>

      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#fff", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-around", padding: "12px 0", zIndex: 20 }}>
        <button type="button" onClick={() => setTab("Kes")} style={{ background: "none", border: "none", fontSize: "14px", fontWeight: 800, color: tab === "Kes" ? "#1e3a8a" : "#64748b", cursor: "pointer" }}>Fatura Kes</button>
        <button type="button" onClick={() => { setTab("Gecmis"); yukleGecmis(); }} style={{ background: "none", border: "none", fontSize: "14px", fontWeight: 800, color: tab === "Gecmis" ? "#1e3a8a" : "#64748b", cursor: "pointer" }}>Geçmiş</button>
        <button type="button" onClick={() => setTab("Ayar")} style={{ background: "none", border: "none", fontSize: "14px", fontWeight: 800, color: tab === "Ayar" ? "#1e3a8a" : "#64748b", cursor: "pointer" }}>Ayarlar</button>
      </div>
    </div>
  );
}
