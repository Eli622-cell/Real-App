import React, { useState, useEffect } from "react";

const CATEGORIES = ["Food & Dining","Shopping","Travel","Gas","Health","Entertainment","Utilities","Other"];
const CAT_ICONS = {"Food & Dining":"🍽️","Shopping":"🛍️","Travel":"✈️","Gas":"⛽","Health":"💊","Entertainment":"🎬","Utilities":"💡","Other":"📦"};
const CAT_COLORS = {"Food & Dining":"#1a56db","Shopping":"#7e3af2","Travel":"#057a55","Gas":"#e3a008","Health":"#e02424","Entertainment":"#0694a2","Utilities":"#ff5a1f","Other":"#6b7280"};
const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const navy = "#0a1628", navyMid = "#102040", gold = "#f5c842", accent = "#1a56db";

const EMAIL_RECEIPTS = [
  {id:"e1",merchant:"Apple",amount:0.99,category:"Entertainment",date:"2026-05-29",source:"email",preview:"Your receipt from Apple — Apple TV+ subscription"},
  {id:"e2",merchant:"DoorDash",amount:34.80,category:"Food & Dining",date:"2026-05-28",source:"email",preview:"Your DoorDash order from Panda Express has been delivered"},
  {id:"e3",merchant:"Nike",amount:129.99,category:"Shopping",date:"2026-05-27",source:"email",preview:"Order Confirmation #NK-88234 — Nike Air Max"},
  {id:"e4",merchant:"Lyft",amount:22.50,category:"Travel",date:"2026-05-26",source:"email",preview:"Your Lyft ride receipt — Portland to Airport"},
  {id:"e5",merchant:"Adobe",amount:54.99,category:"Shopping",date:"2026-05-25",source:"email",preview:"Invoice for Adobe Creative Cloud — May 2026"},
];

const SMS_RECEIPTS = [
  {id:"s1",merchant:"Chase Sapphire",amount:47.23,category:"Food & Dining",date:"2026-05-29",source:"sms",preview:"Chase: $47.23 at TENDER LOVING EMPIRE 05/29"},
  {id:"s2",merchant:"Venmo",amount:60.00,category:"Other",date:"2026-05-28",source:"sms",preview:"Venmo: You paid Jordan $60.00 for 'Dinner split'"},
  {id:"s3",merchant:"Shell",amount:58.40,category:"Gas",date:"2026-05-27",source:"sms",preview:"AMEX: $58.40 at SHELL OIL 05/27"},
  {id:"s4",merchant:"Costco",amount:211.34,category:"Shopping",date:"2026-05-25",source:"sms",preview:"BofA: Purchase $211.34 COSTCO WHOLESALE 05/25"},
];

const SAMPLE = [
  {id:1,merchant:"Whole Foods",amount:67.43,category:"Food & Dining",date:"2026-05-28",note:"Weekly groceries"},
  {id:2,merchant:"Shell Gas Station",amount:52.10,category:"Gas",date:"2026-05-27",note:""},
  {id:3,merchant:"Netflix",amount:15.99,category:"Entertainment",date:"2026-05-25",note:"Monthly subscription"},
  {id:4,merchant:"Walgreens",amount:23.50,category:"Health",date:"2026-05-24",note:"Prescriptions"},
  {id:5,merchant:"Amazon",amount:89.99,category:"Shopping",date:"2026-05-22",note:"Household items"},
  {id:6,merchant:"Uber",amount:18.75,category:"Travel",date:"2026-05-20",note:""},
  {id:7,merchant:"Starbucks",amount:12.40,category:"Food & Dining",date:"2026-05-19",note:""},
  {id:8,merchant:"Electric Bill",amount:110.00,category:"Utilities",date:"2026-05-18",note:""},
];

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
}

