"use client";
import { useState, useEffect } from "react";

export default function GelenFisPanel() {
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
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

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => setImg(String(r.result || ""));
    r.readAsDataURL(f);
  };

  const kaydet = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(String(tutar).replace(",", ".")) || 0;
    if (val <= 0) return alert("Geçerli bir tutar girin.");
    const item = { id: Date.now(), tarih, satici: satici || "Genel Gider / Akaryakıt", tutar: val, kdv, tip, img: img || undefined };
    const next = [item, ...list];
    setList(next);
    try { localStorage.setItem("esnaffatura_expenses", JSON.stringify(next)); } catch {
      const noImg = [{ ...item, img: undefined }, ...list];
      setList(noImg);
      localStorage.setItem("esnaffatura_expenses", JSON.stringify(noImg));
    }
    setSatici(""); setTutar(""); setImg(""); setOpen(false);
  };

  const toplam = list.reduce((a, b) => a + b.tutar, 0);

  return (
    <div style={{ background: "#fff", borderRadius: "16px", padding: "14px", boxShadow: "0 2px 8px rgba(0,0,0,0.05)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
        <div>
          <b style={{ fontSize: "15px", color: "#144968" }}>Gelen Faturalar & ÖKC Fişleri</b>
          <div style={{ fontSize: "12px", color: "#64748b" }}>Toplam Gider: <b>{toplam.toFixed(2)} TL</b></div>
        </div>
        <button type="button" onClick={() => setOpen(true)} style={{ background: "#144968", color: "#fff", border: "none", padding: "9px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 800, cursor: "pointer" }}>📷 Fiş / Fatura Ekle</button>
      </div>

      {list.length === 0 ? (
        <p style={{ fontSize: "12.5px", color: "#64748b", textAlign: "center", padding: "16px 0" }}>
          Elden teslim edilen e-Arşiv faturaları veya yakıt/bakım ÖKC fişlerini kamerayla çekip buraya ekleyebilirsiniz.
        </p>
      ) : list.map(x => (
        <div key={x.id} style={{ borderTop: "1px solid #e2e8f0", padding: "10px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <b style={{ fontSize: "13px" }}>↓ {x.satici}</b>
            <div style={{ fontSize: "11px", color: "#64748b" }}>{x.tarih} • {x.tip} • %{x.kdv} KDV</div>
          </div>
          <div style={{ textAlign: "right" }}>
            <b style={{ fontSize: "14px" }}>{x.tutar.toFixed(2)} TL</b>
            <div style={{ display: "flex", gap: "4px", justifyContent: "flex-end", marginTop: "4px" }}>
              {x.img && <button type="button" onClick={() => setViewImg(x.img)} style={{ fontSize: "10px", padding: "3px 6px", borderRadius: "6px", border: "1px solid #cbd5e1" }}>Gör</button>}
              <button type="button" onClick={() => { const n = list.filter(i => i.id !== x.id); setList(n); localStorage.setItem("esnaffatura_expenses", JSON.stringify(n)); }} style={{ fontSize: "10px", padding: "3px 6px", borderRadius: "6px", border: "none", background: "#fee2e2", color: "#dc2626" }}>Sil</button>
            </div>
          </div>
        </div>
      ))}

      {open && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: "14px", zIndex: 50 }}>
          <form onSubmit={kaydet} style={{ background: "#fff", borderRadius: "16px", padding: "16px", width: "100%", maxWidth: "380px" }}>
            <b style={{ fontSize: "15px", display: "block", marginBottom: "10px" }}>📷 ÖKC Fişi / Gelen Fatura Ekle</b>
            <label style={{ display: "block", padding: "12px", border: "2px dashed #144968", borderRadius: "10px", background: "#eff6ff", textAlign: "center", fontSize: "12px", fontWeight: 800, color: "#144968", marginBottom: "8px", cursor: "pointer" }}>
              {img ? "✅ Fotoğraf Seçildi" : "📷 Kamera ile Çek / Galeriden Seç"}
              <input type="file" accept="image/*" capture="environment" onChange={onFile} style={{ display: "none" }} />
            </label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
              <button type="button" onClick={() => setTip("ÖKC Fişi")} style={{ padding: "7px", borderRadius: "8px", border: "1px solid #144968", background: tip === "ÖKC Fişi" ? "#144968" : "#fff", color: tip === "ÖKC Fişi" ? "#fff" : "#000", fontSize: "11px", fontWeight: 700 }}>ÖKC Fişi</button>
              <button type="button" onClick={() => setTip("Elden e-Arşiv Fatura")} style={{ padding: "7px", borderRadius: "8px", border: "1px solid #144968", background: tip !== "ÖKC Fişi" ? "#144968" : "#fff", color: tip !== "ÖKC Fişi" ? "#fff" : "#000", fontSize: "11px", fontWeight: 700 }}>Elden Fatura</button>
            </div>
            <input type="text" value={satici} onChange={e => setSatici(e.target.value)} placeholder="Satıcı (Örn: Opet Nazilli)" style={{ width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "8px", fontSize: "14px" }} required />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
              <input type="number" inputMode="decimal" value={tutar} onChange={e => setTutar(e.target.value)} placeholder="Tutar (TL)" style={{ width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px", fontWeight: 800 }} required />
              <select value={kdv} onChange={e => setKdv(Number(e.target.value))} style={{ width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "14px" }}>
                <option value={20}>%20 KDV</option><option value={10}>%10 KDV</option><option value={1}>%1 KDV</option><option value={0}>%0 KDV</option>
              </select>
            </div>
            <input type="date" value={tarih} onChange={e => setTarih(e.target.value)} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "10px" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <button type="button" onClick={() => setOpen(false)} style={{ padding: "10px", borderRadius: "8px", border: "1px solid #cbd5e1" }}>İptal</button>
              <button type="submit" style={{ padding: "10px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 800 }}>Kaydet</button>
            </div>
          </form>
        </div>
      )}

      {viewImg && (
        <div onClick={() => setViewImg(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 60 }}>
          <img src={viewImg} alt="Fiş" style={{ maxWidth: "100%", maxHeight: "85vh", borderRadius: "10px" }} />
        </div>
      )}
    </div>
  );
}
