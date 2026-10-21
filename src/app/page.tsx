"use client";

import { FormEvent, useEffect, useState } from "react";

type Customer = {
  id: number;
  name: string;
  tax_number: string | null;
  phone: string | null;
};

export default function Home() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [name, setName] = useState("");
  const [taxNumber, setTaxNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  
  // Düzenleme Durumları
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editTaxNumber, setEditTaxNumber] = useState("");
  const [editPhone, setEditPhone] = useState("");

  const filteredCustomers = customers.filter((customer) => {
    const query = search.trim().toLocaleLowerCase("tr-TR");
    return (
      customer.name.toLocaleLowerCase("tr-TR").includes(query) ||
      (customer.tax_number ?? "").includes(query) ||
      (customer.phone ?? "").includes(query)
    );
  });

  async function loadCustomers() {
    try {
      const response = await fetch("/api/customers");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Müşteriler yüklenemedi.");
      setCustomers(data);
    } catch (err) {
      setMessage("Müşteriler yüklenemedi. Bağlantıyı kontrol edin.");
    } finally {
      setLoading(false);
    }
  }

  async function addCustomer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setSaving(true);

    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, taxNumber, phone }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Müşteri kaydedilemedi.");
      
      setCustomers((prev) => [data, ...prev]);
      setName("");
      setTaxNumber("");
      setPhone("");
      setMessage("Müşteri başarıyla kaydedildi.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  }

  function startEditing(customer: Customer) {
    setEditingId(customer.id);
    setEditName(customer.name);
    setEditTaxNumber(customer.tax_number ?? "");
    setEditPhone(customer.phone ?? "");
    setMessage("");
  }

  async function saveCustomer() {
    if (editingId === null) return;
    setMessage("");

    try {
      const response = await fetch(`/api/customers/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName,
          taxNumber: editTaxNumber,
          phone: editPhone,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Müşteri güncellenemedi.");

      setCustomers((prev) =>
        prev.map((item) => (item.id === editingId ? data : item))
      );
      setEditingId(null);
      setMessage("Müşteri başarıyla güncellendi.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Bir hata oluştu.");
    }
  }

  async function deleteCustomer(customer: Customer) {
    const confirmed = window.confirm(`"${customer.name}" silinsin mi?`);
    if (!confirmed) return;
    setMessage("");

    try {
      const response = await fetch(`/api/customers/${customer.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Müşteri silinemedi.");

      setCustomers((prev) => prev.filter((item) => item.id !== customer.id));
      setMessage("Müşteri başarıyla silindi.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Bir hata oluştu.");
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  const inputStyle = {
    display: "block",
    boxSizing: "border-box" as const,
    width: "100%",
    padding: 12,
    marginTop: 8,
    border: "1px solid #cbd5e1",
    borderRadius: 8,
    fontSize: 15,
  };

  const cellStyle = {
    padding: 12,
    borderBottom: "1px solid #e2e8f0",
    textAlign: "left" as const,
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f1f5f9", padding: 24, fontFamily: "Arial, sans-serif" }}>
      <div style={{ maxWidth: 1000, margin: "0 auto" }}>
        <header style={{ background: "#173b70", color: "white", padding: 24, borderRadius: 12, marginBottom: 24 }}>
          <h1>Esnaf Fatura</h1>
          <p>Müşteri ve Fatura Yönetim Paneli</p>
        </header>

        {message && (
          <div style={{ padding: 16, background: "#e0f2fe", color: "#0369a1", borderRadius: 8, marginBottom: 16, fontWeight: "bold" }}>
            {message}
          </div>
        )}

        <section style={{ background: "white", padding: 24, borderRadius: 12, marginBottom: 24 }}>
          <h2 style={{ marginBottom: 16 }}>Yeni Müşteri Kaydı</h2>
          <form onSubmit={addCustomer}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
              <label>
                Müşteri Adı / Unvanı
                <input style={inputStyle} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ör. Yılmaz Ticaret" required />
              </label>
              <label>
                Vergi Numarası / TCKN
                <input style={inputStyle} value={taxNumber} onChange={(e) => setTaxNumber(e.target.value)} placeholder="10 veya 11 rakam" maxLength={11} />
              </label>
              <label>
                Telefon Numarası
                <input style={inputStyle} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xx xxx xx xx" />
              </label>
            </div>
            <button type="submit" disabled={saving} style={{ marginTop: 16, padding: "12px 24px", background: "#10b981", color: "white", border: "none", borderRadius: 8, cursor: "pointer", fontSize: 16, fontWeight: "bold" }}>
              {saving ? "Kaydediliyor..." : "Müşteri Ekle"}
            </button>
          </form>
        </section>

        <section style={{ background: "white", padding: 24, borderRadius: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2>Kayıtlı Müşteriler</h2>
            <input style={{ padding: 8, border: "1px solid #cbd5e1", borderRadius: 8, width: 250 }} placeholder="Müşteri Ara..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>

          {loading ? (
            <p>Yükleniyor...</p>
          ) : filteredCustomers.length === 0 ? (
            <p>Müşteri bulunamadı.</p>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "#f8fafc" }}>
                    <th style={cellStyle}>Müşteri Adı</th>
                    <th style={cellStyle}>Vergi No / TCKN</th>
                    <th style={cellStyle}>Telefon</th>
                    <th style={{ ...cellStyle, textAlign: "right" }}>İşlemler</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer.id}>
                      {editingId === customer.id ? (
                        <>
                          <td style={cellStyle}><input style={{ padding: 6, width: "90%" }} value={editName} onChange={(e) => setEditName(e.target.value)} /></td>
                          <td style={cellStyle}><input style={{ padding: 6, width: "90%" }} value={editTaxNumber} onChange={(e) => setEditTaxNumber(e.target.value)} maxLength={11} /></td>
                          <td style={cellStyle}><input style={{ padding: 6, width: "90%" }} value={editPhone} onChange={(e) => setEditPhone(e.target.value)} /></td>
                          <td style={{ ...cellStyle, textAlign: "right" }}>
                            <button type="button" onClick={saveCustomer} style={{ marginRight: 8, padding: "6px 12px", background: "#3b82f6", color: "white", border: "none", borderRadius: 6, cursor: "pointer" }}>Kaydet</button>
                            <button type="button" onClick={() => setEditingId(null)} style={{ padding: "6px 12px", background: "#64748b", color: "white", border: "none", borderRadius: 6, cursor: "pointer" }}>İptal</button>
                          </td>
                        </>
                      ) : (
                        <>
                          <td style={cellStyle}>{customer.name}</td>
                          <td style={cellStyle}>{customer.tax_number || "-"}</td>
                          <td style={cellStyle}>{customer.phone || "-"}</td>
                          <td style={{ ...cellStyle, textAlign: "right" }}>
                            <button type="button" onClick={() => startEditing(customer)} style={{ marginRight: 8, padding: "6px 12px", background: "#f59e0b", color: "white", border: "none", borderRadius: 6, cursor: "pointer" }}>Düzenle</button>
                            <button type="button" onClick={() => deleteCustomer(customer)} style={{ padding: "6px 12px", background: "#ef4444", color: "white", border: "none", borderRadius: 6, cursor: "pointer" }}>Sil</button>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
