"use client";
import { useState, useEffect } from "react";

interface Props {
  mode: "Giden" | "Iptal";
  history: any[];
  histLoading: boolean;
  onRefresh: () => void;
  onPdf: (inv: any) => void;
  onWp: (inv: any) => void;
  onRepeat: (inv: any) => void;
  onGoIptal: () => void;
}

export default function GidenIptalPanel({ mode, history, histLoading, onRefresh, onPdf, onWp, onRepeat, onGoIptal }: Props) {
  const [filter, setFilter] = useState<"tumu" | "bugun" | "hafta" | "buay" | "gecenay">("tumu");
  const [openId, setOpenId] = useState<string | null>(null);
  const [paid, setPaid] = useState<Record<string, boolean>>({});
  const [payModal, setPayModal] = useState<any>(null);

  useEffect(()=>{const u=localStorage.getItem("esnaffatura_gib_user")||"";if(u)fetch("/api/paid",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gibUser:u,action:"list"})}).then(r=>r.json()).then(d=>{if(d.success)setPaid(d.map||{});}).catch(()=>{});},[]);

  const togglePaid=async(id:string,val:boolean)=>{const next={...paid,[id]:val};setPaid(next);setPayModal(null);const u=localStorage.getItem("esnaffatura_gib_user")||"";if(u)fetch("/api/paid",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gibUser:u,action:"set",ettn:id,isPaid:val})}).catch(()=>{});};

  const parseDate = (s: string) => {
    if (!s) return null;
    const p = s.split(/[-/.]/);
    if (p.length !== 3) return null;
    return p[0].length === 4 ? new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])) : new Date(Number(p[2]), Number(p[1]) - 1, Number(p[0]));
  };

  const list = history.filter(inv => {
    if (mode === "Iptal" || filter === "tumu") return true;
    const d = parseDate(inv.belgeTarihi);
    if (!d) return true;
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (filter === "bugun") return d >= today;
    if (filter === "hafta") { const w = new Date(today); w.setDate(w.getDate() - 7); return d >= w; }
    if (filter === "buay") return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    if (filter === "gecenay") {
      const pm = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
      const py = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
      return d.getMonth() === pm && d.getFullYear() === py;
    }
    return true;
  });

  const toplam = list.reduce((a, b) => a + (Number(String(b.odenecekTutar || "0").replace(",", ".")) || 0), 0);

  if (mode === "Iptal") {
    return (
      <div style={{ background: "#fff", borderRadius: "16px", padding: "14px", border: "1px solid #cbd5e1" }}>
        <b style={{ fontSize: "15px", color: "#991b1b" }}>İptal Talebi & 7 Günlük Süre Kontrolü</b>
        <p style={{ fontSize: "12px", color: "#475569", margin: "4px 0 10px" }}>e-Arşiv faturalarda yasal iptal süresi <b>7 gündür</b>. Süresi dolmayan faturaları GİB Portal üzerinden iptal edebilirsiniz.</p>
        {history.length === 0 ? <p style={{ fontSize: "13px", color: "#64748b" }}>Fatura bulunamadı. Yenile butonuna basın.</p> : history.map((inv, idx) => {
          const d = parseDate(inv.belgeTarihi);
          const diff = d ? Math.floor((Date.now() - d.getTime()) / 86400000) : 99;
          const acik = diff <= 7;
          return (
            <div key={idx} style={{ borderTop: "1px solid #e2e8f0", padding: "10px 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <b style={{ fontSize: "13px" }}>{inv.aliciUnvanAdSoyad || inv.aliciVknTckn}</b>
                <div style={{ fontSize: "11px", color: "#64748b" }}>{inv.belgeTarihi} • {inv.odenecekTutar} TL</div>
                <span style={{ display: "inline-block", marginTop: "3px", fontSize: "10.5px", fontWeight: 800, padding: "2px 7px", borderRadius: "6px", background: acik ? "#fef3c7" : "#f1f5f9", color: acik ? "#92400e" : "#64748b" }}>
                  {acik ? `⏳ İptal Süresi Açık (Son ${Math.max(0, 7 - diff)} gün)` : "7 Günlük Süre Doldu"}
                </span>
              </div>
              {acik && <a href="https://efatura.gov.tr" target="_blank" rel="noreferrer" style={{ background: "#dc2626", color: "#fff", textDecoration: "none", padding: "7px 10px", borderRadius: "8px", fontSize: "11px", fontWeight: 800 }}>GİB İptal</a>}
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: "flex", gap: "6px", overflowX: "auto", paddingBottom: "8px" }}>
        {([{ id: "tumu", l: "Tümü" }, { id: "bugun", l: "Bugün" }, { id: "hafta", l: "Bu Hafta" }, { id: "buay", l: "Bu Ay" }, { id: "gecenay", l: "Geçen Ay" }] as const).map(f => (
          <button key={f.id} type="button" onClick={() => setFilter(f.id)} style={{ padding: "6px 11px", borderRadius: "10px", border: "1px solid #cbd5e1", background: filter === f.id ? "#144968" : "#fff", color: filter === f.id ? "#fff" : "#475569", fontSize: "12px", fontWeight: 700, whiteSpace: "nowrap" }}>{f.l}</button>
        ))}
      </div>
      <div style={{ background: "#fff", borderRadius: "12px", padding: "10px 12px", marginBottom: "10px", display: "flex", justifyContent: "space-between", alignItems: "center", border: "1px solid #e2e8f0" }}>
        <div><div style={{ fontSize: "11px", color: "#64748b", fontWeight: 700 }}>Dönem Toplamı ({list.length} Adet)</div><b style={{ fontSize: "16px" }}>{toplam.toFixed(2)} TL</b></div>
        <button type="button" onClick={onRefresh} style={{ padding: "7px 11px", borderRadius: "8px", border: "1px solid #144968", background: "#eff6ff", color: "#144968", fontSize: "12px", fontWeight: 800 }}>{histLoading ? "..." : "↻ Yenile"}</button>
      </div>
      {list.length === 0 ? <div style={{ background: "#fff", borderRadius: "14px", padding: "24px", textAlign: "center", color: "#64748b", fontSize: "13px" }}>Bu dönemde giden fatura bulunamadı.</div> : list.map((inv, i) => {
        const id = inv.ettn || inv.faturaUuid || String(i);
        const isOpen = openId === id;
        const isPaid = !!paid[id];
        return (
          <div key={id} style={{ background: "#fff", borderRadius: "14px", padding: "12px", marginBottom: "8px", border: "1px solid #e2e8f0" }}>
            <div onClick={() => setOpenId(isOpen ? null : id)} style={{ display: "flex", justifyContent: "space-between", cursor: "pointer" }}>
              <div>
                <b style={{ fontSize: "13.5px" }}>↑ {inv.aliciUnvanAdSoyad || inv.aliciVknTckn}</b>
                <div style={{ fontSize: "11px", color: "#64748b" }}>{inv.belgeNumarasi || "e-Arşiv"} • {inv.belgeTarihi}</div>
                <span style={{ display: "inline-block", marginTop: "4px", fontSize: "10.5px", fontWeight: 800, padding: "2px 8px", borderRadius: "99px", background: isPaid ? "#dcfce7" : "#fee2e2", color: isPaid ? "#166534" : "#991b1b" }}>● {isPaid ? "Ödendi" : "Ödenmedi"}</span>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "10.5px", color: "#16a34a", fontWeight: 700 }}>{inv.onayDurumu || "Onaylandı"}</div>
                <b style={{ fontSize: "14.5px" }}>{inv.odenecekTutar} TRY</b>
                <div style={{ fontSize: "12px", color: "#64748b" }}>{isOpen ? "▲" : "▼"}</div>
              </div>
            </div>
            {isOpen && (
              <div style={{ borderTop: "1px solid #f1f5f9", marginTop: "8px", paddingTop: "8px" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: "5px", marginBottom: "8px" }}>
                  <button type="button" onClick={onGoIptal} style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", padding: "7px 2px", borderRadius: "8px", fontSize: "11px", fontWeight: 800 }}>⊗ İptal</button>
                  <button type="button" onClick={() => onPdf(inv)} style={{ background: "#f8fafc", border: "1px solid #cbd5e1", color: "#1e3a8a", padding: "7px 2px", borderRadius: "8px", fontSize: "11px", fontWeight: 800 }}>👁 PDF</button>
                  <button type="button" onClick={() => onWp(inv)} style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#15803d", padding: "7px 2px", borderRadius: "8px", fontSize: "11px", fontWeight: 800 }}>↗ WP</button>
                  <button type="button" onClick={() => onRepeat(inv)} style={{ background: "#eff6ff", border: "1px solid #bfdbfe", color: "#1d4ed8", padding: "7px 2px", borderRadius: "8px", fontSize: "11px", fontWeight: 800 }}>↻ Tekrarla</button>
                </div>
                <button type="button" onClick={() => setPayModal(inv)} style={{ width: "100%", padding: "7px 10px", borderRadius: "8px", border: "1px solid #cbd5e1", background: "#f8fafc", display: "flex", justifyContent: "space-between", fontSize: "12px", fontWeight: 700 }}>
                  <span>Tahsilat: <b style={{ color: isPaid ? "#16a34a" : "#dc2626" }}>{isPaid ? "Ödendi" : "Ödenmedi"}</b></span><span>Değiştir ›</span>
                </button>
              </div>
            )}
          </div>
        );
      })}
      {payModal && (
        <div onClick={() => setPayModal(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "flex-end", zIndex: 50 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: "#fff", width: "100%", borderTopLeftRadius: "18px", borderTopRightRadius: "18px", padding: "16px 16px 26px" }}>
            <div style={{ fontSize: "13px", fontWeight: 800, color: "#64748b", marginBottom: "10px" }}>Tahsilat Durumunu Seçin</div>
            <button type="button" onClick={() => togglePaid(payModal.ettn || payModal.faturaUuid, true)} style={{ width: "100%", padding: "13px", borderRadius: "10px", border: "1px solid #bbf7d0", background: "#f0fdf4", color: "#166534", fontWeight: 800, textAlign: "left", marginBottom: "8px" }}>🟢 Ödendi</button>
            <button type="button" onClick={() => togglePaid(payModal.ettn || payModal.faturaUuid, false)} style={{ width: "100%", padding: "13px", borderRadius: "10px", border: "1px solid #fecaca", background: "#fef2f2", color: "#991b1b", fontWeight: 800, textAlign: "left" }}>🔴 Ödenmedi</button>
                    </div>
        </div>
      )}
    </div>
  );
}
