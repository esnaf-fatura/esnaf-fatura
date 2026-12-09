"use client";
import { useState } from "react";

export default function AdminPanel() {
  const [pass, setPass] = useState("");
  const [authed, setAuthed] = useState(false);
  const [subs, setSubs] = useState<any[]>([]);
  const [exps, setExps] = useState<any[]>([]);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  const callApi = async (payload: any) => {
    setLoading(true); setErr("");
    try {
      const r = await fetch("/api/admin/users", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ adminPass: pass, ...payload }) });
      const d = await r.json();
      if (!d.success) { setErr(d.error || "Hata"); setLoading(false); return; }
      setAuthed(true); setSubs(d.subscribers || []); setExps(d.expenses || []);
    } catch { setErr("Bağlantı hatası"); }
    setLoading(false);
  };

  const indirUyeExcel = (gibUser?: string) => {
    const rows = gibUser ? exps.filter(x => x.gib_user === gibUser) : exps;
    if (rows.length === 0) return alert("Bu kayıt için gider fişi bulunamadı.");
    const baslik = "Esnaf GIB Kodu;Tarih;Fis No;Satici VKN;Satici Unvan;Defter Beyan Kalemi;KDV Orani;Matrah;KDV Tutari;Toplam Tutar\n";
    const body = rows.map(x => {
      const val = Number(x.tutar) || 0;
      const kdv = Number(x.kdv) || 0;
      const mat = (val / (1 + kdv / 100)).toFixed(2).replace(".", ",");
      const kdvT = (val - Number(mat.replace(",", "."))).toFixed(2).replace(".", ",");
      return `${x.gib_user};${x.tarih};${x.fis_no || "OKC-" + x.id};${x.vkn || ""};${String(x.satici || "").replace(/;/g, " ")};${x.gider_turu || ""};${kdv};${mat};${kdvT};${val.toFixed(2).replace(".", ",")}`;
    }).join("\n");
    const blob = new Blob(["\uFEFF" + baslik + body], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `oda-muhasebe-dbs-${gibUser || "tum-uyeler"}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  if (!authed) {
    return (
      <div style={{ minHeight: "100vh", background: "#eef2f6", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", fontFamily: "sans-serif" }}>
        <form onSubmit={e => { e.preventDefault(); callApi({}); }} style={{ background: "#fff", padding: "24px", borderRadius: "16px", width: "100%", maxWidth: "360px", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" }}>
          <b style={{ fontSize: "18px", color: "#144968", display: "block", marginBottom: "6px" }}>Esnaf Fatura — Oda & Yönetici Paneli</b>
          <p style={{ fontSize: "12px", color: "#64748b", marginBottom: "14px" }}>Üye aboneliklerini ve Defter Beyan gider çıktısını yönetmek için şifrenizi girin.</p>
          <input type="password" value={pass} onChange={e => setPass(e.target.value)} placeholder="Yönetici Şifresi" style={{ width: "100%", padding: "12px", border: "2px solid #cbd5e1", borderRadius: "10px", fontSize: "15px", marginBottom: "10px" }} required />
          <button type="submit" disabled={loading} style={{ width: "100%", padding: "12px", border: "none", borderRadius: "10px", background: "#144968", color: "#fff", fontWeight: 800, fontSize: "15px" }}>{loading ? "Giriş yapılıyor..." : "Panele Gir"}</button>
          {err && <div style={{ color: "#dc2626", fontSize: "12px", fontWeight: 700, marginTop: "8px" }}>{err}</div>}
        </form>
      </div>
    );
  }

  const filteredSubs = subs.filter(s => `${s.gib_user} ${s.title}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div style={{ minHeight: "100vh", background: "#eef2f6", padding: "16px", fontFamily: "sans-serif", color: "#0f172a" }}>
      <div style={{ maxWidth: "960px", margin: "0 auto" }}>
        <div style={{ background: "#144968", color: "#fff", padding: "16px", borderRadius: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "12px" }}>
          <div><b style={{ fontSize: "18px" }}>Oda & Yönetici Paneli</b><div style={{ fontSize: "12px", opacity: 0.85 }}>Toplam {subs.length} Üye • {exps.length} Kayıtlı Gider Fişi</div></div>
          <div style={{ display: "flex", gap: "8px" }}>
            <button type="button" onClick={() => indirUyeExcel()} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "9px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 800 }}>📊 Tüm Üyeler DBS Excel</button>
            <button type="button" onClick={() => callApi({})} style={{ background: "rgba(255,255,255,0.2)", color: "#fff", border: "none", padding: "9px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 700 }}>↻ Yenile</button><button type="button" onClick={() => { setAuthed(false); setPass(""); setSubs([]); setExps([]); }} style={{ background: "#dc2626", color: "#fff", border: "none", padding: "9px 12px", borderRadius: "10px", fontSize: "12px", fontWeight: 800 }}>Çıkış Yap</button>
          </div>
        </div>
        <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="GİB Kodu veya Plaka / Ünvan Ara..." style={{ width: "100%", padding: "11px 14px", borderRadius: "12px", border: "1px solid #cbd5e1", marginBottom: "12px", fontSize: "14px", background: "#fff" }} />
        <div style={{ background: "#fff", borderRadius: "16px", overflowX: "auto", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ background: "#f8fafc", borderBottom: "2px solid #e2e8f0", textAlign: "left" }}>
                <th style={{ padding: "12px" }}>GİB Kodu / Plaka</th>
                <th style={{ padding: "12px" }}>Abonelik Bitiş</th>
                <th style={{ padding: "12px" }}>Gider Fişi</th>
                <th style={{ padding: "12px" }}>Abonelik Faturası</th>
                <th style={{ padding: "12px" }}>İşlemler</th>
              </tr>
            </thead>
            <tbody>
              {filteredSubs.map(s => {
                const uExps = exps.filter(x => x.gib_user === s.gib_user);
                const uTot = uExps.reduce((a, b) => a + (Number(b.tutar) || 0), 0);
                const active = s.expires_at && new Date(s.expires_at) > new Date();
                return (
                  <tr key={s.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px" }}><b>{s.gib_user}</b><div style={{ fontSize: "11px", color: "#64748b" }}>{s.title || "-"}</div></td>
                    <td style={{ padding: "12px" }}><span style={{ padding: "3px 8px", borderRadius: "99px", fontSize: "11px", fontWeight: 800, background: active ? "#dcfce7" : "#fee2e2", color: active ? "#166534" : "#991b1b" }}>{s.expires_at ? new Date(s.expires_at).toLocaleDateString("tr-TR") : "Deneme"}</span></td>
                    <td style={{ padding: "12px" }}><b>{uExps.length} Adet</b><div style={{ fontSize: "11px", color: "#144968" }}>{uTot.toFixed(2)} TL</div></td>
                    <td style={{ padding: "12px" }}><button type="button" onClick={() => callApi({ action: "toggle_invoice", id: s.id })} style={{ padding: "5px 9px", borderRadius: "8px", border: "1px solid #cbd5e1", background: s.invoice_issued ? "#dcfce7" : "#fff", fontSize: "11px", fontWeight: 800 }}>{s.invoice_issued ? "✅ Kesildi" : "Kesilmedi"}</button></td>
                    <td style={{ padding: "12px", display: "flex", gap: "6px", flexWrap: "wrap" }}>
                      <button type="button" onClick={() => callApi({ action: "extend_year", id: s.id })} style={{ padding: "6px 9px", borderRadius: "8px", border: "none", background: "#144968", color: "#fff", fontSize: "11px", fontWeight: 800 }}>+1 Yıl Uzat</button>
                      <button type="button" onClick={() => indirUyeExcel(s.gib_user)} style={{ padding: "6px 9px", borderRadius: "8px", border: "1px solid #16a34a", background: "#f0fdf4", color: "#15803d", fontSize: "11px", fontWeight: 800 }}>📊 DBS Excel</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
