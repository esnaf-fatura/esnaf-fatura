"use client";

import { useState, useEffect } from "react";

interface Customer { id: number; name: string; company_name?: string; tax_number: string; }
interface InvoiceItem { description: string; quantity: number; unit_price: number; kdv_rate: number; }

export default function NewInvoicePage() {
  const [gibUser, setGibUser] = useState<string>("");
  const [gibPass, setGibPass] = useState<string>("");
  const [gibConnected, setGibConnected] = useState<boolean>(false);
  const [gibLoading, setGibLoading] = useState<boolean>(false);

  const [gibHistory, setGibHistory] = useState<any[]>([]);
  const [showHistory, setShowHistory] = useState<boolean>(false);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("");
  const [recipientVkn, setRecipientVkn] = useState<string>("");
  const [recipientTitle, setRecipientTitle] = useState<string>("");
  const [recipientVd, setRecipientVd] = useState<string>("");

  const [notes, setNotes] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [items, setItems] = useState<InvoiceItem[]>([
    { description: "", quantity: 1, unit_price: 0, kdv_rate: 20 }
  ]);

  const [smsStep, setSmsStep] = useState<{ token: string; ettn: string; oid: string; maskedPhone: string } | null>(null);
  const [smsCode, setSmsCode] = useState<string>("");

  useEffect(() => {
    fetch("/api/customers").then(res => res.json()).then(data => setCustomers(data || [])).catch(console.error);
    const savedUser = localStorage.getItem("esnaffatura_gib_user");
    const savedPass = localStorage.getItem("esnaffatura_gib_pass");
    if (savedUser && savedPass) {
      setGibUser(savedUser);
      setGibPass(savedPass);
      setGibConnected(true);
    }
  }, []);

  const handleGibLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setGibLoading(true);
    try {
      const res = await fetch("/api/gib/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gibUser, gibPass })
      });
      const data = await res.json();
      if (data.success) {
        localStorage.setItem("esnaffatura_gib_user", gibUser.trim());
        localStorage.setItem("esnaffatura_gib_pass", gibPass.trim());
        setGibConnected(true);
        alert("GİB e-Arşiv Portal bağlantısı başarılı! Bilgileriniz güvenli şekilde kaydedildi.");
      } else {
        alert("GİB Giriş Hatası: " + data.error);
      }
    } catch (err: any) {
      alert("Bağlantı hatası: " + err.message);
    }
    setGibLoading(false);
  };

  const handleFetchHistory = async () => {
    if (!gibUser || !gibPass) return alert("Önce GİB Portal girişi yapmalısınız.");
    setGibLoading(true);
    try {
      const res = await fetch("/api/gib/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gibUser, gibPass })
      });
      const data = await res.json();
      if (data.success) {
        setGibHistory(data.invoices || []);
        setShowHistory(true);
      } else {
        alert("Geçmiş faturalar alınamadı: " + data.error);
      }
    } catch (err: any) {
      alert("Hata: " + err.message);
    }
    setGibLoading(false);
  };

      const handleCopyOldInvoice = async (oldInv: any) => {
    const ettn = oldInv.ettn || oldInv.faturaUuid;
    if (!ettn) return alert("Fatura kimliği (ETTN) bulunamadı.");
    setGibLoading(true);
    try {
      const res = await fetch("/api/gib/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gibUser, gibPass, action: "detail", ettn })
      });
      const data = await res.json();
      if (data.success && data.detail) {
        const d = data.detail;
        setRecipientVkn(d.vknTckn || "");
        setRecipientTitle(d.aliciUnvan || `${d.aliciAdi || ""} ${d.aliciSoyadi || ""}`.trim());
        setRecipientVd(d.vergiDairesi || "");
        setNotes(d.not || "");
        if (Array.isArray(d.malHizmetTable) && d.malHizmetTable.length > 0) {
          setItems(d.malHizmetTable.map((m: any) => ({
            description: m.malHizmet || "Hizmet Bedeli",
            quantity: Number(String(m.miktar || "1").replace(",", ".")) || 1,
            unit_price: Number(String(m.birimFiyat || "0").replace(",", ".")) || 0,
            kdv_rate: Number(m.kdvOrani) || 20
          })));
        }
        setShowHistory(false);
      }
    } catch (err: any) {
      alert("Detay alınamadı: " + err.message);
    }
    setGibLoading(false);
  };


  const handleLookupVkn = async () => {
    if (!recipientVkn || recipientVkn.length < 10) return alert("Geçerli bir 10 haneli VKN veya 11 haneli TCKN girin.");
    if (!gibUser || !gibPass) return alert("Önce üstten GİB Portal girişi yapın.");
    setGibLoading(true);
    try {
      const res = await fetch("/api/gib/recipient", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gibUser, gibPass, vkn: recipientVkn })
      });
      const data = await res.json();
      if (data.success && data.recipient) {
        const r = data.recipient;
        const fullTitle = r.unvan || `${r.adi || ""} ${r.soyadi || ""}`.trim();
        setRecipientTitle(fullTitle || "Bireysel Müşteri");
        setRecipientVd(r.vergiDairesi || "");
      } else {
        alert("Müşteri bilgisi bulunamadı: " + (data.error || ""));
      }
    } catch (err: any) {
      alert("Sorgu hatası: " + err.message);
    }
    setGibLoading(false);
  };

  const handleSelectCustomer = (custId: string) => {
    setSelectedCustomerId(custId);
    const found = customers.find(c => String(c.id) === custId);
    if (found) {
      setRecipientVkn(found.tax_number || "");
      setRecipientTitle(found.company_name || found.name || "");
    }
  };

  const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
    const newItems = [...items];
       (newItems[index] as any)[field] = (field === "description") ? value : Number(value);

    setItems(newItems);
  };

  const matrahlar = items.map(i => Math.round(i.quantity * i.unit_price * 100) / 100);
  const kdvler = items.map((i, idx) => Math.round(matrahlar[idx] * (i.kdv_rate / 100) * 100) / 100);
  const totalMatrah = matrahlar.reduce((a, b) => a + b, 0);
  const totalKdv = kdvler.reduce((a, b) => a + b, 0);
  const totalAmount = totalMatrah + totalKdv;

  const handleSendOfficialGib = async () => {
    if (!gibUser || !gibPass) return alert("Lütfen önce GİB Kullanıcı Kodu ve Şifrenizi girin.");
    if (!recipientVkn) return alert("Lütfen alıcı VKN/TCKN bilgisini girin.");
    if (totalAmount <= 0) return alert("Fatura tutarı 0 TL'den büyük olmalıdır.");

    setLoading(true);
    try {
      const now = new Date();
      const tarih = now.toLocaleDateString("tr-TR");
      const saat = now.toTimeString().slice(0, 8);
      const isVkn = recipientVkn.trim().length === 10;

      const malHizmetTable = items.map((item, idx) => ({
        malHizmet: item.description || "Hizmet Bedeli",
        miktar: item.quantity,
        birim: "C62",
        birimFiyat: item.unit_price.toFixed(2),
        fiyat: matrahlar[idx].toFixed(2),
        iskontoOrani: 0,
        iskontoTutari: "0",
        iskontoNedeni: "",
        malHizmetTutari: matrahlar[idx].toFixed(2),
        kdvOrani: item.kdv_rate,
        vergiOrani: 0,
        kdvTutari: kdvler[idx].toFixed(2),
        vergininKdvTutari: "0",
        ozelMatrahTutari: "0",
        hesaplananotvtevkifatakatkisi: "0"
      }));

      const res = await fetch("/api/gib/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gibUser,
          gibPass,
          invoice: {
            tarih,
            saat,
            vknTckn: recipientVkn.trim(),
            aliciUnvan: isVkn ? recipientTitle : "",
            aliciAdi: !isVkn ? (recipientTitle.split(" ")[0] || "SAYIN") : "",
            aliciSoyadi: !isVkn ? (recipientTitle.split(" ").slice(1).join(" ") || "MÜŞTERİ") : "",
            vergiDairesi: recipientVd,
            malHizmetTable,
            matrah: totalMatrah,
            kdvTutar: totalKdv,
            vergilerDahil: totalAmount,
            odenecekTutar: totalAmount,
            not: notes
          }
        })
      });

      const data = await res.json();
      if (data.success) {
        setSmsStep({ token: data.token, ettn: data.ettn, oid: data.oid, maskedPhone: data.maskedPhone });
      } else {
        alert("GİB Taslak Hatası: " + data.error);
      }
    } catch (err: any) {
      alert("Bağlantı hatası: " + err.message);
    }
    setLoading(false);
  };

  const handleConfirmSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsStep || !smsCode) return;
    setLoading(true);
    try {
      const res = await fetch("/api/gib/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "confirm_sms",
          token: smsStep.token,
          oid: smsStep.oid,
          ettn: smsStep.ettn,
          smsSifre: smsCode
        })
      });
      const data = await res.json();
      if (data.success) {
        alert("TEBRİKLER! Resmi GİB e-Arşiv Faturanız başarıyla onaylandı ve kesildi!");
        setSmsStep(null);
        setSmsCode("");
        setItems([{ description: "", quantity: 1, unit_price: 0, kdv_rate: 20 }]);
      } else {
        alert("SMS Onay Hatası: " + data.error);
      }
    } catch (err: any) {
      alert("Hata: " + err.message);
    }
    setLoading(false);
  };

    const handleSaveDraftLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    let custId = selectedCustomerId;

    if (!custId) {
      if (!recipientVkn || !recipientTitle) {
        return alert("Lütfen listeden müşteri seçin veya VKN ve Unvan alanlarını doldurun.");
      }
      setLoading(true);
      try {
        const existing = customers.find(c => c.tax_number === recipientVkn.trim());
        if (existing) {
          custId = String(existing.id);
        } else {
          const cRes = await fetch("/api/customers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              name: recipientTitle.trim(),
              company_name: recipientTitle.trim(),
              tax_number: recipientVkn.trim(),
              tax_office: recipientVd.trim()
            })
          });
          const cData = await cRes.json();
          if (cData.id || cData.customer?.id) {
            custId = String(cData.id || cData.customer.id);
            setSelectedCustomerId(custId);
          } else {
            setLoading(false);
            return alert("Müşteri otomatik kaydedilemedi: " + (cData.error || ""));
          }
        }
      } catch (err: any) {
        setLoading(false);
        return alert("Müşteri kayıt hatası: " + err.message);
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_id: custId, notes, total_matrah: totalMatrah, total_kdv: totalKdv, total_amount: totalAmount,
          items: items.map((item, idx) => ({
            ...item, line_matrah: matrahlar[idx], line_kdv_amount: kdvler[idx], line_total_amount: matrahlar[idx] + kdvler[idx]
          }))
        })
      });
      const data = await res.json();
      if (data.success) alert("Müşteri rehbere eklendi ve yerel taslak başarıyla kaydedildi!");
      else alert("Hata: " + data.error);
    } catch (err: any) { alert("Hata: " + err.message); }
    setLoading(false);
  };
  return (
    <div style={{ padding: "20px", fontFamily: "sans-serif", maxWidth: "1000px", margin: "0 auto", color: "#333" }}>
      <div style={{ background: gibConnected ? "#e8f5e9" : "#fff3cd", border: "1px solid #ccc", padding: "15px", borderRadius: "8px", marginBottom: "20px" }}>
        <strong>{gibConnected ? "GIB e-Arsiv Portal Bagli (" + gibUser + ")" : "GIB e-Arsiv Portal Girisi"}</strong>
        {!gibConnected ? (
          <form onSubmit={handleGibLogin} style={{ display: "flex", gap: "8px", marginTop: "10px", flexWrap: "wrap" }}>
            <input type="text" placeholder="GIB Kullanici Kodu" value={gibUser} onChange={e => setGibUser(e.target.value)} style={{ padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} required />
            <input type="password" placeholder="GIB Sifre" value={gibPass} onChange={e => setGibPass(e.target.value)} style={{ padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} required />
            <button type="submit" disabled={gibLoading} style={{ background: "#28a745", color: "#fff", border: "none", padding: "8px 15px", borderRadius: "4px", fontWeight: "bold", cursor: "pointer" }}>
              {gibLoading ? "Baglaniyor..." : "Baglan ve Hatirla"}
            </button>
          </form>
        ) : (
          <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
            <button type="button" onClick={handleFetchHistory} disabled={gibLoading} style={{ background: "#007bff", color: "#fff", border: "none", padding: "8px 12px", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }}>
              Eski Faturalarim (Yeniden Kes)
            </button>
            <button type="button" onClick={() => { localStorage.removeItem("esnaffatura_gib_pass"); setGibConnected(false); }} style={{ background: "#6c757d", color: "#fff", border: "none", padding: "8px 12px", borderRadius: "4px", cursor: "pointer" }}>
              Sifre Degistir
            </button>
          </div>
        )}

        {showHistory && (
          <div style={{ marginTop: "12px", background: "#fff", padding: "10px", borderRadius: "6px", border: "1px solid #ddd" }}>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
              <strong>Son GIB Faturalariniz ({gibHistory.length})</strong>
              <button type="button" onClick={() => setShowHistory(false)} style={{ color: "red", border: "none", background: "none", cursor: "pointer" }}>Kapat</button>
            </div>
            {gibHistory.map((inv, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid #eee", fontSize: "0.9rem" }}>
                               <span>{inv.belgeTarihi || inv.faturaTarihi || "Kayıtlı Fatura"} - {inv.aliciUnvanAdSoyad || inv.aliciUnvan || inv.aliciVknTckn || "GİB Belgesi"} ({inv.odenecekTutar || inv.vergilerDahilToplamTutar || ""} TL)</span>

                <button type="button" onClick={() => handleCopyOldInvoice(inv)} style={{ background: "#17a2b8", color: "#fff", border: "none", padding: "4px 8px", borderRadius: "4px", cursor: "pointer" }}>Yeniden Kes</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {smsStep && (
        <div style={{ background: "#d1ecf1", border: "2px solid #0c5460", padding: "15px", borderRadius: "8px", marginBottom: "20px", textAlign: "center" }}>
          <h3 style={{ margin: "0 0 8px 0" }}>GIB SMS Onayi ({smsStep.maskedPhone})</h3>
          <form onSubmit={handleConfirmSms} style={{ display: "flex", justifyContent: "center", gap: "8px" }}>
            <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={smsCode} onChange={e => setSmsCode(e.target.value)} placeholder="6 Haneli Kod" style={{ padding: "10px", fontSize: "1.1rem", textAlign: "center", width: "160px", background: "#fff", color: "#000" }} required />
            <button type="submit" disabled={loading} style={{ background: "#28a745", color: "#fff", border: "none", padding: "10px 20px", fontWeight: "bold", borderRadius: "6px", cursor: "pointer" }}>
              {loading ? "Onaylaniyor..." : "Faturayi Resmilestir"}
            </button>
          </form>
        </div>
      )}

      <h2>Yeni Fatura Olustur</h2>
      <div style={{ background: "#f5f5f5", padding: "15px", borderRadius: "8px", marginBottom: "15px" }}>
        <select value={selectedCustomerId} onChange={e => handleSelectCustomer(e.target.value)} style={{ width: "100%", padding: "10px", marginBottom: "10px", background: "#fff", color: "#000" }}>
          <option value="">-- Kayitli Musteri Secin veya Asagiya VKN Yazın --</option>
          {customers.map(c => <option key={c.id} value={c.id}>{c.name} - {c.tax_number}</option>)}
        </select>
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <input type="text" maxLength={11} value={recipientVkn} onChange={e => setRecipientVkn(e.target.value)} placeholder="VKN / TCKN" style={{ flex: 1, padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} />
          <button type="button" onClick={handleLookupVkn} disabled={gibLoading} style={{ background: "#17a2b8", color: "#fff", border: "none", padding: "8px 12px", borderRadius: "4px", cursor: "pointer" }}>Sorgula</button>
          <input type="text" value={recipientTitle} onChange={e => setRecipientTitle(e.target.value)} placeholder="Alici Unvan / Ad Soyad" style={{ flex: 2, padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} />
          <input type="text" value={recipientVd} onChange={e => setRecipientVd(e.target.value)} placeholder="Vergi Dairesi" style={{ flex: 1, padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} />
        </div>
      </div>

      {items.map((item, idx) => (
        <div key={idx} style={{ display: "flex", gap: "8px", marginBottom: "8px", flexWrap: "wrap" }}>
          <input type="text" value={item.description} onChange={e => handleItemChange(idx, "description", e.target.value)} placeholder="Hizmet adi" style={{ flex: 3, padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} />
          <input type="number" min="1" value={item.quantity} onChange={e => handleItemChange(idx, "quantity", e.target.value)} style={{ width: "70px", padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} />
          <input type="number" min="0" step="0.01" value={item.unit_price} onChange={e => handleItemChange(idx, "unit_price", e.target.value)} placeholder="Fiyat" style={{ width: "110px", padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }} />
          <select value={item.kdv_rate} onChange={e => handleItemChange(idx, "kdv_rate", e.target.value)} style={{ width: "80px", padding: "8px", background: "#fff", color: "#000", border: "1px solid #ccc" }}>
            <option value="20">%20</option>
            <option value="10">%10</option>
            <option value="1">%1</option>
            <option value="0">%0</option>
          </select>
          <span style={{ padding: "8px", fontWeight: "bold" }}>{matrahlar[idx].toFixed(2)} TL</span>
          <button type="button" onClick={() => setItems(items.filter((_, i) => i !== idx))} disabled={items.length === 1} style={{ background: "#dc3545", color: "#fff", border: "none", padding: "6px 10px", borderRadius: "4px" }}>Sil</button>
        </div>
      ))}

      <button type="button" onClick={() => setItems([...items, { description: "", quantity: 1, unit_price: 0, kdv_rate: 20 }])} style={{ background: "#6c757d", color: "#fff", border: "none", padding: "8px 12px", borderRadius: "4px", marginBottom: "15px", cursor: "pointer" }}>+ Satir Ekle</button>

      <div style={{ background: "#f9f9f9", padding: "15px", borderRadius: "8px", marginBottom: "15px" }}>
        <textarea rows={2} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Fatura notu, plaka no veya IBAN..." style={{ width: "100%", padding: "8px", marginBottom: "10px", background: "#fff", color: "#000", border: "1px solid #ccc" }} />
        <div style={{ textAlign: "right", fontSize: "1.1rem" }}>
          Matrah: <strong>{totalMatrah.toFixed(2)} TL</strong> | KDV: <strong>{totalKdv.toFixed(2)} TL</strong> | Genel Toplam: <strong style={{ color: "#0056b3" }}>{totalAmount.toFixed(2)} TL</strong>
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <button type="button" onClick={handleSendOfficialGib} disabled={loading} style={{ flex: 2, background: "#28a745", color: "#fff", border: "none", padding: "14px", fontSize: "1rem", fontWeight: "bold", borderRadius: "6px", cursor: "pointer" }}>
          {loading ? "GIB Portal'a Iletiliyor..." : "Resmi GIB e-Arsiv Faturasi Kes (SMS Onayli)"}
        </button>
        <button type="button" onClick={handleSaveDraftLocal} disabled={loading} style={{ flex: 1, background: "#007bff", color: "#fff", border: "none", padding: "14px", fontSize: "1rem", fontWeight: "bold", borderRadius: "6px", cursor: "pointer" }}>
          Yerel Taslak Kaydet
        </button>
      </div>
    </div>
  );
}
