"use client";
import Tanitim from "./tanitim/page";

import { useState, useEffect } from "react";
import GelenFisPanel from "../components/GelenFisModal";
import GidenIptalPanel from "../components/GidenIptalPanel";
import GibAyarForm from "../components/GibAyarForm";
import ProfilMenu from "../components/ProfilMenu";
import YeniFaturaForm from "../components/YeniFaturaForm";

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
  const [entered, setEntered] = useState(false);
  useEffect(() => { if (typeof window !== "undefined" && (window.location.search.includes("app=1") || localStorage.getItem("esnaffatura_gib_user"))) setEntered(true); }, []);
    const [tab, setTab] = useState<"Kes" | "Gecmis" | "Gelen" | "Iptal" | "Ayar">("Gecmis");
  const [showBanner, setShowBanner] = useState(true);
  const [subExpired, setSubExpired] = useState(false);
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
        if (u && p) { setGibConnected(true); fetch("/api/admin/users",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"register_login",gibUser:u})}).then(r=>r.json()).then(d=>{if(d.subscriber?.expires_at && new Date(d.subscriber.expires_at)<new Date()) setSubExpired(true);}).catch(()=>{}); fetch("/api/gib/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gibUser: u, gibPass: p }) }).then(r => r.json()).then(d => { if (d.success) setHistory(d.invoices || []); }).catch(() => {}); }

    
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
                setPreviewInvoice({draftHtml: d.draftHtml || "",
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

    const cikisYap = () => { if (!confirm("GİB oturumundan çıkış yapmak istiyor musunuz?")) return; localStorage.removeItem("esnaffatura_gib_user"); localStorage.removeItem("esnaffatura_gib_pass"); setGibUser(""); setGibPass(""); setGibConnected(false); setHistory([]); setTab("Ayar"); };
  if (!entered) return <Tanitim />;
  return (
    <div style={{ minHeight: "100vh", background: "#eef2f6", color: "#0f172a", fontFamily: "sans-serif" }}>
      <div style={{ background: "#13315C", color: "#fff", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: "100%", boxSizing: "border-box", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}><div style={{ background: "#fff", borderRadius: "10px", padding: "4px 8px" }}><img src="/logo.png" alt="Esnaf Fatura" style={{ height: "36px", width: "auto", objectFit: "contain", display: "block" }} /></div><div style={{ fontSize: "11.5px", opacity: 0.9, fontWeight: 600 }}>{plakaNot || "Cepten Hızlı e-Arşiv"}</div></div>
        <ProfilMenu gibUser={gibUser} gibConnected={gibConnected} onAyar={() => setTab("Ayar")} onCikis={cikisYap} onExcel={() => setTab("Gelen")} />
      </div>

      <div style={{ background: "#13315C", color: "#fff", padding: "6px 8px 16px", borderBottomLeftRadius: "20px", borderBottomRightRadius: "20px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "4px", textAlign: "center" }}>
        <button type="button" onClick={() => setTab("Gelen")} style={{ background: tab === "Gelen" ? "rgba(255,255,255,0.16)" : "transparent", border: "none", borderRight: "1px solid rgba(255,255,255,0.15)", color: "#fff", padding: "7px 2px", borderRadius: "10px", fontSize: "12px", fontWeight: 700 }}>↓<br/>Gelen<br/>Faturalar</button>
        <button type="button" onClick={() => { setTab("Gecmis"); if (history.length === 0) yukleGecmis(); }} style={{ background: tab === "Gecmis" ? "rgba(255,255,255,0.16)" : "transparent", border: "none", borderRight: "1px solid rgba(255,255,255,0.15)", color: "#fff", padding: "7px 2px", borderRadius: "10px", fontSize: "12px", fontWeight: 700 }}>↑<br/>Giden<br/>Faturalar</button>
        <button type="button" onClick={() => setTab("Kes")} style={{ background: tab === "Kes" ? "rgba(255,255,255,0.16)" : "transparent", border: "none", borderRight: "1px solid rgba(255,255,255,0.15)", color: "#fff", padding: "7px 2px", borderRadius: "10px", fontSize: "12px", fontWeight: 700 }}>＋<br/>Yeni<br/>Fatura</button>
        <button type="button" onClick={() => { setTab("Iptal"); if (history.length === 0) yukleGecmis(); }} style={{ background: tab === "Iptal" ? "rgba(255,255,255,0.16)" : "transparent", border: "none", color: "#fff", padding: "7px 2px", borderRadius: "10px", fontSize: "12px", fontWeight: 700 }}>⊗<br/>İptal<br/>Talebi</button>
      </div>

      <div style={{ maxWidth: "480px", margin: "0 auto", padding: "12px 12px 95px" }}>
        {showBanner && (
          <div style={{ background: "#fff", border: "1px solid #cbd5e1", borderRadius: "14px", padding: "10px 12px", marginBottom: "12px", display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ background: "#13315C", color: "#fff", fontWeight: 900, fontSize: "12px", padding: "9px 8px", borderRadius: "10px" }}>GİB</div>
            <div style={{ fontSize: "11.5px", color: "#334155", flex: 1 }}><b>Dijital Dönüşüm Hatırlatması:</b> Kestiğiniz faturaların 7 günlük iptal süresini ve gider fişlerinizi düzenli kontrol ederek ay sonu raporunuzu tek tuşla hazırlayın.</div>
            <button type="button" onClick={() => setShowBanner(false)} style={{ background: "none", border: "none", color: "#94a3b8", fontSize: "16px", fontWeight: 700 }}>✕</button>
          </div>
        )}

        {tab === "Gelen" && <GelenFisPanel history={history} />}
        {(tab === "Gecmis" || tab === "Iptal") && (
          <GidenIptalPanel
            mode={tab === "Iptal" ? "Iptal" : "Giden"}
            history={history}
            histLoading={histLoading}
            onRefresh={yukleGecmis}
            onPdf={acGibPdf}
            onWp={paylasWhatsapp}
            onRepeat={yenidenKes}
            onGoIptal={() => setTab("Iptal")}
          />
        )}
        {tab === "Kes" && <YeniFaturaForm history={history} KATALOG={KATALOG} grup={grup} setGrup={setGrup} idx={idx} setIdx={setIdx} isBasit={isBasit} h={h} vkn={vkn} setVkn={setVkn} sorgulaVkn={sorgulaVkn} aliciStatus={aliciStatus} aliciTitle={aliciTitle} setAliciTitle={setAliciTitle} invoiceDate={invoiceDate} setInvoiceDate={setInvoiceDate} customDesc={customDesc} setCustomDesc={setCustomDesc} calcMode={calcMode} setCalcMode={setCalcMode} rawAmount={rawAmount} setRawAmount={setRawAmount} qty={qty} setQty={setQty} unitPrice={unitPrice} setUnitPrice={setUnitPrice} kdvDahil={kdvDahil} setKdvDahil={setKdvDahil} extraLines={extraLines} setExtraLines={setExtraLines} pay={pay} setPay={setPay} matrah={matrah} kdv={kdv} tevAktif={tevAktif} tev={tev} odenecek={odenecek} faturaKes={faturaKes} loading={loading} smsStep={smsStep} setSmsStep={setSmsStep} smsCode={smsCode} setSmsCode={setSmsCode} onaylaSms={onaylaSms} previewInvoice={previewInvoice} setPreviewInvoice={setPreviewInvoice} />}
        {tab === "Ayar" && <GibAyarForm gibUser={gibUser} setGibUser={setGibUser} gibPass={gibPass} setGibPass={setGibPass} taxRegime={taxRegime} setTaxRegime={setTaxRegime} plakaNot={plakaNot} setPlakaNot={setPlakaNot} ayarKaydet={ayarKaydet} ayarMsg={ayarMsg} />}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, background: "#fff", borderTop: "1px solid #e2e8f0", display: "grid", gridTemplateColumns: "1fr 1fr 72px 1fr 1fr", alignItems: "center", padding: "6px 4px 10px", zIndex: 30 }}>
        <button type="button" onClick={() => { setTab("Gecmis"); if (history.length === 0) yukleGecmis(); }} style={{ background: "none", border: "none", fontSize: "11px", fontWeight: 800, color: tab === "Gecmis" ? "#13315C" : "#64748b" }}>🏠<br/>Gidenler</button>
        <button type="button" onClick={() => setTab("Gelen")} style={{ background: "none", border: "none", fontSize: "11px", fontWeight: 800, color: tab === "Gelen" ? "#13315C" : "#64748b" }}>📷<br/>Gelen/Fiş</button>
        <div style={{ display: "flex", justifyContent: "center", marginTop: "-24px" }}>
          <button type="button" onClick={() => setTab("Kes")} style={{ width: "54px", height: "54px", borderRadius: "50%", border: "4px solid #fff", background: "#00A859", color: "#fff", fontSize: "26px", fontWeight: 700, boxShadow: "0 4px 12px rgba(33,150,243,0.45)" }}>+</button>
        </div>
        <button type="button" onClick={() => { setTab("Iptal"); if (history.length === 0) yukleGecmis(); }} style={{ background: "none", border: "none", fontSize: "11px", fontWeight: 800, color: tab === "Iptal" ? "#13315C" : "#64748b" }}>⊗<br/>İptal</button>
        <button type="button" onClick={() => setTab("Ayar")} style={{ background: "none", border: "none", fontSize: "11px", fontWeight: 800, color: tab === "Ayar" ? "#13315C" : "#64748b" }}>⚙️<br/>GİB Ayar</button>
      </div>
    </div>
</div>
  );
}

