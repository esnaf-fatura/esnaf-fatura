"use client";
import { useState } from "react";

export default function ProfilMenu({ gibUser, gibConnected, onAyar, onCikis, onExcel }: any) {
  const [open, setOpen] = useState(false);
  const [guide, setGuide] = useState(false);

  const paylas = () => {
    const txt = "Esnaf Fatura ile cepten saniyeler içinde GİB e-Arşiv fatura kesip ÖKC fişlerini okutabiliyorum: " + window.location.origin;
    window.open("https://wa.me" + encodeURIComponent(txt), "_blank");
    setOpen(false);
  };

  return (
    <div style={{ position: "relative" }}>
      <button type="button" onClick={() => setOpen(!open)} style={{ padding: "6px 11px", borderRadius: "99px", border: "none", fontSize: "12px", fontWeight: 800, background: gibConnected ? "rgba(255,255,255,0.16)" : "#fef3c7", color: gibConnected ? "#fff" : "#92400e", display: "flex", alignItems: "center", gap: "5px" }}>
        <span>{gibConnected ? `● ${gibUser}` : "GİB Bağla"}</span><span>⌄</span>
      </button>

      {open && (
        <>
          <div onClick={() => setOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 40 }} />
          <div style={{ position: "absolute", right: 0, top: "38px", width: "245px", background: "#fff", color: "#0f172a", borderRadius: "16px", boxShadow: "0 10px 30px rgba(0,0,0,0.22)", padding: "6px 0", zIndex: 50, fontSize: "13.5px", fontWeight: 600 }}>
            <div onClick={() => { setOpen(false); onAyar(); }} style={{ padding: "12px 16px", borderBottom: "1px solid #f1f5f9", cursor: "pointer" }}>👤 Profil & GİB Ayarları</div>
            <div onClick={() => { setOpen(false); onExcel(); }} style={{ padding: "12px 16px", borderBottom: "1px solid #f1f5f9", cursor: "pointer" }}>📊 Müşavire DBS Excel İndir</div>
            <div onClick={() => { setOpen(false); setGuide(true); }} style={{ padding: "12px 16px", borderBottom: "1px solid #f1f5f9", cursor: "pointer" }}>❓ Kullanım Kılavuzu</div>
            <a href="https://wa.me" target="_blank" rel="noreferrer" onClick={() => setOpen(false)} style={{ display: "block", padding: "12px 16px", borderBottom: "1px solid #f1f5f9", color: "#0f172a", textDecoration: "none" }}>💬 Canlı Destek (WhatsApp)</a>
            <div onClick={paylas} style={{ padding: "12px 16px", borderBottom: "1px solid #f1f5f9", cursor: "pointer" }}>🔗 Uygulamayı Paylaş</div>
            {gibConnected && <div onClick={() => { setOpen(false); onCikis(); }} style={{ padding: "12px 16px", color: "#dc2626", fontWeight: 800, cursor: "pointer" }}>🚪 Güvenli Çıkış</div>}
          </div>
        </>
      )}

      {guide && (
        <div onClick={() => setGuide(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 60 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "#fff", color: "#0f172a", borderRadius: "16px", padding: "18px", width: "100%", maxWidth: "360px", fontSize: "13px" }}>
            <b style={{ fontSize: "16px", color: "#144968", display: "block", marginBottom: "8px" }}>Hızlı Kullanım Kılavuzu</b>
            <p style={{ marginBottom: "6px" }}><b>1. Fatura Kesme:</b> Alttaki mavi <b>+</b> butonuna basıp alıcıyı seçin, tutarı yazıp SMS ile onaylayın.</p>
            <p style={{ marginBottom: "6px" }}><b>2. ÖKC Fişi Okutma:</b> <b>Gelen/Fiş</b> sekmesinden fişin fotoğrafını çekin; VKN, Fiş No, Tarih ve Tutar otomatik okunur.</p>
            <p style={{ marginBottom: "12px" }}><b>3. Muhasebe Aktarımı:</b> <b>📊 Excel/DBS</b> butonuyla tüm gelir ve giderleri Defter Beyan uyumlu indirin.</p>
            <button type="button" onClick={() => setGuide(false)} style={{ width: "100%", padding: "10px", borderRadius: "10px", border: "none", background: "#144968", color: "#fff", fontWeight: 800 }}>Anladım</button>
          </div>
        </div>
      )}
    </div>
  );
}
