import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// 1. MÜŞTERİ GÜNCELLEME (PUT)
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Next.js standartlarına göre params nesnesini çözüyoruz
    const { id } = await params;
    const body = await request.json();
    
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const taxNumber = typeof body.taxNumber === "string" ? body.taxNumber.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    if (!name) return NextResponse.json({ error: "Müşteri adı zorunludur." }, { status: 400 });

    const result = await pool.query(
      `UPDATE customers SET name = $1, tax_number = $2, phone = $3 WHERE id = $4 
       RETURNING id, name, tax_number, phone, created_at`,
      [name, taxNumber || null, phone || null, id]
    );

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "Müşteri bulunamadı." }, { status: 404 });
    }

    // Dizi yerine güncellenen nesneyi güvenle dönüyoruz
    return NextResponse.json(result.rows[0], { status: 200 });
  } catch (error) {
    console.error("PUT ERROR:", error);
    return NextResponse.json({ error: "Müşteri güncellenemedi." }, { status: 500 });
  }
}

// 2. MÜŞTERİ SİLME (DELETE)
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await pool.query("DELETE FROM customers WHERE id = \$1", [id]);
    return NextResponse.json({ message: "Müşteri silindi." }, { status: 200 });
  } catch (error) {
    console.error("DELETE ERROR:", error);
    return NextResponse.json({ error: "Müşteri silinemedi." }, { status: 500 });
  }
}
