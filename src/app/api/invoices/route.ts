import { NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
});

// 1. GET: Tüm faturaları müşterileriyle birlikte listele (Tip Uyuşmazlığı Giderildi)
export async function GET() {
  try {
    const query = `
      SELECT 
        i.id,
        i.invoice_number,
        i.invoice_date,
        i.status,
        i.total_matrah,
        i.total_kdv,
        i.total_amount,
        i.notes,
        c.name as customer_name
      FROM invoices i
      INNER JOIN customers c ON i.customer_id = c.id
      ORDER BY i.created_at DESC
    `;
    const result = await pool.query(query);
    
    // Her ihtimale karşı boş dizi kontrolü yapıyoruz
    return NextResponse.json(result.rows || [], { status: 200 });
  } catch (error: any) {
    console.error("GET Invoices DB Hatası:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. POST: Yeni Fatura Taslağı ve Kalemlerini Tek İşlemde (Transaction) Kaydet
export async function POST(request: Request) {
  const client = await pool.connect();
  try {
    const body = await request.json();
    const { customer_id, notes, total_matrah, total_kdv, total_amount, items } = body;

    if (!customer_id || !items || items.length === 0) {
      return NextResponse.json({ error: "Müşteri ve fatura kalemleri zorunludur." }, { status: 400 });
    }

    await client.query("BEGIN");

    const invoiceQuery = `
      INSERT INTO invoices (customer_id, notes, total_matrah, total_kdv, total_amount, status)
      VALUES ($1, $2, $3, $4, $5, 'Draft')
      RETURNING id
    `;
    const invoiceResult = await client.query(invoiceQuery, [
      Number(customer_id), // INT tipine güvenli dönüşüm
      notes || "",
      total_matrah,
      total_kdv,
      total_amount,
    ]);
    
    const newInvoiceId = invoiceResult.rows[0].id;

    const itemQuery = `
      INSERT INTO invoice_items 
      (invoice_id, description, quantity, unit_price, kdv_rate, line_matrah, line_kdv_amount, line_total_amount)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    `;

    for (const item of items) {
      const lineMatrah = Math.round(item.quantity * item.unit_price * 100) / 100;
      const lineKdv = Math.round(lineMatrah * (item.kdv_rate / 100) * 100) / 100;
      
      await client.query(itemQuery, [
        newInvoiceId,
        item.description,
        item.quantity,
        item.unit_price,
        item.kdv_rate,
        lineMatrah,
        lineKdv,
        Math.round((lineMatrah + lineKdv) * 100) / 100
      ]);
    }

    await client.query("COMMIT");
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error: any) {
    await client.query("ROLLBACK");
    return NextResponse.json({ error: error.message }, { status: 500 });
  } finally {
    client.release();
  }
}
