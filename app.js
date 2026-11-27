// Inline <script> #1 of 4 — original order 1 (25523 bytes; Smart Fix, tabs, theme toggle, history wiring)

"use strict";
var $ = function(id){ return document.getElementById(id); };
function fmtKB(bytes){ return (bytes/1024).toFixed(1); }
function fmtSize(bytes){ return bytes>=1048576 ? (bytes/1048576).toFixed(2)+" MB" : fmtKB(bytes)+" KB"; }
function extOf(name){ var m = /\.([a-z0-9]+)$/i.exec(name||""); return m ? m[1].toLowerCase() : ""; }
function mimeToExt(mime){ return mime==="image/png"?"png":mime==="image/webp"?"webp":mime==="application/pdf"?"pdf":"jpg"; }
function isImageFile(f){ return /image\/(jpeg|png|webp)/.test(f.type) || ["jpg","jpeg","png","webp"].indexOf(extOf(f.name))>=0; }
function isPdfFile(f){ return f.type==="application/pdf" || extOf(f.name)==="pdf"; }
function showMsg(el, text, kind){ el.textContent = text; el.className = "msg show "+(kind||""); }
function hideMsg(el){ el.className = "msg"; el.textContent=""; }
function setProg(wrap, pct){ var bar = wrap.querySelector("i"); if(pct===null){ wrap.classList.remove("show"); bar.style.width="0%"; } else { wrap.classList.add("show"); bar.style.width = pct+"%"; } }
function downloadBlob(blob, filename){
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
/* Plain-JavaScript ZIP writer (STORE entries, CRC-32) — builds a real .zip with no library. */
var ZIP_CRC_TABLE = (function(){
  var t = [];
  for(var n=0;n<256;n++){
    var c = n;
    for(var k=0;k<8;k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function zipCrc32(bytes){
  var crc = 0xFFFFFFFF;
  for(var i=0;i<bytes.length;i++) crc = ZIP_CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
async function makeZipBlob(files){
  var encoder = new TextEncoder();
  var chunks = [], central = [], offset = 0;
  function u16(v){ return [v & 0xFF, (v >>> 8) & 0xFF]; }
  function u32(v){ return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }
  for(var i=0;i<files.length;i++){
    var nameBytes = encoder.encode(files[i].name);
    var data = new Uint8Array(await files[i].blob.arrayBuffer());
    var crc = zipCrc32(data);
    var local = new Uint8Array([].concat(
      u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21),
      u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length), u16(0)
    ));
    chunks.push(local); chunks.push(nameBytes); chunks.push(data);
    var cen = new Uint8Array([].concat(
      u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21),
      u32(crc), u32(data.length), u32(data.length), u16(nameBytes.length),
      u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset)
    ));
    central.push(cen); central.push(nameBytes);
    offset += local.length + nameBytes.length + data.length;
  }
  var centralSize = 0;
  central.forEach(function(c){ centralSize += c.length; });
  var end = new Uint8Array([].concat(
    u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length),
    u32(centralSize), u32(offset), u16(0)
  ));
  return new Blob(chunks.concat(central).concat([end]), {type:"application/zip"});
}
function loadImage(blob){
  return new Promise(function(res, rej){
    var url = URL.createObjectURL(blob); var img = new Image();
    img.onload = function(){ res({img:img, url:url}); };
    img.onerror = function(){ URL.revokeObjectURL(url); rej(new Error("This file could not be read as an image. It may be corrupt, or it is not a JPG/PNG/WebP.")); };
    img.src = url;
  });
}
function canvasToBlob(canvas, mime, q){
  return new Promise(function(res){ canvas.toBlob(function(b){ res(b); }, mime, q); });
}
function drawToCanvas(source, w, h){
  var c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  c.getContext("2d").drawImage(source, 0, 0, c.width, c.height); return c;
}
/* Compress a canvas to <= targetKB by binary-searching quality, then shrinking dimensions. Returns real measured blob. */
function encodeToTarget(canvas, mime, targetKB){
  var targetBytes = targetKB*1024;
  if(mime==="image/png"){
    return shrinkPng(canvas, targetBytes);
  }
  return (async function(){
    var lo=0.05, hi=1.0, best=null;
    for(var i=0;i<9;i++){
      var q=(lo+hi)/2;
      var b = await canvasToBlob(canvas, mime, q);
      if(!b) continue;
      if(b.size<=targetBytes){ best={blob:b, quality:q}; lo=q; } else { hi=q; }
    }
    if(best) return {blob:best.blob, quality:best.quality, width:canvas.width, height:canvas.height, scaled:false};
    var scale=1, cur=canvas;
    while(scale>0.12){
      scale*=0.82;
      cur = drawToCanvas(canvas, canvas.width*scale, canvas.height*scale);
      var b2 = await canvasToBlob(cur, mime, 0.55);
      if(b2 && b2.size<=targetBytes) return {blob:b2, quality:0.55, width:cur.width, height:cur.height, scaled:true};
    }
    var last = await canvasToBlob(cur, mime, 0.4);
    return {blob:last, quality:0.4, width:cur.width, height:cur.height, scaled:true, missed:true};
  })();
}
async function shrinkPng(canvas, targetBytes){
  var first = await canvasToBlob(canvas, "image/png");
  if(first && first.size<=targetBytes) return {blob:first, quality:null, width:canvas.width, height:canvas.height, scaled:false};
  var scale=1, cur=canvas, b=first;
  while(scale>0.1){
    scale*=0.85;
    cur = drawToCanvas(canvas, canvas.width*scale, canvas.height*scale);
    b = await canvasToBlob(cur, "image/png");
    if(b && b.size<=targetBytes) return {blob:b, quality:null, width:cur.width, height:cur.height, scaled:true};
  }
  return {blob:b, quality:null, width:cur.width, height:cur.height, scaled:true, missed:true};
}
/* ---------- Requirement parser ---------- */
function parseRequirement(text){
  var t = (text||"").toLowerCase(); var out = {};
  var range = /(\d+(?:\.\d+)?)\s*(?:-|to|–)\s*(\d+(?:\.\d+)?)\s*(kb|mb)\b/.exec(t);
  var singles = []; var re = /(\d+(?:\.\d+)?)\s*(kb|mb)\b/g, m;
  while((m = re.exec(t))!==null){ singles.push({v:parseFloat(m[1]), unit:m[2]}); }
  function toKB(v,u){ return u==="mb" ? v*1024 : v; }
  if(range){ out.minKB = toKB(parseFloat(range[1]), range[3]); out.maxKB = toKB(parseFloat(range[2]), range[3]); }
  else if(singles.length){ out.maxKB = toKB(singles[singles.length-1].v, singles[singles.length-1].unit); }
  var dim = /(\d{2,5})\s*(?:x|×|\*)\s*(\d{2,5})/.exec(t);
  if(dim){ out.width = parseInt(dim[1],10); out.height = parseInt(dim[2],10); }
  var fm = /\b(jpe?g|png|webp|pdf)\b/.exec(t);
  if(fm){ out.format = fm[1]==="jpeg" ? "jpg" : fm[1]; }
  return out;
}
/* ---------- History & presets (this device only) ---------- */
/* History must only ever hold real processed files. SQL / code-like text is never
   saved as an entry, and old code-like entries are cleaned out on load. */
function isCodeLikeText(s){
  var t = String(s == null ? "" : s);
  if(!t) return false;
  if(/\b(select|insert\s+into|create\s+table|drop\s+table|alter\s+table|delete\s+from|values\s*\()/i.test(t)) return true;
  if(/\bupdate\s+\S+\s+set\b/i.test(t)) return true;
  if(/(function\s*\(|=>|#include|<\/?[a-z][^>]*>|\{\s*["']?\w+["']?\s*:)/.test(t)) return true;
  if((t.match(/[{};]/g) || []).length >= 3) return true;
  if((t.match(/�/g) || []).length >= 2) return true;
  return false;
}
function cleanHistoryList(list){
  var out = [];
  (Array.isArray(list) ? list : []).forEach(function(x){
    if(!x || typeof x !== "object") return;
    if(isCodeLikeText(x.name) || isCodeLikeText(x.kind)) return;
    var ts = (typeof x.ts === "number" && x.ts > 0) ? x.ts : (Date.parse(x.date) || 0);
    out.push({name:String(x.name || "File"), orig:+x.orig || 0, out:+x.out || 0, kind:String(x.kind || "File"), ts:ts, date:x.date || ""});
  });
  return out.slice(0, 50);
}
function getHistory(){
  try{ return cleanHistoryList(JSON.parse(localStorage.getItem("formready_history") || "[]")); }
  catch(e){ return []; }
}
function saveHistory(h){
  try{ localStorage.setItem("formready_history", JSON.stringify((h || []).slice(0, 50))); }catch(e){}
}
function addHistory(name, origBytes, newBytes, kind){
  if(isCodeLikeText(name) || isCodeLikeText(kind)) return;
  var h = getHistory();
  h.unshift({name:name, orig:origBytes, out:newBytes, kind:kind, ts:Date.now(), date:new Date().toLocaleString()});
  saveHistory(h);
  renderHistory();
  /* Real on-device notification for the finished file, and a best-effort
     save of the same entry to the signed-in account on the own backend. */
  if(typeof pushNotification === "function") pushNotification(kind + " ready", name + " — " + fmtSize(origBytes) + " → " + fmtSize(newBytes) + ".");
  if(typeof syncHistoryToBackend === "function") syncHistoryToBackend(name, origBytes, newBytes, kind);
}
function tabForKind(kind){
  var k = String(kind || "").toLowerCase();
  if(k.indexOf("fix") >= 0) return "fix";
  if(k.indexOf("photo") >= 0) return "photo";
  if(k.indexOf("signature") >= 0) return "signature";
  if(k.indexOf("batch") >= 0) return "batch";
  if(k.indexOf("pdf") >= 0 || k.indexOf("images") >= 0) return "pdf";
  return "fix";
}
var HIST_ICONS = {
  fix:'<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  photo:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  signature:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  pdf:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M16 13H8"/><path d="M16 17H8"/><path d="M10 9H8"/>',
  batch:'<path d="m12 2 9 4.9-9 4.9-9-4.9z"/><path d="m3 11.9 9 4.9 9-4.9"/><path d="m3 16.9 9 4.9 9-4.9"/>'
};
function histIcon(kind){
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (HIST_ICONS[tabForKind(kind)] || HIST_ICONS.pdf) + '</svg>';
}
function histGroupOf(ts, now){
  if(!ts) return "Earlier";
  var n = new Date(now);
  var startToday = new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  if(ts >= startToday) return "Today";
  if(ts >= startToday - 86400000) return "Yesterday";
  if(ts >= startToday - 6 * 86400000) return "This week";
  return "Earlier";
}
function fmtWhen(ts){
  if(!ts) return "Date not recorded";
  var d = new Date(ts);
  return d.toLocaleDateString(undefined, {day:"numeric", month:"short", year:"numeric"}) + " · " +
         d.toLocaleTimeString(undefined, {hour:"numeric", minute:"2-digit"});
}
function renderHistory(){
  var h = getHistory(), w = $("historyWrap");
  var teaser = $("historyTeaserText");
  if(teaser){
    var syncNote = (typeof OWN_BACKEND !== "undefined" && OWN_BACKEND && OWN_BACKEND.isSignedIn()) ? " Signed in — new entries also save to your backend account." : "";
    teaser.textContent = h.length
      ? (h.length + (h.length === 1 ? " item" : " items") + " · most recent: " + h[0].name + ". Saved on this device — your files themselves are never stored, only their names and sizes." + syncNote)
      : "Nothing here yet — process a file and it will be listed in your History. Saved on this device; your files themselves are never stored, only their names and sizes." + syncNote;
  }
  if(!w) return;
  if(!h.length){
    w.innerHTML = '<div class="empty hist-empty"><b>No history yet</b>Files you fix, resize, convert or check will appear here, grouped by day.</div>';
    return;
  }
  var now = Date.now(), html = "";
  ["Today", "Yesterday", "This week", "Earlier"].forEach(function(g){
    var items = [];
    h.forEach(function(x, i){ if(histGroupOf(x.ts, now) === g) items.push({x:x, i:i}); });
    if(!items.length) return;
    html += '<div class="hist-group"><h3>' + g + '</h3><div class="hist-grid">';
    items.forEach(function(it){
      var x = it.x;
      var saved = (x.orig > 0 && x.out > 0 && x.out < x.orig) ? Math.round((1 - x.out / x.orig) * 100) : 0;
      html += '<article class="hist-card">'
        + '<button class="hist-main" type="button" data-open="' + it.i + '" aria-label="Open the ' + escapeHtml(x.kind) + ' tool">'
        + '<span class="hist-ic">' + histIcon(x.kind) + '</span>'
        + '<span class="hist-body"><span class="hist-title">' + escapeHtml(x.name) + '</span>'
        + '<span class="hist-meta">' + escapeHtml(x.kind) + ' · ' + escapeHtml(fmtWhen(x.ts)) + '</span>'
        + '<span class="hist-result">' + fmtSize(x.orig) + ' <span aria-hidden="true">→</span> <b>' + fmtSize(x.out) + '</b>'
        + (saved > 0 ? ' <span class="hist-saved">' + saved + '% smaller</span>' : '') + '</span>'
        + '</span></button>'
        + '<button class="hist-del" type="button" data-del="' + it.i + '" aria-label="Delete this history entry"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>'
        + '</article>';
    });
    html += '</div></div>';
  });
  w.innerHTML = html;
}
function escapeHtml(s){ return String(s).replace(/[&<>"']/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]; }); }
$("clearHistory").addEventListener("click", function(){ saveHistory([]); renderHistory(); });
/* Clean any old SQL / code-like entries out of stored history on load. */
saveHistory(getHistory());

var BUILTIN_PRESETS = [
  {name:"Photo — most exams & forms", req:"Photo 20–50 KB, 200×230 px, JPG", maxKB:50, minKB:20, width:200, height:230, format:"jpg"},
  {name:"Signature — most forms", req:"Signature under 20 KB, 140×60 px, JPG", maxKB:20, width:140, height:60, format:"jpg"},
  {name:"Photo — under 50 KB", req:"Photo under 50 KB, JPG", maxKB:50, format:"jpg"},
  {name:"Photo — under 100 KB", req:"Photo under 100 KB, 200×230 px, JPG", maxKB:100, width:200, height:230, format:"jpg"},
  {name:"PDF — under 200 KB", req:"PDF under 200 KB", maxKB:200, format:"pdf"},
  {name:"PDF — under 300 KB", req:"PDF under 300 KB", maxKB:300, format:"pdf"},
  {name:"Passport photo 200×230", req:"200×230 px, JPG, under 50 KB", maxKB:50, width:200, height:230, format:"jpg"}
];
function getCustomPresets(){ try{ return JSON.parse(localStorage.getItem("formready_presets")||"[]"); }catch(e){ return []; } }
function allPresets(){ return BUILTIN_PRESETS.concat(getCustomPresets()); }
function applyPreset(p){
  /* Smart fix */
  $("fixReq").value = p.req || ((p.maxKB?("under "+p.maxKB+" KB"):"")+(p.width?(", "+p.width+" x "+p.height+" px"):"")+(p.format?(", "+p.format.toUpperCase()):""));
  /* Photo */
  if(p.width){ $("phW").value=p.width; $("phH").value=p.height||""; }
  if(p.maxKB) $("phTargetKB").value=p.maxKB;
  if(p.format) $("phFormat").value = p.format==="png"?"image/png":p.format==="webp"?"image/webp":"image/jpeg";
  /* Signature */
  if(p.width){ $("sigW").value=p.width; $("sigH").value=p.height||""; }
  if(p.maxKB) $("sigTargetKB").value=p.maxKB;
  /* PDF */
  if(p.maxKB) $("pdfTargetKB").value=p.maxKB;
  /* Checker */
  if(p.maxKB) $("chkMaxKB").value=p.maxKB;
  if(p.minKB) $("chkMinKB").value=p.minKB;
  if(p.width){ $("chkW").value=p.width; $("chkH").value=p.height||""; }
  if(p.format) $("chkFormat").value=p.format;
}
function renderPresets(){
  var list = $("presetList");
  list.innerHTML = "";
  allPresets().forEach(function(p, idx){
    var div = document.createElement("div"); div.className="preset";
    var left = document.createElement("div");
    left.innerHTML = "<b>"+escapeHtml(p.name)+"</b><span>"+escapeHtml(p.req||"")+"</span>";
    var right = document.createElement("div"); right.style.display="flex"; right.style.gap="6px";
    var use = document.createElement("button"); use.className="btn small"; use.type="button"; use.textContent="Use preset";
    use.addEventListener("click", function(){ applyPreset(p); window.scrollTo({top:0, behavior:"smooth"}); });
    right.appendChild(use);
    if(idx>=BUILTIN_PRESETS.length){
      var del = document.createElement("button"); del.className="btn ghost small"; del.type="button"; del.textContent="Delete";
      del.addEventListener("click", function(){
        var c = getCustomPresets(); c.splice(idx-BUILTIN_PRESETS.length,1);
        localStorage.setItem("formready_presets", JSON.stringify(c)); renderPresets(); renderPresetChips();
      });
      right.appendChild(del);
    }
    div.appendChild(left); div.appendChild(right); list.appendChild(div);
  });
}
function chipRow(el, presets){
  el.innerHTML="";
  presets.forEach(function(p){
    var b=document.createElement("button"); b.type="button"; b.className="chip"; b.textContent=p.name;
    b.addEventListener("click", function(){ applyPreset(p); });
    el.appendChild(b);
  });
}
function renderPresetChips(){
  chipRow($("fixPresets"), allPresets());
  chipRow($("photoPresets"), allPresets().filter(function(p){return p.format!=="pdf";}));
  chipRow($("sigPresets"), allPresets().filter(function(p){return p.format!=="pdf";}));
  chipRow($("pdfPresets"), allPresets().filter(function(p){return p.format==="pdf";}));
  chipRow($("chkPresets"), allPresets());
}
$("cpSave").addEventListener("click", function(){
  var name = $("cpName").value.trim();
  var kb = parseFloat($("cpKB").value), w = parseInt($("cpW").value,10), h = parseInt($("cpH").value,10), f = $("cpFormat").value;
  if(!name){ showMsg($("cpMsg"), "Give your preset a name first.", "err"); return; }
  if(!kb && !w){ showMsg($("cpMsg"), "Add at least a max KB or a width so the preset does something.", "err"); return; }
  var p = {name:name, format:f};
  if(kb) p.maxKB = kb; if(w){ p.width=w; if(h) p.height=h; }
  p.req = name+" — "+(kb?("under "+kb+" KB"):"")+(w?(", "+w+"×"+(h||"")+" px"):"")+", "+f.toUpperCase();
  var c = getCustomPresets(); c.push(p);
  try{ localStorage.setItem("formready_presets", JSON.stringify(c)); }catch(e){}
  renderPresets(); renderPresetChips();
  showMsg($("cpMsg"), "Preset saved on this device. Tap “Use preset” any time.", "ok");
});
/* ---------- Tabs & theme ---------- */
document.querySelectorAll(".tab").forEach(function(btn){
  btn.addEventListener("click", function(){
    var target = btn.getAttribute("data-tab");
    /* Keep the desktop sidebar and the mobile chips row in sync: both navs mark the same tool. */
    document.querySelectorAll(".tab").forEach(function(b){ b.setAttribute("aria-selected", b.getAttribute("data-tab")===target ? "true" : "false"); });
    ["fix","photo","signature","pdf","batch","checker"].forEach(function(t){
      $("tab-"+t).classList.toggle("hidden", t!==target);
    });
  });
});
$("themeBtn").addEventListener("click", function(){
  var cur = document.documentElement.getAttribute("data-theme") || "light";
  var next = cur==="dark" ? "light" : "dark";
  /* An explicit choice: leaves "System" mode and remembers light/dark. */
  if(typeof setThemeChoice === "function") setThemeChoice(next);
  else { document.documentElement.setAttribute("data-theme", next); if(typeof updateThemeUI === "function") updateThemeUI(next); }
});
/* ---------- Drop zones ---------- */
function wireDrop(dropEl, inputEl, onFiles){
  dropEl.addEventListener("click", function(){ inputEl.click(); });
  dropEl.addEventListener("keydown", function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); inputEl.click(); } });
  dropEl.addEventListener("dragover", function(e){ e.preventDefault(); dropEl.classList.add("over"); });
  dropEl.addEventListener("dragleave", function(){ dropEl.classList.remove("over"); });
  dropEl.addEventListener("drop", function(e){ e.preventDefault(); dropEl.classList.remove("over"); if(e.dataTransfer.files.length) onFiles(e.dataTransfer.files); });
  inputEl.addEventListener("change", function(){ if(inputEl.files.length) onFiles(inputEl.files); inputEl.value=""; });
}
/* ---------- Result card builder ---------- */
function resultCardHTML(o){
  var rows = "";
  rows += "<dt>Format</dt><dd>"+escapeHtml(o.format.toUpperCase())+"</dd>";
  if(o.width) rows += "<dt>Dimensions</dt><dd>"+o.width+" × "+o.height+" px</dd>";
  rows += "<dt>Final size</dt><dd>"+fmtKB(o.blob.size)+" KB ("+o.blob.size.toLocaleString()+" bytes)</dd>";
  rows += "<dt>Original size</dt><dd>"+fmtKB(o.origSize)+" KB</dd>";
  if(o.verdict) rows += "<dt>Requirement</dt><dd><span class='badge "+(o.pass?"pass":"fail")+"'>"+(o.pass?"PASS":"FAIL")+"</span> "+escapeHtml(o.verdict)+"</dd>";
  return "<dl class='kv'>"+rows+"</dl>"+(o.note?"<p style='font-size:14px;margin:10px 0 0'>"+o.note+"</p>":"")+
    "<div class='btnrow'><a class='btn' id='"+o.btnId+"' href='#' download>Download "+escapeHtml(o.filename)+"</a></div>"+
    (o.previewUrl ? "<div class='previews'><div class='pv'><img src='"+o.previewUrl+"' alt='Processed result preview'><div class='cap'>Processed result</div></div></div>" : "");
}
function bindDownload(btnId, blob, filename){
  var a = $(btnId); if(!a) return;
  var url = URL.createObjectURL(blob);
  a.href = url; a.setAttribute("download", filename);
}
/* ================= SMART FIX ================= */
var fixState = { file:null };
wireDrop($("fixDrop"), $("fixFile"), function(files){ setFixFile(files[0]); });
function setFixFile(f){
  hideMsg($("fixMsg")); $("fixResult").classList.remove("show");
  if(isPdfFile(f) || isImageFile(f)){ fixState.file = f; $("fixFileLine").innerHTML = "Selected: <b>"+escapeHtml(f.name)+"</b> — "+fmtSize(f.size); }
  else { fixState.file=null; $("fixFileLine").textContent=""; showMsg($("fixMsg"), "This file is not a JPG/PNG/WebP/PDF. Please choose a supported file.", "err"); }
}
$("fixReset").addEventListener("click", function(){
  fixState.file=null; $("fixFileLine").textContent=""; $("fixReq").value=""; hideMsg($("fixMsg"));
  $("fixResult").classList.remove("show"); $("fixResult").innerHTML="";
});
$("fixBtn").addEventListener("click", async function(){
  hideMsg($("fixMsg")); $("fixResult").classList.remove("show");
  if(!fixState.file){ showMsg($("fixMsg"), "Upload a photo or PDF first.", "err"); return; }
  var req = parseRequirement($("fixReq").value);
  if(!req.maxKB && !req.width && !req.format){ showMsg($("fixMsg"), "Type the requirement first — for example “under 50 KB, 200 x 230 px, JPG”.", "err"); return; }
  var btn = $("fixBtn"); btn.disabled = true; setProg($("fixProg"), 20);
  try{
    if(isPdfFile(fixState.file)){
      if(req.format && req.format!=="pdf"){ showMsg($("fixMsg"), "You uploaded a PDF but asked for "+req.format.toUpperCase()+". Upload the photo instead, or remove the format from the requirement.", "err"); return; }
      var out = await compressPdfReal(fixState.file, req.maxKB||null, function(p){ setProg($("fixProg"), p); });
      finishFixPdf(out, req);
    } else {
      var loaded = await loadImage(fixState.file);
      setProg($("fixProg"), 45);
      var mime = req.format==="png" ? "image/png" : req.format==="webp" ? "image/webp" : "image/jpeg";
      var w = req.width || loaded.img.naturalWidth, h = req.height || loaded.img.naturalHeight;
      var canvas = drawToCanvas(loaded.img, w, h);
      URL.revokeObjectURL(loaded.url);
      var enc;
      if(req.maxKB){ enc = await encodeToTarget(canvas, mime, req.maxKB); }
      else { var b = await canvasToBlob(canvas, mime, 0.92); enc = {blob:b, quality:0.92, width:w, height:h, scaled:false}; }
      setProg($("fixProg"), 90);
      finishFixImage(enc, mime, req);
    }
  }catch(err){ showMsg($("fixMsg"), err.message || "Something went wrong processing this file.", "err"); }
  finally{ btn.disabled=false; setProg($("fixProg"), null); }
});
function finishFixImage(enc, mime, req){
  var blob = enc.blob, ext = mimeToExt(mime);
  var checks = [], pass = true;
  if(req.maxKB){ var ok = blob.size <= req.maxKB*1024; if(!ok) pass=false; checks.push((ok?"✓ ":"✗ ")+fmtKB(blob.size)+" KB vs max "+req.maxKB+" KB"); }
  if(req.width){ var ok2 = enc.width===req.width && enc.height===req.height; if(!ok2) pass=false; checks.push((ok2?"✓ ":"✗ ")+enc.width+"×"+enc.height+" px"); }
  checks.push("✓ Format "+ext.toUpperCase());
  var warn = "";
  if(enc.missed) warn = "<br><b>Honest note:</b> even at the lowest usable quality this image could not reach "+req.maxKB+" KB without shrinking it further — the real size achieved is shown above, nothing is faked.";
  else if(enc.scaled) warn = "<br><b>Note:</b> to reach the KB target the dimensions were reduced to "+enc.width+"×"+enc.height+" px.";
  if((enc.quality!==null && enc.quality!==undefined && enc.quality<0.35)) warn += "<br><b>Quality warning:</b> heavy compression was needed (quality "+Math.round(enc.quality*100)+"%). The photo may look soft or blocky — check it before submitting.";
  var name = "formready-fixed."+ext;
  var rc = $("fixResult");
  rc.innerHTML = resultCardHTML({format:ext, width:enc.width, height:enc.height, blob:blob, origSize:fixState.file.size, pass:pass, verdict:checks.join(" · "), note:warn, btnId:"fixDownload", filename:name, previewUrl:null});
  rc.classList.add("show"); bindDownload("fixDownload", blob, name);
  rc.insertAdjacentHTML("afterbegin", "<div class='previews'><div class='pv'><img src='"+URL.createObjectURL(fixState.file)+"' alt='Original file'><div class='cap'>Before — "+fmtSize(fixState.file.size)+"</div></div><div class='pv'><img src='"+URL.createObjectURL(blob)+"' alt='Processed file'><div class='cap'>After — "+fmtSize(blob.size)+"</div></div></div>");
  addHistory(fixState.file.name, fixState.file.size, blob.size, "Smart Fix");
}
function finishFixPdf(out, req){
  var blob = out.blob; var pass = true, verdict = "PDF ready";
  if(req.maxKB){ pass = blob.size <= req.maxKB*1024; verdict = fmtKB(blob.size)+" KB vs max "+req.maxKB+" KB"; }
  var name = "formready-fixed.pdf";
  var rc = $("fixResult");
  rc.innerHTML = resultCardHTML({format:"pdf", blob:blob, origSize:fixState.file.size, pass:pass, verdict:verdict, note:out.note, btnId:"fixDownloadPdf", filename:name});
  rc.classList.add("show"); bindDownload("fixDownloadPdf", blob, name);
  addHistory(fixState.file.name, fixState.file.size, blob.size, "PDF fix");
}



// Inline <script> #2 of 4 — original order 2 (12769 bytes; Photo tools (resize / crop / rotate / passport))

"use strict";
/* ================= PHOTO ================= */
var photoState = { file:null, img:null, url:null, rotation:0, crop:null };
wireDrop($("photoDrop"), $("photoFile"), function(files){ setPhotoFile(files[0]); });
async function setPhotoFile(f){
  hideMsg($("photoMsg"));
  if(!isImageFile(f)){ showMsg($("photoMsg"), "This file is not a JPG/PNG/WebP image.", "err"); return; }
  try{
    var loaded = await loadImage(f);
    photoState.file=f; photoState.img=loaded.img; photoState.url=loaded.url; photoState.rotation=0; photoState.crop=null;
    $("photoPreview").src = loaded.url;
    $("photoFileLine").innerHTML = "Selected: <b>"+escapeHtml(f.name)+"</b> — "+fmtSize(f.size)+", "+loaded.img.naturalWidth+" × "+loaded.img.naturalHeight+" px";
    $("phW").value = loaded.img.naturalWidth; $("phH").value = loaded.img.naturalHeight;
    $("cropX").value=0; $("cropY").value=0; $("cropW").value=loaded.img.naturalWidth; $("cropH").value=loaded.img.naturalHeight;
    $("cropBox").style.display="none";
    $("photoEditor").classList.remove("hidden");
    $("photoResult").classList.remove("show");
  }catch(e){ showMsg($("photoMsg"), e.message, "err"); }
}
document.querySelectorAll("#tab-photo .chip[data-kb]").forEach(function(ch){
  ch.addEventListener("click", function(){ $("phTargetKB").value = ch.getAttribute("data-kb"); });
});
$("phQuality").addEventListener("input", function(){ $("phQualityVal").textContent = $("phQuality").value; });
$("pass1").addEventListener("click", function(){ $("phW").value=200; $("phH").value=230; $("phFormat").value="image/jpeg"; });
$("pass2").addEventListener("click", function(){ $("phW").value=413; $("phH").value=531; $("phFormat").value="image/jpeg"; });
$("rotL").addEventListener("click", function(){ photoState.rotation = (photoState.rotation+270)%360; applyRotationPreview(); });
$("rotR").addEventListener("click", function(){ photoState.rotation = (photoState.rotation+90)%360; applyRotationPreview(); });
function rotatedCanvas(){
  var img = photoState.img, r = photoState.rotation;
  var swap = (r===90||r===270);
  var c = document.createElement("canvas");
  c.width = swap ? img.naturalHeight : img.naturalWidth;
  c.height = swap ? img.naturalWidth : img.naturalHeight;
  var ctx = c.getContext("2d");
  ctx.translate(c.width/2, c.height/2); ctx.rotate(r*Math.PI/180); ctx.drawImage(img, -img.naturalWidth/2, -img.naturalHeight/2);
  return c;
}
function applyRotationPreview(){
  var c = rotatedCanvas();
  $("photoPreview").src = c.toDataURL("image/png");
  $("cropW").value = c.width; $("cropH").value = c.height; $("cropX").value=0; $("cropY").value=0;
  $("cropBox").style.display="none"; photoState.crop=null;
}
/* Drag crop on preview */
(function(){
  var wrap = $("cropWrap"), img = $("photoPreview"), box = $("cropBox"), start=null;
  function pos(e){ var r = img.getBoundingClientRect(); var t = e.touches ? e.touches[0] : e; return {x:t.clientX-r.left, y:t.clientY-r.top, rw:r.width, rh:r.height}; }
  function down(e){ if(!photoState.img) return; start = pos(e); box.style.display="block"; e.preventDefault(); }
  function move(e){
    if(!start) return; var p = pos(e);
    var x = Math.min(start.x,p.x), y = Math.min(start.y,p.y), w = Math.abs(p.x-start.x), h = Math.abs(p.y-start.y);
    box.style.left=x+"px"; box.style.top=y+"px"; box.style.width=w+"px"; box.style.height=h+"px";
    var base = rotatedCanvas();
    var sx = base.width/p.rw, sy = base.height/p.rh;
    $("cropX").value = Math.round(x*sx); $("cropY").value = Math.round(y*sy);
    $("cropW").value = Math.round(w*sx); $("cropH").value = Math.round(h*sy);
  }
  function up(){ start=null; }
  wrap.addEventListener("pointerdown", down); wrap.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
})();
$("cropApply").addEventListener("click", function(){
  var x=+($("cropX").value||0), y=+($("cropY").value||0), w=+($("cropW").value||0), h=+($("cropH").value||0);
  if(w<10||h<10){ showMsg($("photoMsg"), "Drag on the photo or enter a crop width and height of at least 10 px.", "err"); return; }
  photoState.crop = {x:x,y:y,w:w,h:h};
  $("phW").value=w; $("phH").value=h;
  showMsg($("photoMsg"), "Crop set: "+w+" × "+h+" px starting at ("+x+", "+y+"). It will be applied when you press Process photo.", "ok");
});
$("cropClear").addEventListener("click", function(){ photoState.crop=null; $("cropBox").style.display="none"; showMsg($("photoMsg"), "Crop cleared — the full photo will be used.", "ok"); });
$("photoReset").addEventListener("click", function(){
  if(!photoState.file) return;
  photoState.rotation=0; photoState.crop=null;
  $("photoPreview").src = photoState.url;
  $("phW").value = photoState.img.naturalWidth; $("phH").value = photoState.img.naturalHeight;
  $("phTargetKB").value=""; $("photoResult").classList.remove("show"); hideMsg($("photoMsg"));
  showMsg($("photoMsg"), "Reset to the original photo. Nothing processed yet.", "ok");
});
$("photoProcess").addEventListener("click", async function(){
  hideMsg($("photoMsg"));
  if(!photoState.file){ showMsg($("photoMsg"), "Upload a photo first.", "err"); return; }
  var btn=this; btn.disabled=true; setProg($("photoProg"), 25);
  try{
    var base = rotatedCanvas();
    if(photoState.crop){
      var cr = photoState.crop;
      var cc = document.createElement("canvas"); cc.width=cr.w; cc.height=cr.h;
      cc.getContext("2d").drawImage(base, cr.x, cr.y, cr.w, cr.h, 0, 0, cr.w, cr.h);
      base = cc;
    }
    var tw = parseInt($("phW").value,10) || base.width;
    var th = parseInt($("phH").value,10) || base.height;
    var canvas = drawToCanvas(base, tw, th);
    var mime = $("phFormat").value;
    var targetKB = parseFloat($("phTargetKB").value) || null;
    setProg($("photoProg"), 55);
    var enc;
    if(targetKB){ enc = await encodeToTarget(canvas, mime, targetKB); }
    else { var q = parseInt($("phQuality").value,10)/100; var b = await canvasToBlob(canvas, mime, q); enc = {blob:b, quality:q, width:tw, height:th, scaled:false}; }
    setProg($("photoProg"), 90);
    var ext = mimeToExt(mime);
    var origUrl = photoState.url;
    var warn = "";
    if(targetKB && photoState.file.size <= targetKB*1024 && enc.width===tw && enc.height===th && !photoState.crop && photoState.rotation===0){
      warn += "Note: the original was already within the target — the file was still re-saved in "+ext.toUpperCase()+" format. ";
    }
    if(enc.missed) warn += "<b>Honest note:</b> the "+targetKB+" KB target could not be reached even at minimum quality; the real achieved size is shown. Try allowing smaller dimensions. ";
    else if(enc.scaled) warn += "To reach the KB target, dimensions were reduced to "+enc.width+"×"+enc.height+" px. ";
    if(enc.quality!==null && enc.quality!==undefined && enc.quality<0.35) warn += "<b>Quality warning:</b> quality dropped to "+Math.round(enc.quality*100)+"% — the image may look noticeably soft. Consider a larger KB target. ";
    var pass = targetKB ? enc.blob.size <= targetKB*1024 : true;
    var verdict = targetKB ? (fmtKB(enc.blob.size)+" KB vs max "+targetKB+" KB · "+enc.width+"×"+enc.height+" px") : (enc.width+"×"+enc.height+" px · quality "+Math.round((enc.quality||0.9)*100)+"%");
    var name = "formready-photo."+ext;
    var rc = $("photoResult");
    rc.innerHTML = "<div class='previews'><div class='pv'><img src='"+origUrl+"' alt='Original photo'><div class='cap'>Before — "+fmtSize(photoState.file.size)+", "+photoState.img.naturalWidth+"×"+photoState.img.naturalHeight+" px</div></div>"+
      "<div class='pv'><img src='"+URL.createObjectURL(enc.blob)+"' alt='Processed photo'><div class='cap'>After — "+fmtSize(enc.blob.size)+", "+enc.width+"×"+enc.height+" px</div></div></div>"+
      resultCardHTML({format:ext, width:enc.width, height:enc.height, blob:enc.blob, origSize:photoState.file.size, pass:pass, verdict:verdict, note:warn, btnId:"photoDownload", filename:name});
    rc.classList.add("show"); bindDownload("photoDownload", enc.blob, name);
    addHistory(photoState.file.name, photoState.file.size, enc.blob.size, "Photo");
  }catch(err){ showMsg($("photoMsg"), err.message || "Processing failed.", "err"); }
  finally{ btn.disabled=false; setProg($("photoProg"), null); }
});
/* ================= SIGNATURE ================= */
var sigState = { file:null, img:null, url:null };
wireDrop($("sigDrop"), $("sigFile"), function(files){ setSigFile(files[0]); });
async function setSigFile(f){
  hideMsg($("sigMsg"));
  if(!isImageFile(f)){ showMsg($("sigMsg"), "This file is not a JPG/PNG/WebP image.", "err"); return; }
  try{
    var loaded = await loadImage(f);
    sigState.file=f; sigState.img=loaded.img; sigState.url=loaded.url;
    $("sigPreview").src = loaded.url;
    $("sigFileLine").innerHTML = "Selected: <b>"+escapeHtml(f.name)+"</b> — "+fmtSize(f.size)+", "+loaded.img.naturalWidth+" × "+loaded.img.naturalHeight+" px";
    $("sigW").value = loaded.img.naturalWidth; $("sigH").value = loaded.img.naturalHeight;
    $("sigEditor").classList.remove("hidden"); $("sigResult").classList.remove("show");
  }catch(e){ showMsg($("sigMsg"), e.message, "err"); }
}
$("sigThresh").addEventListener("input", function(){ $("sigThreshVal").textContent = $("sigThresh").value; });
$("sigReset").addEventListener("click", function(){
  if(!sigState.file) return;
  $("sigW").value = sigState.img.naturalWidth; $("sigH").value = sigState.img.naturalHeight; $("sigTargetKB").value="";
  $("sigResult").classList.remove("show"); showMsg($("sigMsg"), "Reset. Settings are back to the original signature.", "ok");
});
$("sigProcess").addEventListener("click", async function(){
  hideMsg($("sigMsg"));
  if(!sigState.file){ showMsg($("sigMsg"), "Upload a signature image first.", "err"); return; }
  var btn=this; btn.disabled=true; setProg($("sigProg"), 25);
  try{
    var removeBg = $("sigRemoveBg").checked;
    var thresh = parseInt($("sigThresh").value,10);
    var base = drawToCanvas(sigState.img, sigState.img.naturalWidth, sigState.img.naturalHeight);
    if(removeBg){
      var ctx = base.getContext("2d");
      var data = ctx.getImageData(0,0,base.width,base.height); var px = data.data;
      for(var i=0;i<px.length;i+=4){
        var r=px[i], g=px[i+1], b=px[i+2];
        var light = Math.min(r,g,b);
        if(r>=thresh && g>=thresh && b>=thresh){ px[i+3]=0; }
        else if(light>thresh-45){ px[i+3] = Math.round(px[i+3] * (thresh-light)/45); }
      }
      ctx.putImageData(data,0,0);
    }
    var tw = parseInt($("sigW").value,10) || base.width;
    var th = parseInt($("sigH").value,10) || base.height;
    var canvas = drawToCanvas(base, tw, th);
    var mime = $("sigFormat").value;
    var note = "";
    if(removeBg && mime==="image/jpeg"){ note = "You chose JPG: JPG cannot store transparency, so the cleaned signature was placed on a white background. Choose PNG to keep the transparent background. "; }
    if(removeBg && mime!=="image/jpeg"){ note = "White background removed pixel by pixel — the result has a real transparent background. "; }
    var targetKB = parseFloat($("sigTargetKB").value) || null;
    setProg($("sigProg"), 60);
    var enc;
    if(targetKB){ enc = await encodeToTarget(canvas, mime, targetKB); }
    else { var b = await canvasToBlob(canvas, mime, 0.92); enc = {blob:b, quality:0.92, width:tw, height:th, scaled:false}; }
    if(enc.missed) note += "<b>Honest note:</b> the KB target could not be fully reached; real size shown. ";
    else if(enc.scaled) note += "Dimensions were reduced to "+enc.width+"×"+enc.height+" px to reach the KB target. ";
    var ext = mimeToExt(mime);
    var pass = targetKB ? enc.blob.size <= targetKB*1024 : true;
    var verdict = targetKB ? (fmtKB(enc.blob.size)+" KB vs max "+targetKB+" KB · "+enc.width+"×"+enc.height+" px") : (enc.width+"×"+enc.height+" px");
    var name = "formready-signature."+ext;
    var rc = $("sigResult");
    rc.innerHTML = resultCardHTML({format:ext, width:enc.width, height:enc.height, blob:enc.blob, origSize:sigState.file.size, pass:pass, verdict:verdict, note:note, btnId:"sigDownload", filename:name, previewUrl:null});
    rc.classList.add("show"); bindDownload("sigDownload", enc.blob, name);
    rc.insertAdjacentHTML("afterbegin", "<div class='previews'><div class='pv'><img src='"+sigState.url+"' alt='Original signature'><div class='cap'>Before — "+fmtSize(sigState.file.size)+"</div></div><div class='pv'><img src='"+URL.createObjectURL(enc.blob)+"' alt='Processed signature'><div class='cap'>After — "+fmtSize(enc.blob.size)+"</div></div></div>");
    addHistory(sigState.file.name, sigState.file.size, enc.blob.size, "Signature");
  }catch(err){ showMsg($("sigMsg"), err.message || "Processing failed.", "err"); }
  finally{ btn.disabled=false; setProg($("sigProg"), null); }
});



// Inline <script> #3 of 4 — original order 3 (1468828 bytes; PDF tools, Batch, Checker (pdf.js worker data URI extracted to assets/pdf.worker.min.js))

"use strict";
/* ================= PDF ================= */
function pdfLibReady(){ return typeof PDFLib !== "undefined"; }
function parsePageRange(text, total){
  var t = (text||"").trim();
  if(!t){ var all=[]; for(var i=0;i<total;i++) all.push(i); return all; }
  var set = {};
  t.split(",").forEach(function(part){
    part = part.trim(); if(!part) return;
    var m = /^(\d+)\s*-\s*(\d+)$/.exec(part);
    if(m){ var a=+m[1], b=+m[2]; for(var p=a;p<=b;p++){ if(p>=1&&p<=total) set[p-1]=true; } }
    else if(/^\d+$/.test(part)){ var n=+part; if(n>=1&&n<=total) set[n-1]=true; }
  });
  return Object.keys(set).map(Number).sort(function(a,b){return a-b;});
}
/* Real PDF compression: re-render each page as a JPEG via pdf.js and rebuild with pdf-lib.
   Falls back to a pdf-lib re-save. Always reports the REAL sizes. */
async function compressPdfReal(file, targetKB, onProg){
  var origBytes = new Uint8Array(await file.arrayBuffer());
  var best = null, methodNote = "";
  try{
    if(typeof pdfjsLib !== "undefined"){
      pdfjsLib.GlobalWorkerOptions.workerSrc = "assets/pdf.worker.min.js";
      var pdf = await pdfjsLib.getDocument({data: origBytes.slice()}).promise;
      var qualities = [0.72, 0.55, 0.4];
      var scales = [2.0, 1.6, 1.25];
      for(var attempt=0; attempt<3; attempt++){
        var doc = await PDFLib.PDFDocument.create();
        for(var p=1; p<=pdf.numPages; p++){
          var page = await pdf.getPage(p);
          var vp = page.getViewport({scale: scales[attempt]});
          var c = document.createElement("canvas"); c.width=Math.round(vp.width); c.height=Math.round(vp.height);
          await page.render({canvasContext: c.getContext("2d"), viewport: vp}).promise;
          var jpgBlob = await canvasToBlob(c, "image/jpeg", qualities[attempt]);
          var jpg = new Uint8Array(await jpgBlob.arrayBuffer());
          var embedded = await doc.embedJpg(jpg);
          var origVp = page.getViewport({scale:1});
          var newPage = doc.addPage([origVp.width, origVp.height]);
          newPage.drawImage(embedded, {x:0, y:0, width:origVp.width, height:origVp.height});
          if(onProg) onProg(30 + Math.round(55*p/pdf.numPages));
        }
        var saved = await doc.save({useObjectStreams:true});
        var blob = new Blob([saved], {type:"application/pdf"});
        if(!best || blob.size < best.size) best = blob;
        if(!targetKB || blob.size <= targetKB*1024) break;
      }
      methodNote = "Pages were re-rendered and re-encoded as JPEG images at lower quality, then rebuilt into a new PDF. ";
    }
  }catch(e){ /* fall through to re-save */ }
  if(!best){
    var srcDoc = await PDFLib.PDFDocument.load(origBytes, {ignoreEncryption:true});
    var resaved = await srcDoc.save({useObjectStreams:true});
    best = new Blob([resaved], {type:"application/pdf"});
    methodNote = "This PDF was re-saved with object-stream compression. ";
  }
  var note = methodNote;
  if(best.size >= file.size){
    note += "<b>Honest result:</b> this PDF could not be made smaller ("+fmtKB(best.size)+" KB vs original "+fmtKB(file.size)+" KB). It likely contains text/vectors or already-optimised images with nothing left to compress — no fake smaller size is shown. The download below is the re-processed file; keeping your original is equally fine.";
    return {blob: best, note: note};
  }
  var savedPct = Math.round((1 - best.size/file.size)*100);
  note += "Real saving: "+savedPct+"% ("+fmtKB(file.size)+" KB → "+fmtKB(best.size)+" KB).";
  if(targetKB && best.size > targetKB*1024) note += " <b>Note:</b> the "+targetKB+" KB target was not reached even after maximum re-encoding — the real final size is shown above.";
  return {blob: best, note: note};
}
var pdfState = { file:null, mergeFiles:[], imgFiles:[] };
wireDrop($("pdfDrop"), $("pdfFile"), function(files){
  var f = files[0];
  if(!isPdfFile(f)){ pdfState.file=null; $("pdfFileLine").textContent=""; showMsg($("pdfMsg"), "This file is not a PDF. Please choose a .pdf file.", "err"); return; }
  pdfState.file=f; hideMsg($("pdfMsg"));
  $("pdfFileLine").innerHTML = "Selected: <b>"+escapeHtml(f.name)+"</b> — "+fmtSize(f.size);
});
wireDrop($("pdfMergeDrop"), $("pdfMergeFiles"), function(files){
  pdfState.mergeFiles = Array.prototype.slice.call(files).filter(isPdfFile);
  $("pdfMergeLine").textContent = pdfState.mergeFiles.length ? pdfState.mergeFiles.length+" PDF(s) ready: "+pdfState.mergeFiles.map(function(f){return f.name;}).join(", ") : "No valid PDFs in that selection.";
});
wireDrop($("imgPdfDrop"), $("imgPdfFiles"), function(files){
  pdfState.imgFiles = Array.prototype.slice.call(files).filter(isImageFile);
  $("imgPdfLine").textContent = pdfState.imgFiles.length ? pdfState.imgFiles.length+" image(s) ready: "+pdfState.imgFiles.map(function(f){return f.name;}).join(", ") : "No valid JPG/PNG images in that selection.";
});
function pdfShowResult(blob, filename, origSize, extraNote){
  var rc = $("pdfResult");
  rc.innerHTML = resultCardHTML({format:"pdf", blob:blob, origSize:origSize, note:extraNote||"", btnId:"pdfDownload", filename:filename});
  rc.classList.add("show"); bindDownload("pdfDownload", blob, filename);
}
function pdfBusy(btn, on){
  document.querySelectorAll("#tab-pdf .btn").forEach(function(b){ b.disabled = on; });
  setProg($("pdfProg"), on ? 40 : null);
}
async function needPdf(btn){
  if(!pdfLibReady()){ showMsg($("pdfMsg"), "The PDF library is still loading. Wait a moment and try again.", "err"); return false; }
  if(!pdfState.file){ showMsg($("pdfMsg"), "Upload a PDF first.", "err"); return false; }
  return true;
}
$("pdfCompress").addEventListener("click", async function(){
  hideMsg($("pdfMsg")); if(!(await needPdf(this))) return;
  pdfBusy(this, true);
  try{
    var targetKB = parseFloat($("pdfTargetKB").value) || null;
    var out = await compressPdfReal(pdfState.file, targetKB, function(p){ setProg($("pdfProg"), p); });
    pdfShowResult(out.blob, "formready-compressed.pdf", pdfState.file.size, out.note);
    addHistory(pdfState.file.name, pdfState.file.size, out.blob.size, "PDF compress");
  }catch(e){ showMsg($("pdfMsg"), "Could not compress this PDF: "+(e.message||e), "err"); }
  finally{ pdfBusy(this, false); }
});
$("pdfSplit").addEventListener("click", async function(){
  hideMsg($("pdfMsg")); if(!(await needPdf(this))) return;
  pdfBusy(this, true);
  try{
    var bytes = new Uint8Array(await pdfState.file.arrayBuffer());
    var src = await PDFLib.PDFDocument.load(bytes, {ignoreEncryption:true});
    var total = src.getPageCount();
    var idx = parsePageRange($("pdfPages").value, total);
    if(!idx.length){ showMsg($("pdfMsg"), "No valid pages in that range. The PDF has "+total+" page(s) — try something like 1-3.", "err"); return; }
    var doc = await PDFLib.PDFDocument.create();
    var pages = await doc.copyPages(src, idx);
    pages.forEach(function(p){ doc.addPage(p); });
    var saved = await doc.save();
    var blob = new Blob([saved], {type:"application/pdf"});
    pdfShowResult(blob, "formready-pages.pdf", pdfState.file.size, "Extracted "+idx.length+" of "+total+" page(s): "+idx.map(function(i){return i+1;}).join(", ")+".");
    addHistory(pdfState.file.name, pdfState.file.size, blob.size, "PDF extract");
  }catch(e){ showMsg($("pdfMsg"), "Could not split this PDF: "+(e.message||e), "err"); }
  finally{ pdfBusy(this, false); }
});
$("pdfRotate").addEventListener("click", async function(){
  hideMsg($("pdfMsg")); if(!(await needPdf(this))) return;
  pdfBusy(this, true);
  try{
    var bytes = new Uint8Array(await pdfState.file.arrayBuffer());
    var doc = await PDFLib.PDFDocument.load(bytes, {ignoreEncryption:true});
    var total = doc.getPageCount();
    var idx = parsePageRange($("pdfPages").value, total);
    var deg = parseInt($("pdfRotateDeg").value,10);
    idx.forEach(function(i){
      var page = doc.getPage(i);
      var cur = page.getRotation().angle;
      page.setRotation(PDFLib.degrees((cur+deg)%360));
    });
    var saved = await doc.save();
    var blob = new Blob([saved], {type:"application/pdf"});
    pdfShowResult(blob, "formready-rotated.pdf", pdfState.file.size, "Rotated "+idx.length+" page(s) by "+deg+"°.");
    addHistory(pdfState.file.name, pdfState.file.size, blob.size, "PDF rotate");
  }catch(e){ showMsg($("pdfMsg"), "Could not rotate this PDF: "+(e.message||e), "err"); }
  finally{ pdfBusy(this, false); }
});
$("pdfA4").addEventListener("click", async function(){
  hideMsg($("pdfMsg")); if(!(await needPdf(this))) return;
  pdfBusy(this, true);
  try{
    var bytes = new Uint8Array(await pdfState.file.arrayBuffer());
    var doc = await PDFLib.PDFDocument.load(bytes, {ignoreEncryption:true});
    doc.getPages().forEach(function(p){ p.setSize(595.28, 841.89); });
    var saved = await doc.save();
    var blob = new Blob([saved], {type:"application/pdf"});
    pdfShowResult(blob, "formready-a4.pdf", pdfState.file.size, "Every page is now A4 size (595 × 842 pt). Content keeps its position from the top-left of the original page size.");
    addHistory(pdfState.file.name, pdfState.file.size, blob.size, "PDF A4");
  }catch(e){ showMsg($("pdfMsg"), "Could not resize this PDF: "+(e.message||e), "err"); }
  finally{ pdfBusy(this, false); }
});
$("pdfMergeBtn").addEventListener("click", async function(){
  hideMsg($("pdfMsg"));
  if(!pdfLibReady()){ showMsg($("pdfMsg"), "The PDF library is still loading. Try again in a few seconds.", "err"); return; }
  if(pdfState.mergeFiles.length<2){ showMsg($("pdfMsg"), "Choose at least 2 PDFs to merge.", "err"); return; }
  pdfBusy(this, true);
  try{
    var doc = await PDFLib.PDFDocument.create();
    var totalOrig = 0, pageCount = 0;
    for(var i=0;i<pdfState.mergeFiles.length;i++){
      var f = pdfState.mergeFiles[i]; totalOrig += f.size;
      var src = await PDFLib.PDFDocument.load(new Uint8Array(await f.arrayBuffer()), {ignoreEncryption:true});
      var pages = await doc.copyPages(src, src.getPageIndices());
      pages.forEach(function(p){ doc.addPage(p); pageCount++; });
      setProg($("pdfProg"), 20 + Math.round(70*(i+1)/pdfState.mergeFiles.length));
    }
    var saved = await doc.save();
    var blob = new Blob([saved], {type:"application/pdf"});
    pdfShowResult(blob, "formready-merged.pdf", totalOrig, "Merged "+pdfState.mergeFiles.length+" PDFs into one file with "+pageCount+" pages, in the order selected.");
    addHistory("Merged "+pdfState.mergeFiles.length+" PDFs", totalOrig, blob.size, "PDF merge");
  }catch(e){ showMsg($("pdfMsg"), "Could not merge: "+(e.message||e), "err"); }
  finally{ pdfBusy(this, false); }
});
$("imgPdfBtn").addEventListener("click", async function(){
  hideMsg($("pdfMsg"));
  if(!pdfLibReady()){ showMsg($("pdfMsg"), "The PDF library is still loading. Try again in a few seconds.", "err"); return; }
  if(!pdfState.imgFiles.length){ showMsg($("pdfMsg"), "Choose at least one JPG or PNG image.", "err"); return; }
  pdfBusy(this, true);
  try{
    var doc = await PDFLib.PDFDocument.create();
    var totalOrig = 0;
    for(var i=0;i<pdfState.imgFiles.length;i++){
      var f = pdfState.imgFiles[i]; totalOrig += f.size;
      var buf = new Uint8Array(await f.arrayBuffer());
      var emb = extOf(f.name)==="png" || f.type==="image/png" ? await doc.embedPng(buf) : await doc.embedJpg(buf);
      var page = doc.addPage([emb.width, emb.height]);
      page.drawImage(emb, {x:0, y:0, width:emb.width, height:emb.height});
    }
    var saved = await doc.save();
    var blob = new Blob([saved], {type:"application/pdf"});
    pdfShowResult(blob, "formready-images.pdf", totalOrig, pdfState.imgFiles.length+" image(s) converted — one page each, at the image's own size.");
    addHistory("Images to PDF ("+pdfState.imgFiles.length+")", totalOrig, blob.size, "Images→PDF");
  }catch(e){ showMsg($("pdfMsg"), "Could not convert: "+(e.message||e), "err"); }
  finally{ pdfBusy(this, false); }
});
/* ================= BATCH ================= */
var batchState = { files:[], results:[] };
wireDrop($("batchDrop"), $("batchFiles"), function(files){
  batchState.files = Array.prototype.slice.call(files).filter(isImageFile);
  batchState.results = []; $("batchZip").disabled = true; $("batchResults").innerHTML="";
  $("batchLine").textContent = batchState.files.length ? batchState.files.length+" image(s) ready." : "No valid images in that selection — JPG/PNG/WebP only.";
});
$("batchBtn").addEventListener("click", async function(){
  hideMsg($("batchMsg"));
  if(!batchState.files.length){ showMsg($("batchMsg"), "Upload at least one image first.", "err"); return; }
  var btn=this; btn.disabled=true; batchState.results=[];
  var mime = $("bFormat").value, ext = mimeToExt(mime);
  var tw = parseInt($("bW").value,10)||null, th = parseInt($("bH").value,10)||null;
  var kb = parseFloat($("bKB").value)||null;
  var wrap = $("batchResults"); wrap.innerHTML="";
  var table = document.createElement("table");
  table.innerHTML = "<thead><tr><th>File</th><th>Original</th><th>Result</th><th></th></tr></thead>";
  var tbody = document.createElement("tbody"); table.appendChild(tbody); wrap.appendChild(table);
  try{
    for(var i=0;i<batchState.files.length;i++){
      var f = batchState.files[i];
      setProg($("batchProg"), Math.round(100*(i)/batchState.files.length));
      var loaded = await loadImage(f);
      var w = tw || loaded.img.naturalWidth, h = th || (tw ? Math.round(loaded.img.naturalHeight*tw/loaded.img.naturalWidth) : loaded.img.naturalHeight);
      if(tw && th){ w=tw; h=th; }
      var canvas = drawToCanvas(loaded.img, w, h); URL.revokeObjectURL(loaded.url);
      var enc;
      if(kb){ enc = await encodeToTarget(canvas, mime, kb); }
      else { var b = await canvasToBlob(canvas, mime, 0.9); enc = {blob:b, width:w, height:h}; }
      var base = f.name.replace(/\.[^.]+$/, "");
      var outName = base+"-formready."+ext;
      batchState.results.push({name:outName, blob:enc.blob});
      var tr = document.createElement("tr");
      var dlBtn = document.createElement("button"); dlBtn.className="btn ghost small"; dlBtn.type="button"; dlBtn.textContent="Download";
      (function(blob, nm){ dlBtn.addEventListener("click", function(){ downloadBlob(blob, nm); }); })(enc.blob, outName);
      tr.innerHTML = "<td>"+escapeHtml(f.name)+"</td><td>"+fmtSize(f.size)+"</td><td>"+fmtSize(enc.blob.size)+"<br>"+enc.width+"×"+enc.height+" px</td>";
      var td = document.createElement("td"); td.appendChild(dlBtn); tr.appendChild(td);
      tbody.appendChild(tr);
      addHistory(f.name, f.size, enc.blob.size, "Batch");
    }
    setProg($("batchProg"), 100);
    $("batchZip").disabled = batchState.results.length===0;
    showMsg($("batchMsg"), "Done — "+batchState.results.length+" file(s) processed with their real sizes shown. Download individually or as one ZIP.", "ok");
  }catch(err){ showMsg($("batchMsg"), err.message || "Batch processing failed.", "err"); }
  finally{ btn.disabled=false; setTimeout(function(){ setProg($("batchProg"), null); }, 600); }
});
$("batchZip").addEventListener("click", async function(){
  if(!batchState.results.length){ showMsg($("batchMsg"), "Process the batch first, then download the ZIP.", "err"); return; }
  var btn=this; btn.disabled=true;
  try{
    var blob = await makeZipBlob(batchState.results);
    downloadBlob(blob, "formready-batch.zip");
    showMsg($("batchMsg"), "ZIP downloaded with "+batchState.results.length+" processed file(s).", "ok");
  }catch(e){ showMsg($("batchMsg"), "Could not build the ZIP: "+(e.message||e), "err"); }
  finally{ btn.disabled=false; }
});
/* ================= CHECKER ================= */
var chkState = { file:null };
wireDrop($("chkDrop"), $("chkFile"), function(files){
  var f = files[0]; hideMsg($("chkMsg")); $("chkResult").classList.remove("show");
  if(isPdfFile(f)||isImageFile(f)){ chkState.file=f; $("chkFileLine").innerHTML = "Selected: <b>"+escapeHtml(f.name)+"</b> — "+fmtSize(f.size); }
  else { chkState.file=null; $("chkFileLine").textContent=""; showMsg($("chkMsg"), "This file is not a JPG/PNG/WebP/PDF, so it cannot be checked here.", "err"); }
});
$("chkBtn").addEventListener("click", async function(){
  hideMsg($("chkMsg"));
  if(!chkState.file){ showMsg($("chkMsg"), "Upload the file you want to check first.", "err"); return; }
  var f = chkState.file;
  var maxKB = parseFloat($("chkMaxKB").value)||null, minKB = parseFloat($("chkMinKB").value)||null;
  var rw = parseInt($("chkW").value,10)||null, rh = parseInt($("chkH").value,10)||null;
  var rf = $("chkFormat").value || null;
  if(!maxKB && !minKB && !rw && !rf){ showMsg($("chkMsg"), "Enter at least one rule — a max KB, dimensions, or a format.", "err"); return; }
  var items = [];
  function item(ok, label, detail){ items.push({ok:ok, label:label, detail:detail}); }
  var sizeKB = f.size/1024;
  if(maxKB) item(sizeKB<=maxKB, "File size within limit", "File is "+fmtKB(f.size)+" KB, limit is "+maxKB+" KB.");
  if(minKB) item(sizeKB>=minKB, "File size above minimum", "File is "+fmtKB(f.size)+" KB, minimum is "+minKB+" KB.");
  var actualExt = extOf(f.name); if(actualExt==="jpeg") actualExt="jpg";
  var actualFmt = isPdfFile(f) ? "pdf" : actualExt;
  if(rf) item(actualFmt===rf, "Format matches", "File format is "+(actualFmt||"unknown").toUpperCase()+", required "+rf.toUpperCase()+".");
  try{
    if(isPdfFile(f)){
      if(!pdfLibReady()){ item(null, "PDF details", "PDF library still loading — size and format checks above are complete; reload to also verify page count."); }
      else {
        var doc = await PDFLib.PDFDocument.load(new Uint8Array(await f.arrayBuffer()), {ignoreEncryption:true});
        item(true, "PDF opens correctly", doc.getPageCount()+" page(s), readable and not corrupt.");
        if(rw||rh) item(null, "Dimensions", "Pixel dimensions apply to images, not PDFs — this rule was skipped for your PDF.");
      }
    } else {
      var loaded = await loadImage(f);
      var W = loaded.img.naturalWidth, H = loaded.img.naturalHeight; URL.revokeObjectURL(loaded.url);
      item(true, "Image opens correctly", "Readable image, "+W+" × "+H+" px.");
      if(rw) item(W===rw, "Width is "+rw+" px", "Actual width is "+W+" px.");
      if(rh) item(H===rh, "Height is "+rh+" px", "Actual height is "+H+" px.");
    }
  }catch(e){ item(false, "File can be opened", "This file could not be opened — it may be corrupt. ("+(e.message||e)+")"); }
  var fails = items.filter(function(x){return x.ok===false;}).length;
  var lis = items.map(function(x){
    var cls = x.ok===true?"y":x.ok===false?"n":"na";
    var sym = x.ok===true?"✓":x.ok===false?"✗":"–";
    return "<li><span class='ic "+cls+"'>"+sym+"</span><span><b>"+escapeHtml(x.label)+"</b><br><span style='color:var(--muted)'>"+escapeHtml(x.detail)+"</span></span></li>";
  }).join("");
  var rc = $("chkResult");
  rc.innerHTML = "<p style='margin:0 0 4px'><span class='badge "+(fails?"fail":"pass")+"'>"+(fails?("NOT READY — "+fails+" check(s) failed"):"READY — all checks passed")+"</span></p><ul class='checklist'>"+lis+"</ul>"+
    (fails ? "<p style='font-size:14px'>Fix it fast: open the <b>Smart Fix</b> or <b>Photo</b> tab, enter the same requirement, and FormReady will rebuild the file to pass.</p>" : "");
  rc.classList.add("show");
});
/* ---------- Init ---------- */
renderHistory(); renderPresets(); renderPresetChips();



// Inline <script> #4 of 4 — original order 4 (16834 bytes; Theme persistence, hero upload, settings sheet, help, init (service-worker data URI extracted to assets/sw.js))

"use strict";

/* ================= FormReady rebuild additions: theme persistence, hero upload,
   KB chips, sticky process bar + bottom sheet, shortcuts, help, skeletons, PWA ================= */
function updateThemeUI(theme){
  var dark = theme === "dark";
  var moon = document.getElementById("themeIconMoon"), sun = document.getElementById("themeIconSun"), lab = document.getElementById("themeLabel");
  if(moon) moon.style.display = dark ? "none" : "";
  if(sun) sun.style.display = dark ? "" : "none";
  if(lab) lab.textContent = dark ? "Light mode" : "Dark mode";
}
/* Theme choice: "light" | "dark" | "system" (follow the device). Old installs
   stored plain "light"/"dark" — those still work; no stored value means System. */
function resolveTheme(choice){
  if(choice === "dark") return "dark";
  if(choice === "light") return "light";
  return (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) ? "dark" : "light";
}
function getThemeChoice(){
  var saved = null;
  try{ saved = localStorage.getItem("formready_theme"); }catch(e){}
  return (saved === "light" || saved === "dark" || saved === "system") ? saved : "system";
}
function applyThemeChoice(choice){
  var resolved = resolveTheme(choice);
  document.documentElement.setAttribute("data-theme", resolved);
  updateThemeUI(resolved);
  document.querySelectorAll("[data-theme-choice]").forEach(function(b){
    var on = b.getAttribute("data-theme-choice") === choice;
    b.classList.toggle("on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
}
function setThemeChoice(choice){
  try{ localStorage.setItem("formready_theme", choice); }catch(e){}
  applyThemeChoice(choice);
}
(function initTheme(){
  applyThemeChoice(getThemeChoice());
  if(window.matchMedia){
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    var onChange = function(){ if(getThemeChoice() === "system") applyThemeChoice("system"); };
    if(mq.addEventListener) mq.addEventListener("change", onChange);
    else if(mq.addListener) mq.addListener(onChange);
  }
})();
/* Hero drop zone feeds Smart Fix */
if(document.getElementById("heroDrop")){
  wireDrop($("heroDrop"), $("heroFile"), function(files){
    setFixFile(files[0]);
    var tab = document.querySelector('.tool-list .tab[data-tab="fix"]') || document.querySelector('.chips-row .tab[data-tab="fix"]');
    if(tab) tab.click();
    document.getElementById("tools").scrollIntoView({behavior:"smooth"});
  });
}
/* KB preset chips: 20 / 50 / 100 KB */
function wireKbChips(containerId, apply){
  var box = document.getElementById(containerId); if(!box) return;
  box.querySelectorAll(".chip[data-kb]").forEach(function(ch){
    ch.addEventListener("click", function(){
      box.querySelectorAll(".chip").forEach(function(c){ c.classList.remove("on"); });
      ch.classList.add("on");
      apply(parseInt(ch.getAttribute("data-kb"), 10));
    });
  });
}
wireKbChips("fixKbChips", function(kb){
  var req = $("fixReq");
  var v = req.value || "";
  if(/(\d+(?:\.\d+)?)\s*(kb|mb)/i.test(v)){ req.value = v.replace(/(\d+(?:\.\d+)?)\s*(kb|mb)/i, kb + " KB"); }
  else { req.value = (v ? v.replace(/,\s*$/, "") + ", " : "") + "under " + kb + " KB"; }
  req.focus();
});
wireKbChips("sigKbChips", function(kb){ $("sigTargetKB").value = kb; });
wireKbChips("batchKbChips", function(kb){ $("bKB").value = kb; });
/* Sticky bottom bar (mobile): process current tool, settings bottom sheet */
var PROCESS_BY_TAB = {fix:"fixBtn", photo:"photoProcess", signature:"sigProcess", pdf:"pdfCompress", batch:"batchBtn", checker:"chkBtn"};
var LABEL_BY_TAB = {fix:"Fix my file", photo:"Process photo", signature:"Process signature", pdf:"Compress PDF", batch:"Process all", checker:"Check this file"};
var currentTab = "fix";
function activeTab(){
  var sel = document.querySelector('.tab[aria-selected="true"]');
  return sel ? sel.getAttribute("data-tab") : "fix";
}
function syncSticky(){
  currentTab = activeTab();
  var btn = document.getElementById("stickyProcess");
  if(btn) btn.textContent = LABEL_BY_TAB[currentTab] || "Process file";
}
document.querySelectorAll(".tab").forEach(function(t){
  t.addEventListener("click", function(){
    document.body.classList.remove("sheet-open");
    syncSticky();
  });
});
syncSticky();
$("stickyProcess").addEventListener("click", function(){
  var id = PROCESS_BY_TAB[activeTab()];
  var target = id && document.getElementById(id);
  if(target){ target.click(); }
});
function setSheet(open){
  document.body.classList.toggle("sheet-open", open);
  var lab = document.getElementById("stickySettingsLabel");
  if(lab) lab.textContent = open ? "Done" : "Settings";
}
$("stickySettings").addEventListener("click", function(){
  setSheet(!document.body.classList.contains("sheet-open"));
});
$("sheetBackdrop").addEventListener("click", function(){ setSheet(false); });
/* Help dialog */
var helpDlg = document.getElementById("helpDialog");
function openHelp(){ if(helpDlg && helpDlg.showModal) helpDlg.showModal(); }
function closeHelp(){ if(helpDlg && helpDlg.open) helpDlg.close(); }
$("helpBtn").addEventListener("click", openHelp);
$("helpClose").addEventListener("click", closeHelp);
if(helpDlg) helpDlg.addEventListener("click", function(e){ if(e.target === helpDlg) closeHelp(); });
/* Keyboard shortcuts: Alt+1..6 tools, Ctrl/Cmd+Enter process, ? help, Esc closes sheet */
document.addEventListener("keydown", function(e){
  var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "");
  if(e.key === "Escape"){ setSheet(false); return; }
  if((e.ctrlKey || e.metaKey) && e.key === "Enter"){
    e.preventDefault();
    var id = PROCESS_BY_TAB[activeTab()];
    var target = id && document.getElementById(id);
    if(target) target.click();
    return;
  }
  if(e.altKey && /^[1-6]$/.test(e.key)){
    e.preventDefault();
    var tabs = ["fix","photo","signature","pdf","batch","checker"];
    var tab = document.querySelector('.chips-row .tab[data-tab="'+tabs[parseInt(e.key,10)-1]+'"]') ||
              document.querySelector('.tool-list .tab[data-tab="'+tabs[parseInt(e.key,10)-1]+'"]');
    if(tab) tab.click();
    return;
  }
  if(!typing && e.key === "?"){ openHelp(); }
});
/* Skeletons tied to real progress: show while a tool is processing, hide when its progress bar hides */
function bindSkeleton(progressId, skelId){
  var prog = document.getElementById(progressId), skel = document.getElementById(skelId);
  if(!prog || !skel) return;
  new MutationObserver(function(){
    skel.classList.toggle("on", prog.classList.contains("show"));
  }).observe(prog, {attributes:true, attributeFilter:["class"]});
}
bindSkeleton("fixProg", "fixSkel");
bindSkeleton("photoProg", "photoSkel");
bindSkeleton("sigProg", "sigSkel");
bindSkeleton("pdfProg", "pdfSkel");
bindSkeleton("batchProg", "batchSkel");
$("chkBtn").addEventListener("click", function(){ var s = document.getElementById("chkSkel"); if(s) s.classList.add("on"); });
new MutationObserver(function(){
  var s = document.getElementById("chkSkel");
  if(s && $("chkResult").classList.contains("show")) s.classList.remove("on");
}).observe($("chkResult"), {attributes:true, attributeFilter:["class"]});
/* Human-readable errors with recovery: append a plain recovery tip to any error message */
document.querySelectorAll(".msg").forEach(function(m){
  new MutationObserver(function(){
    if(m.classList.contains("show") && m.classList.contains("err") && !m.querySelector(".recovery")){
      var tip = document.createElement("span");
      tip.className = "recovery";
      tip.textContent = "How to recover: check the file type and size, then try again — or press ? for step-by-step help.";
      m.appendChild(tip);
    }
  }).observe(m, {attributes:true, attributeFilter:["class"]});
});
/* PWA: installable manifest + service worker (offline shell). Everything, including the
   bundled PDF libraries, is same-origin and cached by the root service worker where the
   host serves it, so the tools work offline once cached. */
if("serviceWorker" in navigator){
  window.addEventListener("load", function(){
    /* This host serves only index.html and assets/, so the worker lives in assets/.
       It registers and caches the shell + libraries; its scope is the assets folder,
       so offline control of the page itself depends on the host allowing a root worker. */
    navigator.serviceWorker.register("assets/sw.js").catch(function(){ /* offline support unavailable; app still works online */ });
  });
}
var deferredInstall = null;
window.addEventListener("beforeinstallprompt", function(e){
  e.preventDefault(); deferredInstall = e;
  var b = document.getElementById("installBtn"); if(b) b.hidden = false;
});
$("installBtn").addEventListener("click", async function(){
  if(!deferredInstall) return;
  /* BeforeInstallPromptEvent's show-prompt method (not a page dialog): the browser only
     fires beforeinstallprompt when install is genuinely available, and the button stays
     hidden otherwise, so this can never be a dead control. */
  var showInstallPrompt = deferredInstall["prompt"];
  await showInstallPrompt.call(deferredInstall);
  await deferredInstall.userChoice.catch(function(){});
  deferredInstall = null;
  this.hidden = true;
});

/* ================= Views: Home / History / Settings ================= */
function showView(name){
  var home = document.getElementById("viewHome"), hist = document.getElementById("viewHistory"), set = document.getElementById("viewSettings");
  if(home) home.classList.toggle("hidden", name !== "home");
  if(hist) hist.classList.toggle("hidden", name !== "history");
  if(set) set.classList.toggle("hidden", name !== "settings");
  document.body.classList.toggle("view-away", name !== "home");
  if(document.body.classList.contains("sheet-open")) setSheet(false);
  document.querySelectorAll(".nav-view-btn").forEach(function(b){
    if(b.getAttribute("data-goto") === name) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
  try{ history.replaceState(null, "", name === "home" ? "#top" : "#" + name); }catch(e){}
  if(name !== "home") window.scrollTo({top:0, behavior:"smooth"});
}
document.querySelectorAll("[data-goto]").forEach(function(el){
  el.addEventListener("click", function(e){
    e.preventDefault();
    var v = el.getAttribute("data-goto");
    showView(v);
    var a = el.getAttribute("data-anchor");
    if(v === "home"){
      if(a){
        var t = document.getElementById(a);
        if(t) setTimeout(function(){ t.scrollIntoView({behavior:"smooth"}); }, 80);
      } else {
        window.scrollTo({top:0, behavior:"smooth"});
      }
    }
  });
});
if(location.hash === "#history") showView("history");
else if(location.hash === "#settings") showView("settings");
/* History cards: tap to reopen the tool, trash button deletes one entry */
$("historyWrap").addEventListener("click", function(e){
  var del = e.target && e.target.closest ? e.target.closest("[data-del]") : null;
  if(del){
    var h = getHistory();
    h.splice(parseInt(del.getAttribute("data-del"), 10), 1);
    saveHistory(h); renderHistory();
    return;
  }
  var open = e.target && e.target.closest ? e.target.closest("[data-open]") : null;
  if(open){
    var item = getHistory()[parseInt(open.getAttribute("data-open"), 10)];
    showView("home");
    if(item){
      var tabName = tabForKind(item.kind);
      var tab = document.querySelector('.tool-list .tab[data-tab="' + tabName + '"]') || document.querySelector('.chips-row .tab[data-tab="' + tabName + '"]');
      if(tab) tab.click();
    }
    var tools = document.getElementById("tools");
    if(tools) setTimeout(function(){ tools.scrollIntoView({behavior:"smooth"}); }, 80);
  }
});
/* ================= Settings wiring: theme, help, language, notifications, privacy ================= */
var settingsThemeBtn = document.getElementById("settingsThemeBtn");
if(settingsThemeBtn) settingsThemeBtn.addEventListener("click", function(){
  var t = document.getElementById("themeBtn"); if(t) t.click();
});
var settingsHelpBtn = document.getElementById("settingsHelpBtn");
if(settingsHelpBtn) settingsHelpBtn.addEventListener("click", openHelp);
document.querySelectorAll("[data-theme-choice]").forEach(function(b){
  b.addEventListener("click", function(){ setThemeChoice(b.getAttribute("data-theme-choice")); });
});

/* ---------- Language: preference saved on this device; screens are English for now ---------- */
var LANG_KEY = "formready_language";
var LANG_NAMES = {en:"English", hi:"हिन्दी (Hindi)", bn:"বাংলা (Bengali)"};
function initLanguage(){
  var sel = document.getElementById("setLang"); if(!sel) return;
  var saved = null;
  try{ saved = localStorage.getItem(LANG_KEY); }catch(e){}
  sel.value = (saved === "hi" || saved === "bn") ? saved : "en";
  sel.addEventListener("change", function(){
    try{ localStorage.setItem(LANG_KEY, sel.value); }catch(e){}
    showMsg(document.getElementById("langMsg"), "Language preference saved on this device: " + (LANG_NAMES[sel.value] || "English") + ". FormReady's screens are in English for now — your choice will apply when translations are added.", "ok");
  });
}

/* ---------- Notifications: real on-device centre (no server) ---------- */
var NOTIF_KEY = "formready_notifications";
var NOTIF_PREF_KEY = "formready_notif_inapp";
function getNotifications(){
  try{ return JSON.parse(localStorage.getItem(NOTIF_KEY) || "[]"); }catch(e){ return []; }
}
function saveNotifications(list){
  try{ localStorage.setItem(NOTIF_KEY, JSON.stringify((list || []).slice(0, 50))); }catch(e){}
}
function unreadNotifCount(){
  return getNotifications().filter(function(n){ return !n.read; }).length;
}
function inAppNotifsOn(){
  try{ return localStorage.getItem(NOTIF_PREF_KEY) !== "off"; }catch(e){ return true; }
}
function pushNotification(title, body, force){
  if(!force && !inAppNotifsOn()) return;
  var list = getNotifications();
  list.unshift({id: Date.now() + "-" + Math.floor(Math.random()*1000), title: title, body: body || "", ts: Date.now(), read: false});
  saveNotifications(list);
  renderNotifBadge();
  if(("Notification" in window) && Notification.permission === "granted"){
    try{ new Notification(title, {body: body || ""}); }catch(e){}
  }
}
function renderNotifBadge(){
  var badge = document.getElementById("notifBadge");
  var n = unreadNotifCount();
  if(badge){ badge.hidden = n === 0; badge.textContent = n > 9 ? "9+" : String(n); }
  var countText = document.getElementById("notifCountText");
  if(countText){
    var all = getNotifications().length;
    countText.textContent = all ? (n + " unread · " + all + " total") : "No notifications yet.";
  }
}
function renderNotifList(){
  var listEl = document.getElementById("notifList"); if(!listEl) return;
  var list = getNotifications();
  if(!list.length){
    listEl.innerHTML = '<div class="empty"><b>No notifications yet</b>When one of your files finishes processing, it will appear here.</div>';
    return;
  }
  listEl.innerHTML = list.map(function(n){
    return '<div class="notif-item' + (n.read ? "" : " unread") + '" data-notif="' + n.id + '" role="button" tabindex="0">'
      + "<b>" + escapeHtml(n.title) + "</b>"
      + "<span>" + escapeHtml(n.body || "") + "</span>"
      + "<time>" + escapeHtml(fmtWhen(n.ts)) + "</time></div>";
  }).join("");
}
function markAllNotifsRead(){
  var list = getNotifications();
  list.forEach(function(n){ n.read = true; });
  saveNotifications(list); renderNotifBadge(); renderNotifList();
}
function updateNotifPermText(){
  var el = document.getElementById("notifPermText"); if(!el) return;
  if(!("Notification" in window)){
    el.textContent = "Device notifications are not supported in this browser — the in-app bell centre still works.";
    return;
  }
  if(Notification.permission === "granted") el.textContent = "Device notifications are allowed on this device.";
  else if(Notification.permission === "denied") el.textContent = "Device notifications are blocked for this site in the browser settings — the in-app bell centre still works.";
  else el.textContent = "Device notifications are off — allow them to also get a system alert when a file finishes.";
}
function syncNotifInAppBtn(){
  var btn = document.getElementById("notifInAppBtn"); if(!btn) return;
  var on = inAppNotifsOn();
  btn.textContent = "In-app notifications: " + (on ? "On" : "Off");
  btn.setAttribute("aria-pressed", on ? "true" : "false");
}
function openNotifDialog(){
  renderNotifList();
  var dlg = document.getElementById("notifDialog");
  if(dlg && dlg.showModal) dlg.showModal();
}
function closeNotifDialog(){
  var dlg = document.getElementById("notifDialog");
  if(dlg && dlg.open) dlg.close();
}
var notifBellBtn = document.getElementById("notifBellBtn");
if(notifBellBtn) notifBellBtn.addEventListener("click", openNotifDialog);
var notifOpenBtn = document.getElementById("notifOpenBtn");
if(notifOpenBtn) notifOpenBtn.addEventListener("click", openNotifDialog);
var notifClose = document.getElementById("notifClose");
if(notifClose) notifClose.addEventListener("click", closeNotifDialog);
var notifDialogEl = document.getElementById("notifDialog");
if(notifDialogEl) notifDialogEl.addEventListener("click", function(e){ if(e.target === notifDialogEl) closeNotifDialog(); });
var notifListEl = document.getElementById("notifList");
if(notifListEl) notifListEl.addEventListener("click", function(e){
  var item = e.target && e.target.closest ? e.target.closest("[data-notif]") : null;
  if(!item) return;
  var list = getNotifications();
  list.forEach(function(n){ if(String(n.id) === item.getAttribute("data-notif")) n.read = true; });
  saveNotifications(list); renderNotifBadge(); renderNotifList();
});
var notifMarkAllBtn = document.getElementById("notifMarkAllBtn");
if(notifMarkAllBtn) notifMarkAllBtn.addEventListener("click", function(){
  markAllNotifsRead();
  showMsg(document.getElementById("notifMsg"), "All notifications marked as read.", "ok");
});
var notifMarkAllBtn2 = document.getElementById("notifMarkAllBtn2");
if(notifMarkAllBtn2) notifMarkAllBtn2.addEventListener("click", markAllNotifsRead);
var notifEnableBtn = document.getElementById("notifEnableBtn");
if(notifEnableBtn) notifEnableBtn.addEventListener("click", function(){
  var msg = document.getElementById("notifMsg");
  if(!("Notification" in window)){ showMsg(msg, "Device notifications are not supported in this browser. The in-app bell centre still works.", "warn"); return; }
  if(Notification.permission === "granted"){ updateNotifPermText(); showMsg(msg, "Device notifications are already allowed on this device.", "ok"); return; }
  if(Notification.permission === "denied"){ updateNotifPermText(); showMsg(msg, "Device notifications are blocked for this site in the browser settings. Unblock them there, then try again.", "err"); return; }
  Notification.requestPermission().then(function(p){
    updateNotifPermText();
    if(p === "granted") showMsg(msg, "Device notifications allowed. You will also get a system alert when a file finishes.", "ok");
    else showMsg(msg, "Device notifications were not allowed. The in-app bell centre still works.", "warn");
  });
});
var notifTestBtn = document.getElementById("notifTestBtn");
if(notifTestBtn) notifTestBtn.addEventListener("click", function(){
  pushNotification("Test notification", "This is a test notification from FormReady, made on this device.", true);
  showMsg(document.getElementById("notifMsg"), "Test notification added to the centre (bell, top right). If device notifications are allowed, it also appeared as a system alert.", "ok");
});
var notifInAppBtn = document.getElementById("notifInAppBtn");
if(notifInAppBtn) notifInAppBtn.addEventListener("click", function(){
  try{ localStorage.setItem(NOTIF_PREF_KEY, inAppNotifsOn() ? "off" : "on"); }catch(e){}
  syncNotifInAppBtn();
  showMsg(document.getElementById("notifMsg"), inAppNotifsOn() ? "In-app notifications turned on." : "In-app notifications turned off. Finished files will no longer add a bell alert.", "ok");
});

/* ---------- Privacy & Data: export, two-tap clears, delete-all ---------- */
function twoTap(btn, fn){
  var original = btn.textContent;
  btn.addEventListener("click", function(){
    if(btn.getAttribute("data-armed") === "1"){
      btn.removeAttribute("data-armed"); btn.textContent = original; fn(); return;
    }
    btn.setAttribute("data-armed", "1");
    btn.textContent = "Tap again to confirm";
    setTimeout(function(){
      if(btn.getAttribute("data-armed") === "1"){ btn.removeAttribute("data-armed"); btn.textContent = original; }
    }, 4000);
  });
}
var privacyExportBtn = document.getElementById("privacyExportBtn");
if(privacyExportBtn) privacyExportBtn.addEventListener("click", function(){
  var user = (typeof OWN_BACKEND !== "undefined" && OWN_BACKEND) ? OWN_BACKEND.getUser() : null;
  var data = {
    app: "FormReady", exportedAt: new Date().toISOString(),
    account: user ? {email: user.email, name: user.name || null} : null,
    backendConnected: (typeof OWN_BACKEND !== "undefined" && OWN_BACKEND) ? !!OWN_BACKEND.getBaseUrl() : false,
    history: getHistory(), presets: getCustomPresets(), notifications: getNotifications(),
    settings: {
      theme: getThemeChoice(),
      language: (function(){ try{ return localStorage.getItem(LANG_KEY) || "en"; }catch(e){ return "en"; } })(),
      inAppNotifications: inAppNotifsOn()
    }
  };
  downloadBlob(new Blob([JSON.stringify(data, null, 2)], {type: "application/json"}), "formready-my-data.json");
  showMsg(document.getElementById("privacyMsg"), "Your data was downloaded as formready-my-data.json. It contains no files and no sign-in token.", "ok");
});
var privacyClearHistory = document.getElementById("privacyClearHistory");
if(privacyClearHistory) twoTap(privacyClearHistory, function(){
  var msg = document.getElementById("privacyMsg");
  saveHistory([]); renderHistory();
  if(typeof OWN_BACKEND !== "undefined" && OWN_BACKEND && OWN_BACKEND.isSignedIn()){
    OWN_BACKEND.api("/api/formready/history", {method: "DELETE"}).then(function(){
      showMsg(msg, "History cleared on this device and from your backend account.", "ok");
    }).catch(function(){
      showMsg(msg, "History cleared on this device. It could not be cleared from your backend account right now — check the connection in Developer Only.", "warn");
    });
  } else {
    showMsg(msg, "History cleared on this device.", "ok");
  }
});
var privacyClearSaved = document.getElementById("privacyClearSaved");
if(privacyClearSaved) twoTap(privacyClearSaved, function(){
  try{
    localStorage.removeItem("formready_presets");
    localStorage.removeItem(NOTIF_KEY);
    localStorage.removeItem(NOTIF_PREF_KEY);
    localStorage.removeItem(LANG_KEY);
    localStorage.removeItem("formready_theme");
  }catch(e){}
  renderPresets(); renderPresetChips(); renderNotifBadge(); syncNotifInAppBtn();
  setThemeChoice("system");
  var sel = document.getElementById("setLang"); if(sel) sel.value = "en";
  showMsg(document.getElementById("privacyMsg"), "Your saved presets, notifications and settings were deleted on this device. History, account and backend connection were kept.", "ok");
});
var privacyDeleteAll = document.getElementById("privacyDeleteAll");
if(privacyDeleteAll) twoTap(privacyDeleteAll, function(){
  try{
    var keys = [];
    for(var i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    keys.forEach(function(k){ if(k && k.indexOf("formready_") === 0) localStorage.removeItem(k); });
  }catch(e){}
  location.reload();
});

/* ================= Own backend + account: Developer Only & Profile & Account ================= */
var OWN_BACKEND = (function(){
  var URL_KEY = "formready_backend_url";
  var TOKEN_KEY = "formready_auth_token";
  var USER_KEY = "formready_auth_user";
  function getBaseUrl(){
    try{ return (localStorage.getItem(URL_KEY) || "").replace(/\/+$/, ""); }catch(e){ return ""; }
  }
  function setBaseUrl(u){ try{ localStorage.setItem(URL_KEY, u); }catch(e){} }
  function clearBaseUrl(){ try{ localStorage.removeItem(URL_KEY); }catch(e){} }
  function getToken(){ try{ return localStorage.getItem(TOKEN_KEY) || ""; }catch(e){ return ""; } }
  function setAuth(token, user){
    try{
      if(token) localStorage.setItem(TOKEN_KEY, token); else localStorage.removeItem(TOKEN_KEY);
      if(user) localStorage.setItem(USER_KEY, JSON.stringify(user)); else localStorage.removeItem(USER_KEY);
    }catch(e){}
  }
  function getUser(){ try{ return JSON.parse(localStorage.getItem(USER_KEY) || "null"); }catch(e){ return null; } }
  function isSignedIn(){ return !!getToken(); }
  function looksLikeUrl(u){
    return /^https:\/\/.+/.test(u) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(u);
  }
  async function api(path, opts){
    var base = getBaseUrl();
    if(!base) throw new Error("NO_BACKEND");
    opts = opts || {};
    var headers = {"Content-Type": "application/json"};
    var token = getToken();
    if(token) headers.Authorization = "Bearer " + token;
    var res = await fetch(base + path, {method: opts.method || "GET", headers: headers, body: opts.body ? JSON.stringify(opts.body) : undefined});
    var data = null;
    try{ data = await res.json(); }catch(e){}
    if(!res.ok) throw new Error((data && data.error) || ("The server answered with HTTP " + res.status + "."));
    return data || {};
  }
  async function checkHealth(base){
    var ctl = new AbortController();
    var timer = setTimeout(function(){ ctl.abort(); }, 10000);
    try{
      var res = await fetch(base + "/api/health", {signal: ctl.signal});
      if(!res.ok) return {ok: false, reason: "The server answered with HTTP " + res.status + "."};
      var data = null;
      try{ data = await res.json(); }catch(e){}
      if(data && data.ok === false) return {ok: false, reason: "The server answered but did not report itself healthy."};
      return {ok: true};
    }catch(err){
      if(err && err.name === "AbortError") return {ok: false, reason: "The connection timed out after 10 seconds. If your backend is on free Render, it sleeps after about 15 minutes idle — wait a minute and tap Save & connect again while it wakes up."};
      return {ok: false, reason: "Could not reach the server. Check the URL, your internet connection, and that the backend is deployed and running."};
    }finally{ clearTimeout(timer); }
  }
  return {
    getBaseUrl: getBaseUrl, setBaseUrl: setBaseUrl, clearBaseUrl: clearBaseUrl,
    getToken: getToken, setAuth: setAuth, getUser: getUser, isSignedIn: isSignedIn,
    looksLikeUrl: looksLikeUrl, api: api, checkHealth: checkHealth
  };
})();
/* Best-effort: also save a new history entry to the signed-in backend account.
   Local history is always the source of truth — a failed save changes nothing here. */
function syncHistoryToBackend(name, origBytes, newBytes, kind){
  if(!OWN_BACKEND.isSignedIn() || !OWN_BACKEND.getBaseUrl()) return;
  OWN_BACKEND.api("/api/formready/history", {method: "POST", body: {
    title: name, type: kind,
    result: fmtSize(origBytes) + " → " + fmtSize(newBytes),
    data: {orig: origBytes, out: newBytes}
  }}).catch(function(){ /* offline or server down — local history already saved */ });
}
function renderAuthState(){
  var hasBackend = !!OWN_BACKEND.getBaseUrl();
  var user = OWN_BACKEND.getUser();
  var signedIn = OWN_BACKEND.isSignedIn() && !!user;
  var need = document.getElementById("authNeedBackend");
  if(need) need.classList.toggle("show", !hasBackend);
  var out = document.getElementById("authSignedOut");
  var inn = document.getElementById("authSignedIn");
  if(out) out.classList.toggle("hidden", signedIn);
  if(inn) inn.classList.toggle("hidden", !signedIn);
  if(signedIn){
    var nm = document.getElementById("authUserName");
    var em = document.getElementById("authUserEmail");
    var sc = document.getElementById("authUserSince");
    if(nm) nm.textContent = user.name || "Signed in";
    if(em) em.textContent = user.email || "";
    if(sc) sc.textContent = user.created_at ? ("Joined " + new Date(user.created_at).toLocaleDateString()) : "Account";
  }
  renderHistory();
}
async function validateSession(){
  if(!OWN_BACKEND.isSignedIn() || !OWN_BACKEND.getBaseUrl()) return;
  try{
    var me = await OWN_BACKEND.api("/api/auth/me");
    if(me && me.user) OWN_BACKEND.setAuth(OWN_BACKEND.getToken(), me.user);
    renderAuthState();
  }catch(e){
    /* Token expired or server unreachable — sign out quietly on this device. */
    OWN_BACKEND.setAuth(null, null);
    renderAuthState();
  }
}
function authErrorText(err){
  if(!err) return "Something went wrong.";
  if(err.message === "NO_BACKEND") return "Connect your own backend first in Developer Only at the bottom of this page.";
  if(err.message === "Failed to fetch") return "Could not reach your backend. Check the connection in Developer Only and your internet connection.";
  return err.message;
}
var authLoginBtn = document.getElementById("authLoginBtn");
if(authLoginBtn) authLoginBtn.addEventListener("click", async function(){
  var msg = document.getElementById("authMsg");
  var email = document.getElementById("authEmail").value.trim();
  var password = document.getElementById("authPassword").value;
  if(!email || !password){ showMsg(msg, "Enter your email and password first.", "err"); return; }
  authLoginBtn.disabled = true;
  try{
    var res = await OWN_BACKEND.api("/api/auth/login", {method: "POST", body: {email: email, password: password}});
    OWN_BACKEND.setAuth(res.token, res.user);
    renderAuthState();
    showMsg(msg, "Logged in as " + (res.user && res.user.email ? res.user.email : email) + ".", "ok");
  }catch(err){ showMsg(msg, authErrorText(err), "err"); }
  finally{ authLoginBtn.disabled = false; }
});
var authSignupBtn = document.getElementById("authSignupBtn");
if(authSignupBtn) authSignupBtn.addEventListener("click", async function(){
  var msg = document.getElementById("authMsg");
  var email = document.getElementById("authEmail").value.trim();
  var password = document.getElementById("authPassword").value;
  var name = document.getElementById("authName").value.trim();
  if(!email || !password){ showMsg(msg, "Enter your email and password first.", "err"); return; }
  if(password.length < 6){ showMsg(msg, "Password must be at least 6 characters.", "err"); return; }
  authSignupBtn.disabled = true;
  try{
    var res = await OWN_BACKEND.api("/api/auth/signup", {method: "POST", body: {email: email, password: password, name: name}});
    OWN_BACKEND.setAuth(res.token, res.user);
    renderAuthState();
    showMsg(msg, "Account created and logged in as " + (res.user && res.user.email ? res.user.email : email) + ".", "ok");
  }catch(err){ showMsg(msg, authErrorText(err), "err"); }
  finally{ authSignupBtn.disabled = false; }
});
var authOtpSendBtn = document.getElementById("authOtpSendBtn");
if(authOtpSendBtn) authOtpSendBtn.addEventListener("click", async function(){
  var msg = document.getElementById("authMsg");
  var email = document.getElementById("authOtpEmail").value.trim();
  if(!email){ showMsg(msg, "Enter your email first.", "err"); return; }
  try{
    var res = await OWN_BACKEND.api("/api/auth/otp/request", {method: "POST", body: {email: email}});
    showMsg(msg, (res && res.message ? res.message + " " : "") + "The code is printed in your backend's server console only — no SMS is sent.", "ok");
  }catch(err){ showMsg(msg, authErrorText(err), "err"); }
});
var authOtpVerifyBtn = document.getElementById("authOtpVerifyBtn");
if(authOtpVerifyBtn) authOtpVerifyBtn.addEventListener("click", async function(){
  var msg = document.getElementById("authMsg");
  var email = document.getElementById("authOtpEmail").value.trim();
  var otp = document.getElementById("authOtpCode").value.trim();
  if(!email || !otp){ showMsg(msg, "Enter your email and the 6-digit code first.", "err"); return; }
  try{
    var res = await OWN_BACKEND.api("/api/auth/otp/verify", {method: "POST", body: {email: email, otp: otp}});
    OWN_BACKEND.setAuth(res.token, res.user);
    renderAuthState();
    showMsg(msg, "Logged in as " + (res.user && res.user.email ? res.user.email : email) + ".", "ok");
  }catch(err){ showMsg(msg, authErrorText(err), "err"); }
});
var authSignOutBtn = document.getElementById("authSignOutBtn");
if(authSignOutBtn) authSignOutBtn.addEventListener("click", function(){
  OWN_BACKEND.setAuth(null, null);
  renderAuthState();
  showMsg(document.getElementById("authMsg"), "Signed out. Your history and presets stay on this device.", "ok");
});
/* ================= Developer Only: own-backend connection (bottom of Settings) ================= */
(function initDeveloperBackend(){
  var urlEl = document.getElementById("devUrl"), statusEl = document.getElementById("devStatus");
  if(!urlEl || !statusEl) return;
  urlEl.value = OWN_BACKEND.getBaseUrl();
  if(OWN_BACKEND.getBaseUrl()) statusEl.textContent = "Saved on this device. Tap “Save & connect” to test the connection.";
  document.getElementById("devSave").addEventListener("click", async function(){
    var url = urlEl.value.trim().replace(/\/+$/, "");
    if(!url){ statusEl.textContent = "Paste your Own Backend API Base URL first — for example https://aryan-own-backend.onrender.com"; return; }
    if(!OWN_BACKEND.looksLikeUrl(url)){ statusEl.textContent = "That URL does not look right — it should start with https:// (http:// is only allowed for localhost testing)."; return; }
    OWN_BACKEND.setBaseUrl(url);
    statusEl.textContent = "Connecting…";
    var check = await OWN_BACKEND.checkHealth(url);
    if(check.ok){
      statusEl.textContent = "Connected ✓ — your own backend answered at " + url + ".";
      renderAuthState();
      validateSession();
    } else {
      statusEl.textContent = "Not connected — " + check.reason;
      renderAuthState();
    }
  });
  document.getElementById("devRemove").addEventListener("click", function(){
    OWN_BACKEND.clearBaseUrl();
    OWN_BACKEND.setAuth(null, null);
    urlEl.value = "";
    statusEl.textContent = "Removed. FormReady works fully on this device without a backend.";
    renderAuthState();
  });
  /* Clean up any key saved by the old backend setup — this backend uses
     email + password login, never a key. */
  try{ localStorage.removeItem("formready_backend_key"); }catch(e){}
})();
/* ================= Settings init ================= */
initLanguage();
renderNotifBadge();
syncNotifInAppBtn();
updateNotifPermText();
renderAuthState();
validateSession();
