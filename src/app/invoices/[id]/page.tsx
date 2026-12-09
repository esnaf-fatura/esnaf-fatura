"use client";`nexport const dynamic = "force-dynamic";

import { useState, useEffect, use } from "react";

interface InvoiceItem {
  id: number;
  description: string;
  quantity: string;
  unit_price: string;
  kdv_rate: number;
  line_matrah: string;
  line_kdv_amount: string;
  line_total_amount: string;
}

interface InvoiceData {
  id: number;
  invoice_number: string | null;
  invoice_date: string;
  status: string;
  total_matrah: string;
  total_kdv: string;
  total_amount: string;
  notes: string | null;
  items?: InvoiceItem[];
}

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function InvoiceDetailPage({ params }: PageProps) {
  // Next.js 15+ standartlarına uygun asenkron params unwrap işlemi
  const resolvedParams = use(params);
  const invoiceId = resolvedParams.id;

  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    // Tekil faturayı ve alt kalemlerini buluttan çeken fonksiyon
    fetch(`/api/invoices/${invoiceId}`)
      .then((res) => res.json())
      .then((data) => {
        setInvoice(data);
        setLoading(false);
      })
      .catch((err) => {
        console.error("Fatura detayı yüklenemedi:", err);
        setLoading(false);
      });
  }, [invoiceId]);

  if (loading) {
    return <div style={{ padding: "40px", textAlign: "center", fontSize: "1.2rem", fontWeight: "bold" }}>Fatura Bilgileri Buluttan Yükleniyor...</div>;
  }

  if (!invoice) {
    return <div style={{ padding: "40px", textAlign: "center", color: "red", fontWeight: "bold" }}>Fatura bulunamadı veya bir hata oluştu.</div>;
  }

  return (
    <div style={{ padding: "30px", fontFamily: "sans-serif", maxWidth: "900px", margin: "0 auto" }}>
      
      {/* Ekran Araç Çubuğu (Yazdırırken Gizlenecek) */}
      <div className="no-print" style={{ display: "flex", justifyContent: "space-between", marginBottom: "30px", background: "#f8f9fa", padding: "15px", borderRadius: "8px", border: "1px solid #ddd" }}>
        <button 
          onClick={() => window.location.href = "/invoices/dashboard"}
          style={{ background: "#6c757d", color: "#fff", border: "none", padding: "10px 15px", cursor: "pointer", borderRadius: "4px", fontWeight: "bold" }}
        >
          ⬅ Dashboard'a Dön
        </button>
        <button 
          onClick={() => window.print()}
          style={{ background: "#007bff", color: "#fff", border: "none", padding: "10px 20px", cursor: "pointer", borderRadius: "4px", fontWeight: "bold", fontSize: "1rem" }}
        >
          🖨 Faturayı Yazdır / PDF Kaydet
        </button>
      </div>

      {/* Gerçek Fatura Şablonu (GİB Standartları) */}
      <div style={{ border: "2px solid #333", padding: "40px", borderRadius: "4px", background: "#fff", color: "#000" }}>
        
        {/* Fatura Başlığı */}
        <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #333", paddingBottom: "20px", marginBottom: "20px" }}>
          <div>
            <h2 style={{ margin: "0 0 10px 0", textTransform: "uppercase" }}>Esnaf Fatura SaaS</h2>
            <p style={{ margin: "2px 0", fontSize: "0.9rem" }}>E-Arşiv Fatura Altyapı Hizmetleri</p>
            <p style={{ margin: "2px 0", fontSize: "0.9rem" }}>Nazilli / Aydın, Türkiye</p>
          </div>
          <div style={{ textAlign: "right" }}>
            <h1 style={{ margin: "0 0 10px 0", color: "#dc3545", fontSize: "2rem" }}>E-ARŞİV FATURA</h1>
            <p style={{ margin: "2px 0" }}><strong>Fatura No:</strong> {invoice.invoice_number || "TASLAK (Numarasız)"}</p>
            <p style={{ margin: "2px 0" }}><strong>Tarih:</strong> {new Date(invoice.invoice_date).toLocaleDateString("tr-TR")}</p>
            <p style={{ margin: "2px 0" }}><strong>Durum:</strong> {invoice.status === "Draft" ? "Taslak" : "Onaylandı"}</p>
          </div>
        </div>

        {/* Fatura Satırları Tablosu */}
        <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "30px" }}>
          <thead>
            <tr style={{ background: "#eee", borderBottom: "2px solid #333", textAlign: "left" }}>
              <th style={{ padding: "10px", border: "1px solid #ddd" }}>Mal / Hizmet Açıklaması</th>
              <th style={{ padding: "10px", border: "1px solid #ddd", width: "80px", textAlign: "center" }}>Miktar</th>
              <th style={{ padding: "10px", border: "1px solid #ddd", width: "120px", textAlign: "right" }}>Birim Fiyat</th>
              <th style={{ padding: "10px", border: "1px solid #ddd", width: "80px", textAlign: "center" }}>KDV (%)</th>
              <th style={{ padding: "10px", border: "1px solid #ddd", width: "120px", textAlign: "right" }}>Matrah</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items && invoice.items.map((item) => (
              <tr key={item.id} style={{ borderBottom: "1px solid #ddd" }}>
                <td style={{ padding: "10px", border: "1px solid #ddd", fontWeight: "bold" }}>{item.description}</td>
                <td style={{ padding: "10px", border: "1px solid #ddd", textAlign: "center" }}>{Number(item.quantity)}</td>
                <td style={{ padding: "10px", border: "1px solid #ddd", textAlign: "right" }}>{Number(item.unit_price).toFixed(2)} TL</td>
                <td style={{ padding: "10px", border: "1px solid #ddd", textAlign: "center" }}>%{item.kdv_rate}</td>
                <td style={{ padding: "10px", border: "1px solid #ddd", textAlign: "right", fontWeight: "bold" }}>{Number(item.line_matrah).toFixed(2)} TL</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Alt Toplamlar ve Fatura Notu */}
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "20px" }}>
          <div style={{ width: "50%", paddingRight: "20px" }}>
            <h4 style={{ margin: "0 0 8px 0", borderBottom: "1px solid #ddd", paddingBottom: "4px" }}>Fatura Notları</h4>
            <p style={{ margin: "0", fontSize: "0.9rem", color: "#333", whiteSpace: "pre-wrap" }}>
              {invoice.notes || "Bu fatura 1 Ocak 2027 e-Arşiv mevzuat kaldıraç standartlarına uygun olarak test ortamında üretilmiştir."}
            </p>
          </div>
          <div style={{ width: "40%", textAlign: "right" }}>
            <div style={{ padding: "4px 0" }}>Toplam Matrah: <strong>{Number(invoice.total_matrah).toFixed(2)} TL</strong></div>
            <div style={{ padding: "4px 0", color: "#555" }}>Toplam KDV: <strong>{Number(invoice.total_kdv).toFixed(2)} TL</strong></div>
            <div style={{ borderTop: "2px solid #333", paddingTop: "8px", marginTop: "8px", fontSize: "1.2rem", fontWeight: "bold", color: "#0056b3" }}>
              Genel Toplam: {Number(invoice.total_amount).toFixed(2)} TL
            </div>
          </div>
        </div>

      </div>

      {/* Yazdırma Esnasında Üst Butonları Gizleyen CSS Standartı */}
      <style jsx global>{`
        @media print {
          .no-print {
            display: none !important;
          }
          body {
            background: #fff !important;
            padding: 0 !important;
          }
        }
      `}</style>

    </div>
  );
}
