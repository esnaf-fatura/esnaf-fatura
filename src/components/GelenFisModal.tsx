"use client";
import { useState, useEffect } from "react";
import Tesseract from "tesseract.js";

const GIDER_TURLERI = [
  "Akaryakıt / Yakıt Gideri",
  "Bakım, Onarım & Yedek Parça",
  "Lastik & Yıkama Gideri",
  "Otoyol, Köprü & Otopark",
  "Haberleşme / Telefon / İnternet",
  "Kırtasiye & Genel İşletme Gideri",
  "Yemek & Temsil Ağırlama"
];

export default function GelenFisPanel({ gibUser = "", gibPass = "" }: { gibUser?: string; gibPass?: string }) {
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [scan, setScan] = useState(false);
  const [vkn, setVkn] = useState("");
  const [satici, setSatici] = useState("");
  const [giderTuru, setGiderTuru] = useState(GIDER_TURLERI[0]);
  const [tutar, setTutar] = useState("");
  const [kdv, setKdv] = useState(20);
  const [tarih, setTarih] = useState(() => new Date().toISOString().split("T")[0]);
  const [tip, setTip] = useState("ÖKC Fişi");
  const [img, setImg] = useState("");
  const [viewImg, setViewImg] = useState<string | null>(null);

  useEffect(() => {
    try { setList(JSON.parse(localStorage.getItem("esnaffatura_expenses") || "[]")); } catch {}
  }, []);

  const sorgulaSaticiVkn = async (targetVkn: string) => {
    const q = targetVkn.replace(/\D/g, "");
    if (q.length < 10 || !gibUser || !gibPass) return;
    try {
      const res = await fetch("/api/gib/recipient", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gibUser, gibPass, vkn: q }) });
      const d = await res.json();
      if (d.success && d.recipient) {
        const unvan = d.recipient.unvan || `${d.recipient.adi || ""} ${d.recipient.soyadi || ""}`.trim();
        if (unvan) setSatici(unvan);
      }
    } catch {}
  };

  const indirExcelCsv = () => {
    if (list.length === 0) return alert("İndirilecek kayıt bulunamadı.");
    const baslik = "Tarih;Belge Turu;Satici VKN;Satici Unvan;Defter Beyan Gider Turu;KDV Orani;Matrah;KDV Tutari;Toplam Tutar\n";
    const satirlar = list.map(x => {
      const matrah = (x.tutar / (1 + x.kdv / 100)).toFixed(2).replace(".", ",");
      const kdvTut = (x.tutar - Number(matrah.replace(",", "."))).toFixed(2).replace(".", ",");
      return `${x.tarih};${x.tip};${x.vkn || ""};${x.satici};${x.giderTuru || ""};${x.kdv};${matrah};${kdvTut};${x.tutar.toFixed(2).replace(".", ",")}`;
    }).join("\n");
    const blob = new Blob(["\uFEFF" + baslik + satirlar], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `esnaf-gider-dbs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setScan(true);
    try {
      const dataUrl: string = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result || "")); r.readAsDataURL(f); });
      setImg(dataUrl);
      const processedUrl: string = await new Promise((res) => {
        const im = new Image();
        im.onload = () => {
          const scale = Math.min(1, 1200 / Math.max(im.width, im.height));
          const c = document.createElement("canvas");
          c.width = Math.round(im.width * scale); c.height = Math.round(im.height * scale);
          const ctx = c.getContext("2d")!;
          ctx.filter = "grayscale(100%) contrast(175%) brightness(108%)";
          ctx.drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL("image/jpeg", 0.9));
        };
        im.src = dataUrl;
      });
      const { data: { text } } = await Tesseract.recognize(processedUrl, "tur");
      const vknMatch = text.match(/(?:VKN|VD|VERGİ\s*NO|TCKN|V\.D\.)[^\d]{0,12}(\d{10,11})/i) || text.match(/\b(\d{10,11})\b/);
      if (vknMatch) { setVkn(vknMatch[1]); await sorgulaSaticiVkn(vknMatch[1]); }
      const dm = text.match(/(\d{2})[./-](\d{2})[./-](20\d{2})/);
      if (dm) setTarih(`${dm[3]}-${dm[2]}-${dm[1]}`);
      const topMatch = text.match(/(?:TOPLAM|GENEL\s*TOPLAM|TOP|ÖDENECEK|TUTAR)[^\d*]{0,15}\*?(\d{1,6}[.,]\d{2})/i);
      if (topMatch) setTutar(topMatch[1].replace(",", "."));
    } catch {}
    setScan(false);
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(String(tutar).replace(",", ".")) || 0;
    if (val <= 0) return alert("Geçerli bir tutar girin.");
    const next = [{ id: Date.now(), tarih, vkn, satici: satici || "Genel Gider", giderTuru, tutar: val, kdv, tip, img: img || undefined }, ...list];
    setList(next);
    try { localStorage.setItem("esnaffatura_expenses", JSON.stringify(next)); } catch {}
    setVkn(""); setSatici(""); setTutar(""); setImg(""); setOpen(false);
  };

  const toplam = list.reduce((a, b) => a + b.tutar, 0);
  return (
    <div style={{ background: "#fff", borderRadius: "16px", padding: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "6px" }}>
        <div><b style={{ fontSize: "14px", color: "#144968" }}>Gelen & ÖKC Fişleri</b><div style={{ fontSize: "12px", color: "#64748b" }}>Toplam: <b>{toplam.toFixed(2)} TL</b></div></div>
        <div style={{ display: "flex", gap: "4px" }}>
          <button type="button" onClick={indirExcelCsv} style={{ background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0", padding: "8px 9px", borderRadius: "9px", fontSize: "11px", fontWeight: 800 }}>📊 Excel/DBS</button>
          <button type="button" onClick={() => setOpen(true)} style={{ background: "#144968", color: "#fff", border: "none", padding: "8px 10px", borderRadius: "9px", fontSize: "11px", fontWeight: 800 }}>📷 Fiş Ekle</button>
        </div>
      </div>
      {list.map(x => (
        <div key={x.id} style={{ borderTop: "1px solid #e2e8f0", padding: "10px 0", display: "flex", justifyContent: "space-between" }}>
          <div><b style={{ fontSize: "13px" }}>↓ {x.satici}</b><div style={{ fontSize: "11px", color: "#144968", fontWeight: 700 }}>{x.giderTuru || "Genel Gider"}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{x.tarih} {x.vkn ? `• VKN: ${x.vkn}` : ""} • %{x.kdv} KDV</div></div>
          <div style={{ textAlign: "right" }}><b style={{ fontSize: "14px" }}>{x.tutar.toFixed(2)} TL</b><div style={{ marginTop: "4px" }}>{x.img && <button type="button" onClick={() => setViewImg(x.img)} style={{ fontSize: "10px", marginRight: "4px" }}>Gör</button>}<button type="button" onClick={() => { const n = list.filter(i => i.id !== x.id); setList(n); localStorage.setItem("esnaffatura_expenses", JSON.stringify(n)); }} style={{ fontSize: "10px", color: "#dc2626" }}>Sil</button></div></div>
        </div>
      ))}
      {open && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: "14px", zIndex: 50 }}>
          <form onSubmit={kaydet} style={{ background: "#fff", borderRadius: "16px", padding: "16px", width: "100%", maxWidth: "380px" }}>
            <b style={{ fontSize: "15px", display: "block", marginBottom: "8px" }}>📷 Akıllı VKN & Gider Fişi Okuyucu</b>
            <label style={{ display: "block", padding: "12px", border: "2px dashed #144968", borderRadius: "10px", background: "#eff6ff", textAlign: "center", fontSize: "12px", fontWeight: 800, color: "#144968", marginBottom: "8px" }}>{scan ? "⏳ VKN ve Tutar Okunuyor..." : (img ? "✅ Fiş Okundu (Değiştir)" : "📷 Fiş Fotoğrafı Çek / Seç")}<input type="file" accept="image/*" capture="environment" onChange={onFile} style={{ display: "none" }} /></label>
            <div style={{ display: "flex", gap: "6px", marginBottom: "8px" }}><input type="text" inputMode="numeric" maxLength={11} value={vkn} onChange={e => { setVkn(e.target.value); if (e.target.value.length >= 10) sorgulaSaticiVkn(e.target.value); }} placeholder="Satıcı VKN / TCKN" style={{ flex: 1, padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px", fontWeight: 700 }} /><button type="button" onClick={() => sorgulaSaticiVkn(vkn)} style={{ padding: "0 10px", borderRadius: "8px", border: "none", background: "#144968", color: "#fff", fontSize: "11px", fontWeight: 800 }}>GİB Bul</button></div>
            <input type="text" value={satici} onChange={e => setSatici(e.target.value)} placeholder="Resmi Satıcı Ünvanı" style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "8px", fontSize: "13px", fontWeight: 700 }} required />
            <select value={giderTuru} onChange={e => setGiderTuru(e.target.value)} style={{ width: "100%", padding: "9px", border: "1px solid #144968", borderRadius: "8px", marginBottom: "8px", fontSize: "13px", fontWeight: 700 }}>{GIDER_TURLERI.map(g => <option key={g} value={g}>{g}</option>)}</select>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}><input type="number" step="0.01" value={tutar} onChange={e => setTutar(e.target.value)} placeholder="Tutar (TL)" style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", fontWeight: 800 }} required /><select value={kdv} onChange={e => setKdv(Number(e.target.value))} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px" }}><option value={20}>%20 KDV</option><option value={10}>%10 KDV</option><option value={1}>%1 KDV</option><option value={0}>%0 KDV</option></select></div>
            <input type="date" value={tarih} onChange={e => setTarih(e.target.value)} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "10px" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}><button type="button" onClick={() => setOpen(false)} style={{ padding: "10px", borderRadius: "8px" }}>İptal</button><button type="submit" disabled={scan} style={{ padding: "10px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 800 }}>Kaydet</button></div>
          </form>
        </div>
      )}
      {viewImg && <div onClick={() => setViewImg(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 }}><img src={viewImg} alt="Fiş" style={{ maxWidth: "100%", maxHeight: "85vh" }} /></div>}
    </div>
  );
}
