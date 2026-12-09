"use client";
import { useState, useEffect } from "react";
import Tesseract from "tesseract.js";

export default function GelenFisPanel() {
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [scan, setScan] = useState(false);
  const [satici, setSatici] = useState("");
  const [tutar, setTutar] = useState("");
  const [kdv, setKdv] = useState(20);
  const [tarih, setTarih] = useState(() => new Date().toISOString().split("T")[0]);
  const [tip, setTip] = useState("ÖKC Fişi");
  const [img, setImg] = useState("");
  const [viewImg, setViewImg] = useState<string | null>(null);

  useEffect(() => {
    try { setList(JSON.parse(localStorage.getItem("esnaffatura_expenses") || "[]")); } catch {}
  }, []);

    const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setScan(true);
    try {
      const dataUrl: string = await new Promise((res) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result || ""));
        r.readAsDataURL(f);
      });
      setImg(dataUrl);

      const processedUrl: string = await new Promise((res) => {
        const im = new Image();
        im.onload = () => {
          const scale = Math.min(1, 1200 / Math.max(im.width, im.height));
          const c = document.createElement("canvas");
          c.width = Math.round(im.width * scale);
          c.height = Math.round(im.height * scale);
          const ctx = c.getContext("2d")!;
          ctx.filter = "grayscale(100%) contrast(175%) brightness(108%)";
          ctx.drawImage(im, 0, 0, c.width, c.height);
          res(c.toDataURL("image/jpeg", 0.9));
        };
        im.src = dataUrl;
      });

      const { data: { text } } = await Tesseract.recognize(processedUrl, "tur");
      const lines = text.split("\n").map(l => l.trim()).filter(l => l.length > 2);
      const firma = lines.find(l => /(A\.Ş|LTD|ŞTİ|PETROL|AKARYAKIT|TİC|SAN|MARKET|OTO|SERVİS)/i.test(l)) || lines.find(l => !/tarih|saat|fiş|no|vkn|vergi|kdv|toplam|teşekkür/i.test(l));
      if (firma) setSatici(firma.replace(/[^a-zA-ZçğıöşüÇĞİÖŞÜ0-9\s.&-]/g, "").trim().slice(0, 40));

      const dm = text.match(/(\d{2})[./-](\d{2})[./-](20\d{2})/);
      if (dm) setTarih(`${dm[3]}-${dm[2]}-${dm[1]}`);

      const topMatch = text.match(/(?:TOPLAM|GENEL\s*TOPLAM|TOP|ÖDENECEK|TUTAR)[^\d*]{0,15}\*?(\d{1,6}[.,]\d{2})/i);
      if (topMatch) {
        setTutar(topMatch[1].replace(",", "."));
      } else {
        const starNums = [...text.matchAll(/\*(\d{1,6}[.,]\d{2})/g)].map(m => Number(m[1].replace(",", "."))).filter(n => n > 0 && n < 200000);
        if (starNums.length > 0) setTutar(String(Math.max(...starNums)));
      }
    } catch {}
    setScan(false);
  };


  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(String(tutar).replace(",", ".")) || 0;
    if (val <= 0) return alert("Geçerli bir tutar girin.");
    const next = [{ id: Date.now(), tarih, satici: satici || "Genel Gider", tutar: val, kdv, tip, img: img || undefined }, ...list];
    setList(next);
    try { localStorage.setItem("esnaffatura_expenses", JSON.stringify(next)); } catch {}
    setSatici(""); setTutar(""); setImg(""); setOpen(false);
  };

  const toplam = list.reduce((a, b) => a + b.tutar, 0);

  return (
    <div style={{ background: "#fff", borderRadius: "16px", padding: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
        <div><b style={{ fontSize: "15px", color: "#144968" }}>Gelen Faturalar & ÖKC Fişleri</b><div style={{ fontSize: "12px", color: "#64748b" }}>Toplam: <b>{toplam.toFixed(2)} TL</b></div></div>
        <button type="button" onClick={() => setOpen(true)} style={{ background: "#144968", color: "#fff", border: "none", padding: "9px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 800 }}>📷 Fiş Ekle</button>
      </div>
      {list.map(x => (
        <div key={x.id} style={{ borderTop: "1px solid #e2e8f0", padding: "10px 0", display: "flex", justifyContent: "space-between" }}>
          <div><b style={{ fontSize: "13px" }}>↓ {x.satici}</b><div style={{ fontSize: "11px", color: "#64748b" }}>{x.tarih} • {x.tip} • %{x.kdv}</div></div>
          <div style={{ textAlign: "right" }}>
            <b style={{ fontSize: "14px" }}>{x.tutar.toFixed(2)} TL</b>
            <div style={{ marginTop: "4px" }}>
              {x.img && <button type="button" onClick={() => setViewImg(x.img)} style={{ fontSize: "10px", marginRight: "4px" }}>Gör</button>}
              <button type="button" onClick={() => { const n = list.filter(i => i.id !== x.id); setList(n); localStorage.setItem("esnaffatura_expenses", JSON.stringify(n)); }} style={{ fontSize: "10px", color: "#dc2626" }}>Sil</button>
            </div>
          </div>
        </div>
      ))}
      {open && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: "14px", zIndex: 50 }}>
          <form onSubmit={kaydet} style={{ background: "#fff", borderRadius: "16px", padding: "16px", width: "100%", maxWidth: "380px" }}>
            <b style={{ fontSize: "15px", display: "block", marginBottom: "8px" }}>📷 Akıllı Fiş Okuyucu</b>
            <label style={{ display: "block", padding: "12px", border: "2px dashed #144968", borderRadius: "10px", background: "#eff6ff", textAlign: "center", fontSize: "12px", fontWeight: 800, color: "#144968", marginBottom: "8px" }}>
              {scan ? "⏳ Fiş okunuyor..." : (img ? "✅ Okundu (Değiştir)" : "📷 Fotoğraf Çek / Seç")}
              <input type="file" accept="image/*" capture="environment" onChange={onFile} style={{ display: "none" }} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
              <button type="button" onClick={() => setTip("ÖKC Fişi")} style={{ padding: "7px", borderRadius: "8px", background: tip === "ÖKC Fişi" ? "#144968" : "#fff", color: tip === "ÖKC Fişi" ? "#fff" : "#000", fontSize: "11px" }}>ÖKC Fişi</button>
              <button type="button" onClick={() => setTip("Elden Fatura")} style={{ padding: "7px", borderRadius: "8px", background: tip !== "ÖKC Fişi" ? "#144968" : "#fff", color: tip !== "ÖKC Fişi" ? "#fff" : "#000", fontSize: "11px" }}>Elden Fatura</button>
            </div>
            <input type="text" value={satici} onChange={e => setSatici(e.target.value)} placeholder="Satıcı Adı" style={{ width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "8px" }} required />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
              <input type="number" step="0.01" value={tutar} onChange={e => setTutar(e.target.value)} placeholder="Tutar (TL)" style={{ width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px", fontWeight: 800 }} required />
              <select value={kdv} onChange={e => setKdv(Number(e.target.value))} style={{ width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px" }}><option value={20}>%20</option><option value={10}>%10</option><option value={0}>%0</option></select>
            </div>
            <input type="date" value={tarih} onChange={e => setTarih(e.target.value)} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "10px" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <button type="button" onClick={() => setOpen(false)} style={{ padding: "10px", borderRadius: "8px" }}>İptal</button>
              <button type="submit" disabled={scan} style={{ padding: "10px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 800 }}>Kaydet</button>
            </div>
          </form>
        </div>
      )}
      {viewImg && <div onClick={() => setViewImg(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 }}><img src={viewImg} alt="Fiş" style={{ maxWidth: "100%", maxHeight: "85vh" }} /></div>}
    </div>
  );
}
