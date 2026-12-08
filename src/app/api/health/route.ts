import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';

export async function GET() {
  const checks: any = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: false,
    adminPasswordSet: Boolean(process.env.ADMIN_PASSWORD)
  };

  try {
    await pool.query('SELECT 1');
    checks.database = true;
  } catch (err: any) {
    checks.status = 'degraded';
    checks.databaseError = err.message;
  }

  return NextResponse.json(checks, { status: checks.database ? 200 : 500 });
}
