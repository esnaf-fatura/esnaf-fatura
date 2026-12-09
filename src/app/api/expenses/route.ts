import { NextResponse } from "next/server";
import { pool } from "@/lib/db";
async function init(){await pool.query("CREATE TABLE IF NOT EXISTS esnaf_expenses (id SERIAL PRIMARY KEY, gib_user TEXT NOT NULL, tarih TEXT, vkn TEXT, satici TEXT, gider_turu TEXT, tutar NUMERIC(12,2), kdv INT, fis_no TEXT, img TEXT, created_at TIMESTAMP DEFAULT NOW()); ALTER TABLE esnaf_expenses ADD COLUMN IF NOT EXISTS fis_no TEXT;");}
export async function POST(req: Request){
  try{
    await init();
    const b=await req.json();
    const u=String(b.gibUser||"").trim();
    if(!u) return NextResponse.json({success:false});
    if(b.action==="add"){
      await pool.query("INSERT INTO esnaf_expenses (gib_user,tarih,vkn,satici,gider_turu,tutar,kdv,fis_no,img) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",[u,b.tarih||"",b.vkn||"",b.satici||"",b.giderTuru||"",Number(b.tutar)||0,Number(b.kdv)||20,b.fisNo||"",b.img||""]);
    } else if(b.action==="delete" && b.id){
      await pool.query("DELETE FROM esnaf_expenses WHERE id=$1 AND gib_user=$2",[b.id,u]);
    }
    const r=await pool.query("SELECT * FROM esnaf_expenses WHERE gib_user=$1 ORDER BY id DESC",[u]);
    return NextResponse.json({success:true,items:r.rows});
  }catch(e:any){return NextResponse.json({success:false,error:e.message},{status:500});}
}
