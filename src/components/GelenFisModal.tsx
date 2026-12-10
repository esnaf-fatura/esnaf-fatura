"use client";
import { useState, useEffect } from "react";
import Tesseract from "tesseract.js";

const GIDER_TURLERI = ["Akaryakıt / Yakıt Gideri", "Bakım, Onarım ve Yedek Parça", "Diğer Vergi Resim ve Harçlar ( GVK 40/6 )"];

export default function GelenFisPanel({ history = [] }: { history?: any[] }) {
  const [list, setList] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [scan, setScan] = useState(false);
  const [gibMsg, setGibMsg] = useState("");
  const [vkn, setVkn] = useState("");const [fisNo, setFisNo] = useState("");
  const [satici, setSatici] = useState("");
  const [giderTuru, setGiderTuru] = useState(GIDER_TURLERI[0]);
  const [tutar, setTutar] = useState("");
  const isBasitMode = typeof window !== "undefined" && localStorage.getItem("esnaffatura_regime") === "basit";
  const [kdv, setKdv] = useState(isBasitMode ? 0 : 20);
  const [tarih, setTarih] = useState(() => new Date().toISOString().split("T")[0]);
  const [img, setImg] = useState("");
  const [viewImg, setViewImg] = useState<string | null>(null);

  const loadDb=async()=>{const u=localStorage.getItem("esnaffatura_gib_user")||"";if(!u)return;try{const r=await fetch("/api/expenses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gibUser:u,action:"list"})});const d=await r.json();if(d.success)setList(d.items||[]);}catch{}};useEffect(()=>{loadDb();},[]);
  const sorgulaSaticiVkn = async (targetVkn: string) => {
    const q = targetVkn.replace(/\D/g, "");
    if (q.length < 10) return setGibMsg("10 veya 11 haneli VKN/TCKN girin.");
    const u = localStorage.getItem("esnaffatura_gib_user") || "";
    const p = localStorage.getItem("esnaffatura_gib_pass") || "";
    if (!u || !p) return setGibMsg("Önce GİB Ayar sekmesinden giriş yapın.");
    setGibMsg("GİB Portal sorgulanıyor...");
    try {
      const res = await fetch("/api/gib/recipient", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gibUser: u, gibPass: p, vkn: q }) });
      const d = await res.json();
      if (d.success && d.recipient) {
        const unvan = d.recipient.unvan || `${d.recipient.adi || ""} ${d.recipient.soyadi || ""}`.trim();
        if (unvan) { setSatici(unvan); setGibMsg("✅ " + unvan); return; }
      }
      setGibMsg("Kayıt bulunamadı, ünvanı elle yazabilirsiniz.");
    } catch { setGibMsg("GİB bağlantı hatası."); }
  };

  const indirExcelCsv=()=>{if(list.length===0&&history.length===0)return alert("İndirilecek gelir veya gider kaydı bulunamadı.");const baslik="Yon;Tarih;Belge No;VKN-TCKN;Unvan;Defter Beyan Kalemi;KDV Orani;Matrah;KDV Tutari;Toplam Tutar\n";const gelirRows=history.map((g:any)=>{const tot=Number(String(g.odenecekTutar ? g.odenecekTutar : (g.toplamTutar ? g.toplamTutar : (g.vergilerDahilToplamTutar ? g.vergilerDahilToplamTutar : "0"))).replace(",","."))||0;const mat=(tot/1.20).toFixed(2).replace(".",",");const kdvT=(tot-Number(mat.replace(",","."))).toFixed(2).replace(".",",");return `GELIR (GIDEN FATURA);${g.belgeTarihi||""};${g.belgeNumarasi||"e-Arsiv"};${g.aliciVknTckn||""};${(g.aliciUnvanAdSoyad||g.aliciUnvan||"").replace(/;/g," ")};Yolcu / Yuk Tasima Geliri;20;${mat};${kdvT};${tot.toFixed(2).replace(".",",")}`;});const giderRows=list.map((x:any)=>{const val=Number(x.tutar)||0;const kdvOr=Number(x.kdv)||0;const mat=(val/(1+kdvOr/100)).toFixed(2).replace(".",",");const kdvT=(val-Number(mat.replace(",","."))).toFixed(2).replace(".",",");return `GIDER (OKC FISI);${x.tarih||""};${x.fis_no ? x.fis_no : "OKC-" + x.id};${x.vkn||""};${String(x.satici||"").replace(/;/g," ")};${x.gider_turu||x.giderTuru||""};${kdvOr};${mat};${kdvT};${val.toFixed(2).replace(".",",")}`;});const blob=new Blob(["\uFEFF"+baslik+[...gelirRows,...giderRows].join("\n")],{type:"text/csv;charset=utf-8;"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=`esnaf-dbs-gelir-gider-${new Date().toISOString().slice(0,10)}.csv`;a.click();};

  const parseTrNum = (raw: string) => {
    const clean = raw.replace(/\./g, "").replace(",", ".");
    return Number(clean) || 0;
  };
  const rotImg=(s:string,d:number):Promise<string>=>new Promise<string>(r=>{const i=new Image();i.onload=()=>{const sc=Math.min(1,1100/Math.max(i.width,i.height)),w=Math.round(i.width*sc),h=Math.round(i.height*sc),cv=document.createElement("canvas");cv.width=d%180===0?w:h;cv.height=d%180===0?h:w;const x=cv.getContext("2d")!;x.translate(cv.width/2,cv.height/2);x.rotate(d*Math.PI/180);x.drawImage(i,-w/2,-h/2,w,h);r(cv.toDataURL("image/jpeg",0.88))};i.src=s});
  const shrink=(s:string):Promise<string>=>new Promise(r=>{const i=new Image();i.onload=()=>{const sc=Math.min(1,900/Math.max(i.width,i.height)),w=Math.round(i.width*sc),h=Math.round(i.height*sc),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d")!.drawImage(i,0,0,w,h);r(c.toDataURL("image/jpeg",0.72));};i.src=s;});
  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setScan(true);
    setGibMsg("Fiş taranıyor...");
    try {
      const r = new FileReader();
      r.onload = () => setImg(String(r.result || ""));
      r.readAsDataURL(f);

      let text="";const u0:string=await new Promise<string>(rs=>{const fr=new FileReader();fr.onload=()=>rs(String(fr.result||""));fr.readAsDataURL(f);});for(const dg of [0,270,90]){const ru=await rotImg(u0,dg);const out=await Tesseract.recognize(ru,"eng");if(/\b\d{10,11}\b/.test(out.data.text)||/\d+[.,]\d{2}/.test(out.data.text)){text=out.data.text;break;}}
      const vknMatch = text.match(/(?:VKN|VD|VERGİ\s*NO|TCKN|V\.D\.)[^\d]{0,12}(\d[\d\s]{9,13})/i) || text.match(/\b(\d{10,11})\b/);
      if (vknMatch) {
        const cleanVkn = vknMatch[1].replace(/\D/g, "").slice(0, 11);
        if (cleanVkn.length >= 10) { setVkn(cleanVkn); await sorgulaSaticiVkn(cleanVkn); }
      }
      const fm = text.match(/(?:FIS|FİŞ|FİS)\s*(?:NO|N0|NUMARASI)?\s*[:.-]?\s*(\d{1,8})/i);if(fm)setFisNo(fm[1]);const dm = text.match(/(\d{2})[./-](\d{2})[./-](20\d{2})/);
      if (dm) setTarih(`${dm[3]}-${dm[2]}-${dm[1]}`);

      const cleanText=text.replace(/(?:TOPKDV|KDV)[^\n]*/gi,"");const rawNums=Array.from(cleanText.matchAll(/(\d{1,3}(?:[.\s]\d{3})*|\d+)\s*[.,]\s*(\d{2})/g)).map((m:any)=>Number(m[1].replace(/[.\s]/g,"")+"."+m[2])).filter((n:number)=>n>0&&n<500000);const topMatch=cleanText.match(/(?:GENEL\s*TOPLAM|TOPLAM|NAKIT|NAKİT|KREDI|KREDİ)[\s\S]{0,60}?(\d{1,3}(?:[.\s]\d{3})*|\d+)\s*[.,]\s*(\d{2})/i);const bestAmt=topMatch?Number(topMatch[1].replace(/[.\s]/g,"")+"."+topMatch[2]):(rawNums.length>0?Math.max(...rawNums):0);if(bestAmt>0)setTutar(String(bestAmt));
      setGibMsg(prev => prev.startsWith("✅") ? prev : "Fiş okundu, bilgileri kontrol edip kaydedin.");
    } catch { setGibMsg("Fiş okunamadı, bilgileri elle girebilirsiniz."); }
    setScan(false);
  };

  const kaydet=async(e:React.FormEvent)=>{e.preventDefault();const val=Number(String(tutar).replace(",","."))||0;if(val<=0)return alert("Geçerli bir tutar girin.");const u=localStorage.getItem("esnaffatura_gib_user")||"";if(!u)return alert("Önce GİB Ayar sekmesinden giriş yapın.");try{const r=await fetch("/api/expenses",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gibUser:u,action:"add",tarih,vkn,satici:satici||"Genel Gider",giderTuru,tutar:val,kdv,fisNo,img})});const d=await r.json();if(d.success)setList(d.items||[]);}catch{}setVkn("");setFisNo("");setSatici("");setTutar("");setImg("");setGibMsg("");setOpen(false);};

  const toplam = list.reduce((a, b) => a + Number(b.tutar||0), 0);

  return (
    <div style={{ background: "#fff", borderRadius: "16px", padding: "14px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", gap: "6px" }}>
        <div><b style={{ fontSize: "14px", color: "#144968" }}>Gelen & ÖKC Fişleri</b><div style={{ fontSize: "12px", color: "#64748b" }}>Toplam: <b>{toplam.toFixed(2)} TL</b></div></div>
        <div style={{ display: "flex", gap: "4px" }}>
          <button type="button" onClick={indirExcelCsv} style={{ background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0", padding: "8px 9px", borderRadius: "9px", fontSize: "11px", fontWeight: 800 }}>📊 Excel/DBS</button>
          <button type="button" onClick={() => setOpen(true)} style={{ background: "#144968", color: "#fff", border: "none", padding: "8px 10px", borderRadius: "9px", fontSize: "11px", fontWeight: 800 }}>📷 Fiş Ekle</button>
        </div>
      </div>
      {list.map(x => (
        <div key={x.id} style={{ borderTop: "1px solid #e2e8f0", padding: "10px 0", display: "flex", justifyContent: "space-between" }}>
          <div><b style={{ fontSize: "13px" }}>↓ {x.satici}</b><div style={{ fontSize: "11px", color: "#144968", fontWeight: 700 }}>{(x.gider_turu||x.giderTuru)}</div><div style={{ fontSize: "11px", color: "#64748b" }}>{x.tarih} {x.vkn ? `• VKN: ${x.vkn}` : ""} • %{x.kdv}</div></div>
          <div style={{ textAlign: "right" }}><b style={{ fontSize: "14px" }}>{Number(x.tutar||0).toFixed(2)} TL</b><div style={{ marginTop: "4px" }}>{x.img && <button type="button" onClick={() => setViewImg(x.img)} style={{ fontSize: "10px", marginRight: "4px" }}>Gör</button>}<button type="button" onClick={() => { const n = list.filter(i => i.id !== x.id); setList(n); localStorage.setItem("esnaffatura_expenses", JSON.stringify(n)); }} style={{ fontSize: "10px", color: "#dc2626" }}>Sil</button></div></div>
        </div>
      ))}
      {open && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", display: "flex", alignItems: "center", justifyContent: "center", padding: "14px", zIndex: 50 }}>
          <form onSubmit={kaydet} style={{ background: "#fff", borderRadius: "16px", padding: "16px", width: "100%", maxWidth: "380px" }}>
            <b style={{ fontSize: "15px", display: "block", marginBottom: "8px" }}>📷 Akıllı VKN & Gider Fişi Okuyucu</b>
            <label style={{ display: "block", padding: "12px", border: "2px dashed #144968", borderRadius: "10px", background: "#eff6ff", textAlign: "center", fontSize: "12px", fontWeight: 800, color: "#144968", marginBottom: "8px" }}>{scan ? "⏳ Fiş okunuyor..." : (img ? "✅ Fotoğraf Yüklendi" : "📷 Fiş Fotoğrafı Çek / Seç")}<input type="file" accept="image/*" capture="environment" onChange={onFile} style={{ display: "none" }} /></label>
            <div style={{ display: "flex", gap: "6px", marginBottom: "4px" }}><input type="text" inputMode="numeric" maxLength={11} value={vkn} onChange={e => { setVkn(e.target.value); if (e.target.value.length >= 10) sorgulaSaticiVkn(e.target.value); }} placeholder="VKN / TCKN" style={{ flex: 1, padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px", fontWeight: 700 }} /><input type="text" value={fisNo} onChange={e => setFisNo(e.target.value)} placeholder="Fiş No" style={{ width: "82px", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", fontSize: "13px", fontWeight: 700 }} /><button type="button" onClick={() => sorgulaSaticiVkn(vkn)} style={{ padding: "0 10px", borderRadius: "8px", border: "none", background: "#144968", color: "#fff", fontSize: "11px", fontWeight: 800 }}>GİB Bul</button></div>
            {gibMsg && <div style={{ fontSize: "11px", fontWeight: 700, color: "#144968", marginBottom: "6px" }}>{gibMsg}</div>}
            <input type="text" value={satici} onChange={e => setSatici(e.target.value)} placeholder="Resmi Satıcı Ünvanı" style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "8px", fontSize: "13px", fontWeight: 700 }} required />
            <select value={giderTuru} onChange={e => setGiderTuru(e.target.value)} style={{ width: "100%", padding: "9px", border: "1px solid #144968", borderRadius: "8px", marginBottom: "8px", fontSize: "13px", fontWeight: 700 }}>{GIDER_TURLERI.map(g => <option key={g} value={g}>{g}</option>)}</select>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}><input type="number" step="0.01" value={tutar} onChange={e => setTutar(e.target.value)} placeholder="Tutar (TL)" style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", fontWeight: 800 }} required />{!isBasitMode && <select value={kdv} onChange={e => setKdv(Number(e.target.value))} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px" }}><option value={20}>%20 KDV</option><option value={10}>%10 KDV</option><option value={1}>%1 KDV</option><option value={0}>%0 KDV</option></select>}</div>
            <input type="date" value={tarih} onChange={e => setTarih(e.target.value)} style={{ width: "100%", padding: "9px", border: "1px solid #cbd5e1", borderRadius: "8px", marginBottom: "10px" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}><button type="button" onClick={() => setOpen(false)} style={{ padding: "10px", borderRadius: "8px" }}>İptal</button><button type="submit" disabled={scan} style={{ padding: "10px", borderRadius: "8px", border: "none", background: "#16a34a", color: "#fff", fontWeight: 800 }}>Kaydet</button></div>
          </form>
        </div>
      )}
      {viewImg && <div onClick={() => setViewImg(null)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 60 }}><img src={viewImg} alt="Fiş" style={{ maxWidth: "100%", maxHeight: "85vh" }} /></div>}
    </div>
  );
}
