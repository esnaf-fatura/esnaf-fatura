import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
async function init(){await pool.query("CREATE TABLE IF NOT EXISTS esnaf_paid_invoices (gib_user TEXT NOT NULL, ettn TEXT NOT NULL, is_paid BOOLEAN DEFAULT FALSE, updated_at TIMESTAMP DEFAULT NOW(), PRIMARY KEY (gib_user, ettn))");}
export async function POST(req: Request){
  try{
    await init();
    const b=await req.json();
    const u=String(b.gibUser||"").trim();
    if(!u) return NextResponse.json({success:false});
    if(b.action==="set" && b.ettn){
      await pool.query("INSERT INTO esnaf_paid_invoices (gib_user,ettn,is_paid,updated_at) VALUES ($1,$2,$3,NOW()) ON CONFLICT (gib_user,ettn) DO UPDATE SET is_paid=$3,updated_at=NOW()",[u,String(b.ettn),!!b.isPaid]);
    }
    const r=await pool.query("SELECT ettn,is_paid FROM esnaf_paid_invoices WHERE gib_user=$1",[u]);
    const map:Record<string,boolean>={};
    for(const row of r.rows) map[row.ettn]=row.is_paid;
    return NextResponse.json({success:true,map});
  }catch(e:any){return NextResponse.json({success:false,error:e.message},{status:500});}
}