function ls(key, fallback) {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

export default function App() {
  const [tab, setTab] = useState("home");
  const currentMonthKey = getCurrentMonthKey();

  // Check and handle month rollover
  const [receipts, setReceipts] = useState(() => {
    const savedKey = ls('currentMonthKey', null);
    if (savedKey && savedKey !== currentMonthKey) {
      // Archive old month's data
      const oldReceipts = ls('receipts', []);
      if (oldReceipts.length > 0) {
        const history = ls('monthlyHistory', {});
        history[savedKey] = oldReceipts;
        lsSet('monthlyHistory', history);
      }
      lsSet('currentMonthKey', currentMonthKey);
      lsSet('receipts', []);
      return [];
    }
    lsSet('currentMonthKey', currentMonthKey);
    return ls('receipts', SAMPLE);
  });

  const [monthlyHistory, setMonthlyHistory] = useState(() => ls('monthlyHistory', {
    "2026-04": [
      {id:101,merchant:"Trader Joe's",amount:54.30,category:"Food & Dining",date:"2026-04-27"},
      {id:102,merchant:"BP Gas",amount:47.80,category:"Gas",date:"2026-04-26"},
      {id:103,merchant:"Hulu",amount:12.99,category:"Entertainment",date:"2026-04-22"},
      {id:104,merchant:"Internet Bill",amount:79.99,category:"Utilities",date:"2026-04-19"},
      {id:105,merchant:"Target",amount:134.50,category:"Shopping",date:"2026-04-15"},
    ],
    "2026-03": [
      {id:201,merchant:"Safeway",amount:83.20,category:"Food & Dining",date:"2026-03-27"},
      {id:202,merchant:"Costco Gas",amount:68.50,category:"Gas",date:"2026-03-25"},
      {id:203,merchant:"Apple Store",amount:199.00,category:"Shopping",date:"2026-03-20"},
      {id:204,merchant:"Water Bill",amount:45.00,category:"Utilities",date:"2026-03-17"},
      {id:205,merchant:"AMC Theaters",amount:32.50,category:"Entertainment",date:"2026-03-11"},
    ],
  }));

  const [viewingMonth, setViewingMonth] = useState(null); // null = current month
  const [showAdd, setShowAdd] = useState(false);
  const [aiInsight, setAiInsight] = useState("");
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [form, setForm] = useState({merchant:"",amount:"",category:"Food & Dining",date:new Date().toISOString().split("T")[0],note:""});
  const [importedIds, setImportedIds] = useState(() => new Set(ls('importedIds', [])));
  const [scanStep, setScanStep] = useState(null);
  const [scanSource, setScanSource] = useState(null);
  const [scanResults, setScanResults] = useState([]);
  const [selectedScan, setSelectedScan] = useState(new Set());
  const [userName, setUserName] = useState(() => ls('userName', "Alex"));
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");

  // Displayed receipts — either current month or a historical month
  const displayedReceipts = viewingMonth ? (monthlyHistory[viewingMonth] || []) : receipts;
  const total = displayedReceipts.reduce((s,r)=>s+r.amount,0);
  const byCategory = CATEGORIES.map(c=>({cat:c,total:displayedReceipts.filter(r=>r.category===c).reduce((s,r)=>s+r.amount,0)})).filter(x=>x.total>0).sort((a,b)=>b.total-a.total);
  const topCat = byCategory[0];

  // All available months sorted newest first
  const historyKeys = Object.keys(monthlyHistory).sort((a,b)=>b.localeCompare(a));

  function getMonthLabel(key) {
    const [year, month] = key.split("-");
    return `${MONTHS[parseInt(month)-1]} ${year}`;
  }

  function saveReceipts(updated) { setReceipts(updated); lsSet('receipts', updated); }
  function saveImportedIds(updated) { setImportedIds(updated); lsSet('importedIds', [...updated]); }

  function addReceipt() {
    if (!form.merchant||!form.amount) return;
    saveReceipts([{id:Date.now(),...form,amount:parseFloat(form.amount)},...receipts]);
    setForm({merchant:"",amount:"",category:"Food & Dining",date:new Date().toISOString().split("T")[0],note:""});
    setShowAdd(false);
  }

  function deleteReceipt(id) { saveReceipts(receipts.filter(r=>r.id!==id)); }

  function startScan(src) {
    setScanSource(src);
    setScanStep("scanning");
    setTimeout(()=>{
      const results = src==="email"?EMAIL_RECEIPTS:SMS_RECEIPTS;
      const newResults = results.filter(r=>!importedIds.has(r.id));
      setScanResults(newResults);
      setSelectedScan(new Set(newResults.map(r=>r.id)));
      setScanStep("review");
    },2400);
  }

  function importScanSelected() {
    const toImport = scanResults.filter(r=>selectedScan.has(r.id)).map(r=>({...r,note:`Scanned from ${r.source==="email"?"Email":"SMS"}`}));
    saveReceipts([...toImport,...receipts]);
    saveImportedIds(new Set([...importedIds,...toImport.map(r=>r.id)]));
    setScanStep(null);setScanSource(null);setScanResults([]);setSelectedScan(new Set());
  }

  function toggleScan(id){setSelectedScan(prev=>{const n=new Set(prev);n.has(id)?n.delete(id):n.add(id);return n;});}

  function saveName(n) { const name=n.trim()||userName; setUserName(name); lsSet('userName',name); setEditingName(false); }

  async function fetchInsight() {
    setLoadingInsight(true);setAiInsight("");
    try {
      const summary = byCategory.map(x=>`${x.cat}: $${x.total.toFixed(2)}`).join(", ");
      const res = await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:1000,system:"You are a friendly personal finance coach. Give 2-3 short, specific, actionable tips based on the user's spending. Be encouraging and concise. Use plain text, no markdown.",messages:[{role:"user",content:`My spending this month: ${summary}. Total: $${total.toFixed(2)}. Give me 2-3 specific tips.`}]})});
      const data = await res.json();
      setAiInsight(data.content?.[0]?.text||"Unable to generate insights.");
    } catch(e){setAiInsight("Could not load insights. Please try again.");}
    setLoadingInsight(false);
  }

  const isViewingHistory = viewingMonth !== null;
  const monthLabel = viewingMonth ? getMonthLabel(viewingMonth) : getMonthLabel(currentMonthKey);

  return (
    <div style={{fontFamily:"system-ui,sans-serif",background:"#f3f4f6",minHeight:"100vh",maxWidth:420,margin:"0 auto",position:"relative"}}>

      {/* Header */}
      <div style={{background:navy,padding:"20px 20px 28px",color:"#fff",textAlign:"left"}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <div>
            <div style={{fontSize:12,color:"#94a3b8",letterSpacing:1,textTransform:"uppercase"}}>Receipt Tracker</div>
            <div style={{fontSize:15,fontWeight:600,marginTop:2}}>Good morning, {userName}</div>
          </div>
          <div style={{width:38,height:38,borderRadius:"50%",background:navyMid,border:"1.5px solid #1e3a5f",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,fontWeight:700,color:gold}}>{userName[0].toUpperCase()}</div>
        </div>
        <div style={{background:navyMid,borderRadius:16,padding:"18px 20px"}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
            <div style={{fontSize:12,color:"#94a3b8"}}>{isViewingHistory?"Spent in":"Total spent this month"}</div>
            {isViewingHistory&&<button onClick={()=>setViewingMonth(null)} style={{background:"rgba(255,255,255,0.1)",border:"none",borderRadius:99,padding:"3px 10px",fontSize:11,color:"#94a3b8",cursor:"pointer"}}>← Back to current</button>}
          </div>
          {isViewingHistory&&<div style={{fontSize:13,color:gold,fontWeight:600,marginBottom:4}}>{monthLabel}</div>}
          <div style={{fontSize:32,fontWeight:700,color:"#fff",letterSpacing:-1}}>${total.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}</div>
          <div style={{display:"flex",gap:16,marginTop:14}}>
            {[["Receipts",displayedReceipts.length],["Top",topCat?topCat.cat.split(" ")[0]:"—"],["Avg","$"+(displayedReceipts.length?(total/displayedReceipts.length).toFixed(0):"0")]].map(([l,v])=>(
              <div key={l} style={{flex:1,background:"rgba(255,255,255,0.06)",borderRadius:10,padding:"10px 12px"}}>
                <div style={{fontSize:11,color:"#64748b"}}>{l}</div>
                <div style={{fontSize:l==="Top"?13:18,fontWeight:600,color:"#fff",marginTop:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{padding:"16px 16px 80px"}}>

        {/* HOME */}
        {tab==="home"&&(
          <>
            {!isViewingHistory&&(
              <div style={{display:"flex",gap:8,marginBottom:14}}>
                <button onClick={()=>setScanStep("choose")} style={{flex:1,background:"#fff",color:navy,border:`1.5px solid ${navy}`,borderRadius:10,padding:"10px 8px",fontSize:12,fontWeight:600,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                  <span style={{fontSize:20}}>📧</span>Scan Inbox
                </button>
                <button onClick={()=>setShowAdd(true)} style={{flex:1,background:accent,color:"#fff",border:"none",borderRadius:10,padding:"10px 8px",fontSize:12,fontWeight:600,cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
                  <span style={{fontSize:20}}>➕</span>Add Manual
                </button>
              </div>
            )}

            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div style={{fontSize:15,fontWeight:600,color:"#111"}}>{isViewingHistory?`${monthLabel} receipts`:"This month's receipts"}</div>
              {isViewingHistory&&<button onClick={()=>setViewingMonth(null)} style={{fontSize:12,color:accent,background:"none",border:"none",cursor:"pointer",fontWeight:600}}>← Current</button>}
            </div>

            {displayedReceipts.slice(0,12).map(r=>(
              <div key={r.id} style={{background:"#fff",borderRadius:12,padding:"14px 16px",marginBottom:10,display:"flex",alignItems:"center",gap:12,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
                <div style={{width:42,height:42,borderRadius:10,background:CAT_COLORS[r.category]+"18",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{CAT_ICONS[r.category]}</div>
                <div style={{flex:1,minWidth:0}}>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <div style={{fontWeight:600,fontSize:14,color:"#111",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.merchant}</div>
                    {r.source==="email"&&<span style={{fontSize:10,background:"#eff6ff",color:"#1d4ed8",padding:"1px 6px",borderRadius:99,flexShrink:0}}>Email</span>}
                    {r.source==="sms"&&<span style={{fontSize:10,background:"#f0fdf4",color:"#15803d",padding:"1px 6px",borderRadius:99,flexShrink:0}}>SMS</span>}
                  </div>
                  <div style={{fontSize:12,color:"#6b7280",marginTop:1}}>{r.category} · {r.date}</div>
                </div>
                <div style={{textAlign:"right",flexShrink:0}}>
                  <div style={{fontWeight:700,fontSize:15,color:"#111"}}>−${r.amount.toFixed(2)}</div>
                  {!isViewingHistory&&<button onClick={()=>deleteReceipt(r.id)} style={{background:"none",border:"none",fontSize:11,color:"#ef4444",cursor:"pointer",padding:0,marginTop:2}}>Remove</button>}
                </div>
              </div>
            ))}
            {displayedReceipts.length===0&&<div style={{textAlign:"center",color:"#9ca3af",padding:"40px 0",fontSize:14}}>No receipts yet. Scan your inbox or add manually.</div>}

            {/* Past months */}
            {!isViewingHistory && historyKeys.length>0&&(
              <div style={{marginTop:8}}>
                <div style={{fontSize:13,fontWeight:600,color:"#6b7280",marginBottom:8}}>Past months</div>
                <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:4}}>
                  {historyKeys.map(key=>{
                    const mReceipts = monthlyHistory[key]||[];
                    const mTotal = mReceipts.reduce((s,r)=>s+r.amount,0);
                    return (
                      <div key={key} onClick={()=>setViewingMonth(key)} style={{background:"#fff",borderRadius:12,padding:"12px 16px",flexShrink:0,cursor:"pointer",boxShadow:"0 1px 3px rgba(0,0,0,0.06)",minWidth:130}}>
                        <div style={{fontSize:12,color:"#6b7280"}}>{getMonthLabel(key)}</div>
                        <div style={{fontSize:18,fontWeight:700,color:navy,marginTop:4}}>${mTotal.toFixed(0)}</div>
                        <div style={{fontSize:11,color:"#9ca3af",marginTop:2}}>{mReceipts.length} receipts</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {/* INSIGHTS */}
        {tab==="insights"&&(
          <>
            {/* Month selector */}
            <div style={{display:"flex",gap:8,marginBottom:16,overflowX:"auto",paddingBottom:4}}>
              <button onClick={()=>setViewingMonth(null)} style={{flexShrink:0,background:!isViewingHistory?navy:"#fff",color:!isViewingHistory?"#fff":"#6b7280",border:`1.5px solid ${!isViewingHistory?navy:"#e5e7eb"}`,borderRadius:99,padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer"}}>This month</button>
              {historyKeys.map(key=>(
                <button key={key} onClick={()=>setViewingMonth(key)} style={{flexShrink:0,background:viewingMonth===key?navy:"#fff",color:viewingMonth===key?"#fff":"#6b7280",border:`1.5px solid ${viewingMonth===key?navy:"#e5e7eb"}`,borderRadius:99,padding:"6px 14px",fontSize:12,fontWeight:600,cursor:"pointer"}}>{getMonthLabel(key)}</button>
              ))}
            </div>

            <div style={{fontSize:15,fontWeight:600,color:"#111",marginBottom:12}}>
              {isViewingHistory?`${monthLabel} breakdown`:"This month's breakdown"}
            </div>
            {byCategory.map(({cat,total:t})=>(
              <div key={cat} style={{background:"#fff",borderRadius:12,padding:"14px 16px",marginBottom:10,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8}}>
                  <div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:18}}>{CAT_ICONS[cat]}</span><span style={{fontSize:14,fontWeight:600,color:"#111"}}>{cat}</span></div>
                  <span style={{fontSize:14,fontWeight:700,color:"#111"}}>${t.toFixed(2)}</span>
                </div>
                <div style={{background:"#f3f4f6",borderRadius:99,height:6,overflow:"hidden"}}>
                  <div style={{background:CAT_COLORS[cat],height:"100%",width:`${Math.min(100,(t/total)*100)}%`,borderRadius:99}}/>
                </div>
                <div style={{fontSize:12,marginTop:4,color:"#6b7280"}}>{Math.round((t/total)*100)}% of total</div>
              </div>
            ))}
            {byCategory.length===0&&<div style={{textAlign:"center",color:"#9ca3af",padding:"40px 0",fontSize:14}}>No spending data for this month.</div>}
            <div style={{background:"#fff",borderRadius:14,padding:"18px 20px",marginTop:8,boxShadow:"0 2px 8px rgba(0,0,0,0.10)"}}>
              <div style={{fontSize:14,fontWeight:600,color:"#111",marginBottom:10}}>AI Budget Coach</div>
              {aiInsight?<div style={{fontSize:13,color:"#374151",lineHeight:1.7,whiteSpace:"pre-line",marginBottom:10}}>{aiInsight}</div>:<div style={{fontSize:13,color:"#6b7280",marginBottom:12}}>Get personalized tips based on your spending patterns.</div>}
              <button onClick={fetchInsight} disabled={loadingInsight} style={{background:navy,color:"#fff",border:"none",borderRadius:8,padding:"10px 20px",fontSize:13,fontWeight:600,cursor:"pointer",width:"100%"}}>{loadingInsight?"Analyzing...":"✨ Get AI Insights"}</button>
            </div>
          </>
        )}

        {/* ACCOUNT */}
        {tab==="account"&&(
          <>
            <div style={{background:"#fff",borderRadius:12,overflow:"hidden",marginBottom:12,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
              <div style={{padding:"16px",borderBottom:"0.5px solid #f3f4f6"}}>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:50,height:50,borderRadius:"50%",background:navy,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,fontWeight:700,color:gold}}>{userName[0].toUpperCase()}</div>
                  <div style={{flex:1}}>
                    {editingName?(
                      <div style={{display:"flex",gap:8,alignItems:"center"}}>
                        <input autoFocus value={nameInput} onChange={e=>setNameInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&saveName(nameInput)} style={{flex:1,padding:"6px 10px",border:"1px solid #e5e7eb",borderRadius:8,fontSize:14,color:"#111",outline:"none"}}/>
                        <button onClick={()=>saveName(nameInput)} style={{background:navy,color:"#fff",border:"none",borderRadius:8,padding:"6px 12px",fontSize:13,fontWeight:600,cursor:"pointer"}}>Save</button>
                      </div>
                    ):(
                      <div style={{display:"flex",alignItems:"center",gap:8}}>
                        <div style={{fontWeight:600,fontSize:15,color:"#111"}}>{userName}</div>
                        <button onClick={()=>{setNameInput(userName);setEditingName(true);}} style={{background:"#f3f4f6",border:"none",borderRadius:6,padding:"3px 8px",fontSize:11,color:"#6b7280",cursor:"pointer"}}>Edit</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              {[["This month's receipts",receipts.length],["Months tracked",historyKeys.length+1],["Member since","May 2026"]].map(([k,v])=>(
                <div key={k} style={{display:"flex",justifyContent:"space-between",padding:"13px 16px",borderBottom:"0.5px solid #f3f4f6",fontSize:14}}>
                  <span style={{color:"#6b7280"}}>{k}</span><span style={{color:"#111",fontWeight:500}}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{background:"#fff",borderRadius:12,overflow:"hidden",marginBottom:12,boxShadow:"0 1px 3px rgba(0,0,0,0.06)"}}>
              {["Notifications","Currency (USD)","Privacy & Security","Help & Support"].map(item=>(
                <div key={item} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"14px 16px",borderBottom:"0.5px solid #f3f4f6",fontSize:14,cursor:"pointer",color:"#111"}}>
                  <span>{item}</span><span style={{color:"#d1d5db"}}>›</span>
                </div>
              ))}
            </div>
            <button onClick={()=>{localStorage.clear();setReceipts(SAMPLE);setUserName("Alex");setMonthlyHistory({});}} style={{width:"100%",background:"#f3f4f6",color:"#ef4444",border:"none",borderRadius:12,padding:"14px",fontSize:14,fontWeight:600,cursor:"pointer"}}>Clear All Data</button>
          </>
        )}
      </div>

      {/* Bottom Nav */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:420,background:"#fff",borderTop:"0.5px solid #e5e7eb",display:"flex",zIndex:50}}>
        {[["home","🏠","Home"],["insights","📊","Insights"],["account","👤","Account"]].map(([id,icon,label])=>(
          <button key={id} onClick={()=>setTab(id)} style={{flex:1,background:"none",border:"none",padding:"12px 0 10px",cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:3}}>
            <span style={{fontSize:20}}>{icon}</span>
            <span style={{fontSize:11,fontWeight:tab===id?700:400,color:tab===id?navy:"#9ca3af"}}>{label}</span>
            {tab===id&&<span style={{width:18,height:2,background:navy,borderRadius:99,marginTop:1}}/>}
          </button>
        ))}
      </div>

      {/* Add Receipt */}
      {showAdd&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:"20px 20px 0 0",padding:"24px 20px 40px",width:"100%",maxWidth:420}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20}}>
              <div style={{fontSize:16,fontWeight:700,color:"#111"}}>Add Receipt</div>
              <button onClick={()=>setShowAdd(false)} style={{background:"#f3f4f6",border:"none",borderRadius:"50%",width:30,height:30,fontSize:16,cursor:"pointer",color:"#6b7280"}}>×</button>
            </div>
            {[["Merchant name","merchant","text"],["Amount ($)","amount","number"],["Date","date","date"]].map(([label,field,type])=>(
              <div key={field} style={{marginBottom:14}}>
                <div style={{fontSize:12,color:"#6b7280",marginBottom:5,fontWeight:500}}>{label}</div>
                <input type={type} value={form[field]} onChange={e=>setForm(f=>({...f,[field]:e.target.value}))} placeholder={label} style={{width:"100%",padding:"11px 14px",border:"1px solid #e5e7eb",borderRadius:10,fontSize:14,boxSizing:"border-box",outline:"none",color:"#111"}}/>
              </div>
            ))}
            <div style={{marginBottom:14}}>
              <div style={{fontSize:12,color:"#6b7280",marginBottom:5,fontWeight:500}}>Category</div>
              <select value={form.category} onChange={e=>setForm(f=>({...f,category:e.target.value}))} style={{width:"100%",padding:"11px 14px",border:"1px solid #e5e7eb",borderRadius:10,fontSize:14,color:"#111",background:"#fff"}}>
                {CATEGORIES.map(c=><option key={c}>{c}</option>)}
              </select>
            </div>
            <div style={{marginBottom:20}}>
              <div style={{fontSize:12,color:"#6b7280",marginBottom:5,fontWeight:500}}>Note (optional)</div>
              <input value={form.note} onChange={e=>setForm(f=>({...f,note:e.target.value}))} placeholder="e.g. Weekly groceries" style={{width:"100%",padding:"11px 14px",border:"1px solid #e5e7eb",borderRadius:10,fontSize:14,boxSizing:"border-box",color:"#111"}}/>
            </div>
            <button onClick={addReceipt} style={{width:"100%",background:navy,color:"#fff",border:"none",borderRadius:12,padding:"15px",fontSize:15,fontWeight:700,cursor:"pointer"}}>Save Receipt</button>
          </div>
        </div>
      )}

      {/* Scan — Choose */}
      {scanStep==="choose"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:"20px 20px 0 0",padding:"24px 20px 40px",width:"100%",maxWidth:420}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:6}}>
              <div style={{fontSize:16,fontWeight:700,color:"#111"}}>Scan for receipts</div>
              <button onClick={()=>setScanStep(null)} style={{background:"#f3f4f6",border:"none",borderRadius:"50%",width:30,height:30,fontSize:16,cursor:"pointer",color:"#6b7280"}}>×</button>
            </div>
            <div style={{fontSize:13,color:"#6b7280",marginBottom:24}}>We'll scan for receipts and pull in the details automatically.</div>
            <button onClick={()=>startScan("email")} style={{width:"100%",background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:14,padding:"18px 20px",marginBottom:12,display:"flex",alignItems:"center",gap:16,cursor:"pointer",textAlign:"left"}}>
              <div style={{width:48,height:48,borderRadius:12,background:"#eff6ff",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>📧</div>
              <div><div style={{fontSize:15,fontWeight:700,color:"#111"}}>Scan Email</div><div style={{fontSize:12,color:"#6b7280",marginTop:2}}>Find order confirmations & receipts in Gmail or Outlook</div></div>
              <span style={{color:"#d1d5db",fontSize:20,marginLeft:"auto"}}>›</span>
            </button>
            <button onClick={()=>startScan("sms")} style={{width:"100%",background:"#fff",border:"1.5px solid #e5e7eb",borderRadius:14,padding:"18px 20px",display:"flex",alignItems:"center",gap:16,cursor:"pointer",textAlign:"left"}}>
              <div style={{width:48,height:48,borderRadius:12,background:"#f0fdf4",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0}}>💬</div>
              <div><div style={{fontSize:15,fontWeight:700,color:"#111"}}>Scan Text Messages</div><div style={{fontSize:12,color:"#6b7280",marginTop:2}}>Find bank alerts and purchase notifications in your SMS</div></div>
              <span style={{color:"#d1d5db",fontSize:20,marginLeft:"auto"}}>›</span>
            </button>
          </div>
        </div>
      )}

      {/* Scan — Scanning */}
      {scanStep==="scanning"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.6)",zIndex:100,display:"flex",alignItems:"center",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:20,padding:"40px 32px",width:"100%",maxWidth:320,textAlign:"center"}}>
            <div style={{fontSize:48,marginBottom:16}}>{scanSource==="email"?"📧":"💬"}</div>
            <div style={{fontSize:16,fontWeight:700,color:"#111",marginBottom:8}}>Scanning your {scanSource==="email"?"emails":"messages"}…</div>
            <div style={{fontSize:13,color:"#6b7280",marginBottom:24}}>Looking for receipts and purchase alerts</div>
            <div style={{background:"#f3f4f6",borderRadius:99,height:6,overflow:"hidden"}}>
              <div style={{background:accent,height:"100%",width:"65%",borderRadius:99}}/>
            </div>
          </div>
        </div>
      )}

      {/* Scan — Review */}
      {scanStep==="review"&&(
        <div style={{position:"fixed",inset:0,background:"rgba(0,0,0,0.5)",zIndex:100,display:"flex",alignItems:"flex-end",justifyContent:"center"}}>
          <div style={{background:"#fff",borderRadius:"20px 20px 0 0",padding:"24px 20px 36px",width:"100%",maxWidth:420,maxHeight:"85vh",overflowY:"auto"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4}}>
              <div style={{fontSize:16,fontWeight:700,color:"#111"}}>Found {scanResults.length} receipt{scanResults.length!==1?"s":""}</div>
              <button onClick={()=>setScanStep(null)} style={{background:"#f3f4f6",border:"none",borderRadius:"50%",width:30,height:30,fontSize:16,cursor:"pointer",color:"#6b7280"}}>×</button>
            </div>
            <div style={{fontSize:13,color:"#6b7280",marginBottom:16}}>Select the ones you'd like to import.</div>
            {scanResults.length===0
              ?<div style={{textAlign:"center",padding:"30px 0",color:"#9ca3af",fontSize:14}}>No new receipts found.</div>
              :scanResults.map(r=>(
                <div key={r.id} onClick={()=>toggleScan(r.id)} style={{background:selectedScan.has(r.id)?"#eff6ff":"#fff",border:`1.5px solid ${selectedScan.has(r.id)?accent:"#e5e7eb"}`,borderRadius:12,padding:"14px 16px",marginBottom:10,cursor:"pointer",display:"flex",alignItems:"center",gap:12}}>
                  <div style={{width:22,height:22,borderRadius:6,border:`2px solid ${selectedScan.has(r.id)?accent:"#d1d5db"}`,background:selectedScan.has(r.id)?accent:"#fff",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,fontSize:13,color:"#fff",fontWeight:700}}>{selectedScan.has(r.id)?"✓":""}</div>
                  <div style={{flex:1,minWidth:0}}>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                      <div style={{fontWeight:600,fontSize:14,color:"#111"}}>{r.merchant}</div>
                      <div style={{fontWeight:700,fontSize:14,color:"#111",flexShrink:0}}>−${r.amount.toFixed(2)}</div>
                    </div>
                    <div style={{fontSize:11,color:"#6b7280",marginTop:2,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.preview}</div>
                    <div style={{fontSize:11,color:"#9ca3af",marginTop:3}}>{r.category} · {r.date}</div>
                  </div>
                </div>
              ))
            }
            {scanResults.length>0&&(
              <button onClick={importScanSelected} disabled={selectedScan.size===0} style={{width:"100%",background:selectedScan.size===0?"#e5e7eb":navy,color:selectedScan.size===0?"#9ca3af":"#fff",border:"none",borderRadius:12,padding:"15px",fontSize:15,fontWeight:700,cursor:selectedScan.size===0?"not-allowed":"pointer",marginTop:6}}>
                Import {selectedScan.size} receipt{selectedScan.size!==1?"s":""}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}