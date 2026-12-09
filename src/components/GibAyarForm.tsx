"use client";
import React from "react";

export default function GibAyarForm({ gibUser, setGibUser, gibPass, setGibPass, taxRegime, setTaxRegime, plakaNot, setPlakaNot, ayarKaydet, ayarMsg }: any) {
  return (
    <form onSubmit={ayarKaydet} style={{ background: "#fff", borderRadius: "16px", padding: "16px", boxShadow: "0 2px 10px rgba(0,0,0,.05)" }}>
      <b style={{ fontSize: "16px", display: "block", marginBottom: "12px" }}>GİB Portal & Esnaf Ayarları</b>
      <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>GİB Kullanıcı Kodu (8 Hane)</div>
      <input type="text" value={gibUser} onChange={e => setGibUser(e.target.value)} placeholder="Örn: 27817345" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700, marginBottom: "10px" }} required />
      <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>GİB Şifre</div>
      <input type="password" value={gibPass} onChange={e => setGibPass(e.target.value)} placeholder="GİB Portal şifreniz" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700, marginBottom: "10px" }} required />
      <div style={{ fontSize: "12px", fontWeight: 700, marginBottom: "4px" }}>Mükellefiyet Türü</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "10px" }}>
        <button type="button" onClick={() => setTaxRegime("gercek")} style={{ padding: "10px", border: "2px solid #144968", borderRadius: "10px", background: taxRegime === "gercek" ? "#144968" : "#fff", color: taxRegime === "gercek" ? "#fff" : "#0f172a", fontWeight: 700 }}>Gerçek Usul (KDV)</button>
        <button type="button" onClick={() => setTaxRegime("basit")} style={{ padding: "10px", border: "2px solid #144968", borderRadius: "10px", background: taxRegime === "basit" ? "#144968" : "#fff", color: taxRegime === "basit" ? "#fff" : "#0f172a", fontWeight: 700 }}>Basit Usul (%0)</button>
      </div>
      <input type="text" value={plakaNot} onChange={e => setPlakaNot(e.target.value)} placeholder="Sabit Fatura Notu / Plaka No" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "15px", fontWeight: 700, marginBottom: "12px" }} />
      <button type="submit" style={{ width: "100%", padding: "14px", border: "none", borderRadius: "12px", background: "#144968", color: "#fff", fontSize: "16px", fontWeight: 800 }}>Kaydet ve GİB Bağla</button>
      {ayarMsg && <div style={{ marginTop: "10px", fontSize: "13px", fontWeight: 700 }}>{ayarMsg}</div>}
    </form>
  );
}
