"use client";
import React from "react";

export default function YeniFaturaForm(p: any) {
  const { KATALOG, grup, setGrup, idx, setIdx, isBasit, h, vkn, setVkn, sorgulaVkn, aliciStatus, aliciTitle, setAliciTitle, invoiceDate, setInvoiceDate, customDesc, setCustomDesc, calcMode, setCalcMode, rawAmount, setRawAmount, qty, setQty, unitPrice, setUnitPrice, kdvDahil, setKdvDahil, extraLines, setExtraLines, pay, setPay, matrah, kdv, tevAktif, tev, odenecek, faturaKes, loading, smsStep, setSmsStep, smsCode, setSmsCode, onaylaSms, previewInvoice, setPreviewInvoice } = p;
  return (
    <div style={{ background: "#fff", borderRadius: "16px", padding: "14px" }}>
      <b style={{ fontSize: "15px", color: "#13315C", display: "block", marginBottom: "8px" }}>Yeni GİB e-Arşiv Fatura Kes</b>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
        <button type="button" onClick={() => { setGrup("yolcu"); setIdx(0); }} style={{ padding: "9px", borderRadius: "10px", border: "2px solid #13315C", background: grup === "yolcu" ? "#13315C" : "#fff", color: grup === "yolcu" ? "#fff" : "#0f172a", fontWeight: 800, fontSize: "12px" }}>🚕 Yolcu / Servis</button>
        <button type="button" onClick={() => { setGrup("yuk"); setIdx(0); }} style={{ padding: "9px", borderRadius: "10px", border: "2px solid #13315C", background: grup === "yuk" ? "#13315C" : "#fff", color: grup === "yuk" ? "#fff" : "#0f172a", fontWeight: 800, fontSize: "12px" }}>🚛 Yük / Nakliye</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "8px", marginBottom: "12px" }}>
        {KATALOG[grup].map((item: any, kIdx: number) => (
          <button key={kIdx} type="button" onClick={() => setIdx(kIdx)} style={{ padding: "7px 10px", borderRadius: "9px", border: "1px solid #cbd5e1", background: idx === kIdx ? "#00A859" : "#f8fafc", color: idx === kIdx ? "#fff" : "#0f172a", fontSize: "11.5px", fontWeight: 700, whiteSpace: "nowrap" }}>{item.ad} (%{isBasit ? 0 : item.kdv})</button>
        ))}
      </div>
      <div style={{ display: "flex", gap: "6px", marginBottom: "6px" }}>
        <input type="text" inputMode="numeric" maxLength={11} value={vkn} onChange={e => { setVkn(e.target.value); if (e.target.value.length >= 10) sorgulaVkn(e.target.value); }} placeholder="Alıcı VKN (10) veya TCKN (11)" style={{ flex: 1, padding: "11px", border: "2px solid #cbd5e1", borderRadius: "10px", fontSize: "15px", fontWeight: 700 }} />
        <button type="button" onClick={() => sorgulaVkn()} style={{ padding: "0 12px", borderRadius: "10px", border: "none", background: "#13315C", color: "#fff", fontWeight: 800, fontSize: "12px" }}>Sorgula</button>
      </div>
      {Array.isArray(p.history)&&p.history.length>0&&(<div style={{display:"flex",gap:"5px",overflowX:"auto",paddingBottom:"6px",marginBottom:"6px"}}>{Array.from(new Map(p.history.filter((x:any)=>x.aliciVknTckn).map((x:any)=>[x.aliciVknTckn,x])).values()).slice(0,8).map((c:any,i:number)=>(<button key={i} type="button" onClick={()=>{setVkn(c.aliciVknTckn);setAliciTitle(c.aliciUnvanAdSoyad||c.aliciUnvan||"");}} style={{padding:"5px 9px",borderRadius:"99px",border:"1px solid #bfdbfe",background:"#eff6ff",color:"#00A859",fontSize:"11px",fontWeight:700,whiteSpace:"nowrap"}}>★ {(c.aliciUnvanAdSoyad||c.aliciVknTckn).slice(0,22)}</button>))}</div>)}
      {aliciStatus && <div style={{ fontSize: "11.5px", fontWeight: 700, color: "#15803d", marginBottom: "6px" }}>{aliciStatus}</div>}
      <input type="text" value={aliciTitle} onChange={e => setAliciTitle(e.target.value)} placeholder="Alıcı Adı Soyadı veya Firma Ünvanı" style={{ width: "100%", padding: "10px", border: "1px solid #cbd5e1", borderRadius: "10px", fontSize: "14px", fontWeight: 700, marginBottom: "8px" }} />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
        <input type="date" value={invoiceDate} onChange={e => setInvoiceDate(e.target.value)} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "10px", fontSize: "13px", fontWeight: 700 }} />
        <input type="text" value={customDesc} onChange={e => setCustomDesc(e.target.value)} placeholder={h.ad} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "10px", fontSize: "13px", fontWeight: 700 }} />
      </div>
      <div style={{ display: "flex", gap: "4px", marginBottom: "6px" }}>
        <button type="button" onClick={() => setCalcMode("total")} style={{ flex: 1, padding: "6px", border: "1px solid #cbd5e1", borderRadius: "8px", background: calcMode === "total" ? "#00A859" : "#f8fafc", color: calcMode === "total" ? "#fff" : "#0f172a", fontWeight: 700, fontSize: "11px" }}>Toplam Tutar</button>
        <button type="button" onClick={() => setCalcMode("qty")} style={{ flex: 1, padding: "6px", border: "1px solid #cbd5e1", borderRadius: "8px", background: calcMode === "qty" ? "#00A859" : "#f8fafc", color: calcMode === "qty" ? "#fff" : "#0f172a", fontWeight: 700, fontSize: "11px" }}>Kişi / Adet × Fiyat</button>
      </div>
      {calcMode === "total" ? (
        <input type="number" inputMode="decimal" value={rawAmount} onChange={e => setRawAmount(e.target.value)} placeholder="Tutar Örn: 1500" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "18px", fontWeight: 800 }} />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
          <input type="number" value={qty} onChange={e => setQty(e.target.value)} placeholder="Adet / Kişi" style={{ width: "100%", padding: "11px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700 }} />
          <input type="number" inputMode="decimal" value={unitPrice} onChange={e => setUnitPrice(e.target.value)} placeholder="Birim Fiyat" style={{ width: "100%", padding: "11px", border: "2px solid #cbd5e1", borderRadius: "12px", fontSize: "16px", fontWeight: 700 }} />
        </div>
      )}
      {!isBasit && (<div style={{ marginTop: "8px", display: "flex", gap: "14px", fontSize: "13px", fontWeight: 700 }}>
        <span onClick={() => setKdvDahil(true)} style={{ cursor: "pointer" }}>{kdvDahil ? "🔘" : "⚪"} KDV Dahil</span>
        <span onClick={() => setKdvDahil(false)} style={{ cursor: "pointer" }}>{!kdvDahil ? "🔘" : "⚪"} KDV Hariç</span></div>)}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px", marginTop: "8px" }}>
        {(["nakit", "kart", "havale"] as const).map(pm => (
          <button key={pm} type="button" onClick={() => setPay(pm)} style={{ padding: "8px", border: "2px solid #cbd5e1", borderRadius: "10px", background: pay === pm ? "#00A859" : "#f8fafc", color: pay === pm ? "#fff" : "#0f172a", fontWeight: 800, fontSize: "12px" }}>{pm.toUpperCase()}</button>
        ))}
      </div>
      <div style={{ background: "#0f172a", color: "#fff", borderRadius: "14px", padding: "12px", marginTop: "10px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}><span>Matrah:</span><b>{matrah.toFixed(2)} TL</b></div>
        {!isBasit && <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px" }}><span>KDV (%{h.kdv}):</span><b>{kdv.toFixed(2)} TL</b></div>}
        {tevAktif && <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", color: "#fbbf24" }}><span>Tevkifat:</span><b>-{tev.toFixed(2)} TL</b></div>}
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "19px", fontWeight: 900, borderTop: "1px solid rgba(255,255,255,.2)", paddingTop: "6px", marginTop: "6px", color: "#38bdf8" }}><span>ÖDENECEK:</span><span>{odenecek.toFixed(2)} TL</span></div>
      </div>
      <button type="button" onClick={() => faturaKes(true)} disabled={loading} style={{ width: "100%", padding: "11px", border: "2px solid #2563eb", borderRadius: "12px", background: "#eff6ff", color: "#00A859", fontSize: "13px", fontWeight: 800, marginTop: "10px" }}>GİB TASLAK ÖNİZLE</button>
      <button type="button" onClick={() => faturaKes(false)} disabled={loading} style={{ width: "100%", padding: "14px", border: "none", borderRadius: "14px", background: "#16a34a", color: "#fff", fontSize: "16px", fontWeight: 900, marginTop: "8px" }}>{loading ? "GÖNDERİLİYOR..." : "FATURAYI KES VE GÖNDER"}</button>
          {smsStep && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", zIndex: 50 }}>
          <form onSubmit={onaylaSms} style={{ background: "#fff", borderRadius: "16px", padding: "18px", width: "100%", maxWidth: "360px" }}>
            <b style={{ fontSize: "16px" }}>GİB SMS Onayı</b>
            <p style={{ fontSize: "12px", color: "#475569" }}>{smsStep.maskedPhone} kodunu girin:</p>
            <input type="text" inputMode="numeric" value={smsCode} onChange={e => setSmsCode(e.target.value)} placeholder="6 Haneli Kod" style={{ width: "100%", padding: "12px", border: "2px solid #13315C", borderRadius: "10px", fontSize: "18px", textAlign: "center", marginBottom: "10px" }} required />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              <button type="button" onClick={() => setSmsStep(null)} style={{ padding: "10px", borderRadius: "8px" }}>Vazgeç</button>
              <button type="submit" disabled={loading} style={{ padding: "10px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 800 }}>Onayla</button>
            </div>
          </form>
        </div>
      )}
</div>
  );
}
