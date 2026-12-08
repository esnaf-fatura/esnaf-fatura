"use client";

import { useState, useEffect } from "react";

interface Invoice {
  id: number;
  customer_name: string;
  invoice_number: string | null;
  invoice_date: string;
  status: string;
  total_matrah: string;
  total_kdv: string;
  total_amount: string;
  notes: string | null;
}

export default function InvoiceDashboardPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);

  const loadInvoices = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/invoices");
      const data = await res.json();
      setInvoices(data || []);
    } catch (err) {
      console.error("Faturalar yüklenirken hata oluştu:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInvoices();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Bu fatura taslağini silmek istediğinize emin misiniz? Bu işlem geri alinamaz.")) return;
    try {
      const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        alert("Fatura taslaği başarıyla silindi!");
        setInvoices(invoices.filter((inv) => inv.id !== id));
      } else {
        alert("Hata: " + data.error);
      }
    } catch (err: any) {
      alert("Silme hatasi: " + err.message);
    }
  };

  const filteredInvoices = invoices.filter((inv) => {
    const customerMatch = inv.customer_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const numberMatch = inv.invoice_number?.toLowerCase().includes(searchTerm.toLowerCase());
    return customerMatch || numberMatch;
  });

  return (
    <div style={{ padding: "30px", fontFamily: "sans-serif", maxWidth: "1200px", margin: "0 auto", color: "#333" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
        <h1>📊 Fatura Yönetim Dashboard Paneli</h1>
        <button 
          onClick={() => window.location.href = "/invoices"}
          style={{ background: "#28a745", color: "#fff", border: "none", padding: "12px 20px", fontSize: "1rem", fontWeight: "bold", cursor: "pointer", borderRadius: "6px" }}
        >
          ➕ Yeni Fatura Taslaği Oluştur
        </button>
      </div>

      <div style={{ marginBottom: "20px" }}>
        <input 
          type="text"
          placeholder="Müşteri adi veya fatura no ile ara..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          style={{ width: "100%", padding: "12px", borderRadius: "6px", border: "1px solid #ccc", fontSize: "1rem", color: "#000", background: "#fff", boxSizing: "border-box" }}
        />
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "40px", fontSize: "1.2rem", fontWeight: "bold" }}>Bulut Veritabanindan Faturalar Çekiliyor...</div>
      ) : filteredInvoices.length === 0 ? (
        <div style={{ textAlign: "center", padding: "40px", background: "#f9f9f9", borderRadius: "8px", border: "1px solid #eee", color: "#666" }}>Henüz kayitli bir fatura taslaği bulunamadi.</div>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse", background: "#fff", borderRadius: "8px", overflow: "hidden", boxShadow: "0 0 10px rgba(0,0,0,0.05)" }}>
          <thead>
            <tr style={{ background: "#333", color: "#fff", textAlign: "left" }}>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd" }}>Müşteri Adi</th>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd" }}>Fatura No</th>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd" }}>Tarih</th>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd" }}>Durum</th>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd" }}>Matrah (TL)</th>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd" }}>KDV (TL)</th>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd" }}>Genel Toplam (TL)</th>
              <th style={{ padding: "12px 15px", border: "1px solid #ddd", textAlign: "center" }}>İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {filteredInvoices.map((inv) => (
              <tr key={inv.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "12px 15px", fontWeight: "bold" }}>
                  <a href={`/invoices/${inv.id}`} style={{ color: "#007bff", textDecoration: "none", cursor: "pointer" }}>
                    {inv.customer_name} 🔍
                  </a>
                </td>
                <td style={{ padding: "12px 15px", color: "#555" }}>
                  {inv.invoice_number || <span style={{ color: "#aaa", fontSize: "0.9rem" }}>Taslak (Numarasiz)</span>}
                </td>
                <td style={{ padding: "12px 15px", color: "#555" }}>{new Date(inv.invoice_date).toLocaleDateString("tr-TR")}</td>
                <td style={{ padding: "12px 15px" }}>
                  <span style={{ background: inv.status === "Draft" ? "#fff3cd" : "#d4edda", color: inv.status === "Draft" ? "#856404" : "#155724", padding: "4px 8px", borderRadius: "4px", fontSize: "0.85rem", fontWeight: "bold" }}>
                    {inv.status === "Draft" ? "Taslak" : "Kesildi"}
                  </span>
                </td>
                <td style={{ padding: "12px 15px", color: "#000" }}>{Number(inv.total_matrah).toFixed(2)} TL</td>
                <td style={{ padding: "12px 15px", color: "#666" }}>{Number(inv.total_kdv).toFixed(2)} TL</td>
                <td style={{ padding: "12px 15px", fontWeight: "bold", color: "#0056b3" }}>{Number(inv.total_amount).toFixed(2)} TL</td>
                <td style={{ padding: "12px 15px", textAlign: "center" }}>
                  <button 
                    onClick={() => handleDelete(inv.id)}
                    style={{ background: "#dc3545", color: "#fff", border: "none", padding: "6px 12px", cursor: "pointer", borderRadius: "4px", fontWeight: "bold" }}
                  >
                    Taslaği Sil
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
