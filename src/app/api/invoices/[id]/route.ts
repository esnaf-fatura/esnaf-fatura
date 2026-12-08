import { NextResponse } from "next/server";
import { Pool } from "pg";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: true },
});

type RouteParams = {
  params: Promise<{ id: string }>;
};

// 1. GET: Tek bir faturayı alt kalemleriyle birlikte buluttan getir
export async function GET(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;

    // Fatura ana bilgilerini çek
    const invoiceResult = await pool.query("SELECT * FROM invoices WHERE id = $1", [id]);
    if (invoiceResult.rows.length === 0) {
      return NextResponse.json({ error: "Fatura bulunamadı." }, { status: 404 });
    }

    // Faturaya ait alt satırları (kalemleri) çek
    const itemsResult = await pool.query("SELECT * FROM invoice_items WHERE invoice_id = $1", [id]);

    // İki veriyi entegratör standartlarında birleştirip paketle
    const invoiceData = {
      ...invoiceResult.rows[0],
      items: itemsResult.rows,
    };

    return NextResponse.json(invoiceData, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. DELETE: Fatura taslağını sil (ON DELETE CASCADE alt kalemleri otomatik temizler)
export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const { id } = await params;
    
    const result = await pool.query("DELETE FROM invoices WHERE id = $1 RETURNING id", [id]);
    
    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Silinecek fatura bulunamadı." }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Fatura başarıyla silindi.", id: result.rows[0].id }, { status: 200 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
