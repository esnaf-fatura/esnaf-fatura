import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
const query = (text: string, params?: any[]) => pool.query(text, params);

const ADMIN_PASS = process.env.ADMIN_PASSWORD || 'Nazilli2027!';

async function ensureTable() {
  await query(`
    CREATE TABLE IF NOT EXISTS esnaf_subscribers (
      id SERIAL PRIMARY KEY,
      gib_user VARCHAR(50) UNIQUE NOT NULL,
      title VARCHAR(255) DEFAULT '',
      vkn_tckn VARCHAR(20) DEFAULT '',
      phone VARCHAR(30) DEFAULT '',
      plan_status VARCHAR(30) DEFAULT 'trial',
      expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '7 days'),
      invoice_issued BOOLEAN DEFAULT FALSE,
      created_at TIMESTAMP DEFAULT NOW(),
      last_login_at TIMESTAMP DEFAULT NOW()
    )
  `);
}

export async function POST(req: Request) {
  try {
    await ensureTable();
    const body = await req.json();

    // Esnaf giriş yaptığında otomatik kayıt / güncelleme
    if (body.action === 'register_login') {
      const { gibUser, title, vknTckn, phone } = body;
      if (!gibUser) return NextResponse.json({ success: false });
      const res = await query(
        `INSERT INTO esnaf_subscribers (gib_user, title, vkn_tckn, phone, last_login_at)
         VALUES ($1, $2, $3, $4, NOW())
         ON CONFLICT (gib_user) DO UPDATE SET
           title = COALESCE(NULLIF($2, ''), esnaf_subscribers.title),
           vkn_tckn = COALESCE(NULLIF($3, ''), esnaf_subscribers.vkn_tckn),
           phone = COALESCE(NULLIF($4, ''), esnaf_subscribers.phone),
           last_login_at = NOW()
         RETURNING *`,
        [String(gibUser).trim(), title || '', vknTckn || '', phone || '']
      );
      return NextResponse.json({ success: true, subscriber: res.rows[0] });
    }

    // Yönetici Şifre Kontrolü
    if (body.adminPass !== ADMIN_PASS) {
      return NextResponse.json({ success: false, error: 'Yönetici şifresi hatalı.' }, { status: 401 });
    }

    // 1 Yıllık Abonelik Uzatma (2.000 TL Ödeme Onayı)
    if (body.action === 'extend_year') {
      await query(
        `UPDATE esnaf_subscribers
         SET plan_status = 'active',
             expires_at = GREATEST(expires_at, NOW()) + INTERVAL '365 days'
         WHERE id = $1`,
        [body.id]
      );
    }

    // Esnafa 2.000 TL Abonelik Faturası Kesildi İşaretleme
    if (body.action === 'toggle_invoice') {
      await query(
        `UPDATE esnaf_subscribers SET invoice_issued = NOT invoice_issued WHERE id = $1`,
        [body.id]
      );
    }

    const list = await query(`SELECT * FROM esnaf_subscribers ORDER BY last_login_at DESC`);
    let expRows:any[]=[];try{const er=await query("SELECT id,gib_user,tarih,vkn,satici,gider_turu,tutar,kdv,fis_no FROM esnaf_expenses ORDER BY id DESC");expRows=er.rows;}catch{}
    return NextResponse.json({ success: true, subscribers: list.rows, expenses: expRows });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
