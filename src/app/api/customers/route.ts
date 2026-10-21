import { NextResponse } from "next/server";
import { pool } from "@/lib/db";

// 1. TÜM MÜŞTERİLERİ LİSTELEME (GET)
export async function GET() {
  try {
    const result = await pool.query(
      `SELECT id, name, tax_number, phone, created_at FROM customers ORDER BY id DESC`
    );
    // Neon buluttan dönen diziyi doğrudan React'e veriyoruz
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error("GET CUSTOMERS ERROR:", error);
    return NextResponse.json({ error: "Müşteriler alınamadı." }, { status: 500 });
  }
}

// 2. YENİ MÜŞTERI EKLEME (POST)
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const taxNumber = typeof body.taxNumber === "string" ? body.taxNumber.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    if (!name) {
      return NextResponse.json({ error: "Müşteri adı zorunludur." }, { status: 400 });
    }

    const result = await pool.query(
      `INSERT INTO customers (name, tax_number, phone) VALUES ($1, $2, $3) 
       RETURNING id, name, tax_number, phone, created_at`,
      [name, taxNumber || null, phone || null]
    );

    // [0] ekleyerek sadece eklenen O TEK NESNEYİ dönüyoruz, JSON hatasını kırıyoruz
    return NextResponse.json(result.rows[0], { status: 201 });
  } catch (error) {
    console.error("POST CUSTOMERS ERROR:", error);
    return NextResponse.json({ error: "Müşteri kaydedilemedi." }, { status: 500 });
  }
}
