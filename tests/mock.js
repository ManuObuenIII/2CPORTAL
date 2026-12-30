// Minimal Apps Script mocks (in-memory) for testing Code.gs in a browser
(function(g){
  // update 84: a read answered from the rows kept in a request (rowsOf_) is compared with a fresh read; a difference is a stale read
  // December 21: Google Maps directions (the distance of an address from the port); __mapsKm = the km of the route, 0 = no route
  g.__mapsKm=0; g.__mapsAsked=[]; g.__mapsMin=0; g.__mapsFail=false;      // update 124: __mapsMin = the minutes of the route (a number, or a function of origin and destination); __mapsFail = Google refuses
  g.Maps={ DirectionFinder:{ Mode:{ DRIVING:'driving' }, Avoid:{ TOLLS:'tolls' } }, newDirectionFinder:()=>{ const q={}; const f={ setOrigin:o=>{q.o=o;return f;}, setDestination:d=>{q.d=d;return f;}, setRegion:()=>f, setMode:()=>f, addWaypoint:()=>f, setAlternatives:()=>f, setAvoid:()=>f,
    getDirections:()=>{ g.__mapsAsked.push(q.o+' → '+q.d); if (g.__mapsFail) throw new Error('Service invoked too many times for one day: route.'); return g.__mapsKm || g.__mapsMin ? { routes:[{ legs:[{ distance:{ value: Math.round((g.__mapsKm||0)*1000) }, duration:{ value: Math.round((typeof g.__mapsMin==='function' ? g.__mapsMin(q.o,q.d) : g.__mapsMin||0)*60) } }] }] } : { routes:[] }; } }; return f; } };
  g.__memoBad=[]; g.__memoHits=0; g.__memoCheck=function(k,a,b){ g.__memoHits++; const f=x=>JSON.stringify(x,(kk,v)=>v instanceof Date?'D'+v.getTime():v); if(f(a)!==f(b)) g.__memoBad.push(k+' '+(new Error().stack||'').split('\n').slice(2,7).join(' | ')); };
  function fmtDisp(v){ if (v instanceof Date) return (v.getMonth()+1)+"/"+v.getDate()+"/"+v.getFullYear()+" "+v.getHours()+":"+String(v.getMinutes()).padStart(2,"0"); return v==null?"":String(v); }
  function Sheet(name, rows){ this.name=name; this.rows=rows||[]; this.maxCols=Math.max(26, ...(this.rows.map(r=>r.length)),1); }
  Sheet.prototype={
    getName(){return this.name;},
    getLastRow(){ let n=this.rows.length; while(n>0 && this.rows[n-1].every(c=>c===""||c==null)) n--; return n; },
    getLastColumn(){ let m=0; this.rows.forEach(r=>{ for(let i=r.length;i>0;i--) if(r[i-1]!==""&&r[i-1]!=null){ m=Math.max(m,i); break; } }); return m; },
    // grid: a tab the script made in a spreadsheet of its own has 1,000 rows, as on Google; a range below the grid cannot be written until rows are added
    getMaxColumns(){return this.maxCols;}, getMaxRows(){return this.grid||Math.max(1000,this.rows.length);},
    insertColumnsAfter(a,n){this.maxCols+=n;}, insertRowsAfter(a,n){ if(this.grid) this.grid+=n; },
    getRange(r,c,nr,nc){ if(typeof r==="number"&&c+(nc||1)-1>this.maxCols) throw new Error("The coordinates or dimensions of the range are invalid.");
      if(this.grid&&typeof r==="number"&&r+(nr||1)-1>this.grid) throw new Error("The coordinates of the range are outside the dimensions of the sheet.");
      return new Range(this,r,c,nr||1,nc||1); },
    getDataRange(){ return new Range(this,1,1,Math.max(1,this.getLastRow()),Math.max(1,this.getLastColumn())); },
    appendRow(row){ this.rows.length=this.getLastRow(); this.rows.push(row.slice()); this.maxCols=Math.max(this.maxCols,row.length); if(this.grid&&this.rows.length>this.grid) this.grid=this.rows.length; },
    deleteRow(r){ this.rows.splice(r-1,1); if(this.grid) this.grid=Math.max(1,this.grid-1); },
    deleteRows(r,n){ if(this.grid&&r<=2&&r+n-1>=this.grid) throw new Error("Sorry, it is not possible to delete all non-frozen rows."); this.rows.splice(r-1,n); if(this.grid) this.grid=Math.max(1,this.grid-n); },
    setFrozenRows(n){ this.frozen=n; }, getFrozenRows(){ return this.frozen||0; }, autoResizeColumns(){},
    // update 83 (Masterlist): clear the whole tab; one empty row under row r (the rows below move down, as on Google)
    clear(){ this.rows=[]; this.formats={}; return this; },
    // a protection of the whole tab (Data → Protect sheets): description and "show a warning" are kept in sheet.protection
    protect(){ const sh=this, p={ desc:"", warn:false, setDescription(d){ p.desc=d; return p; }, setWarningOnly(w){ p.warn=!!w; return p; }, getDescription(){ return p.desc; }, isWarningOnly(){ return p.warn; } }; sh.protection=p; return p; },
    getProtections(){ return this.protection?[this.protection]:[]; },
    insertRowAfter(r){ if(r<this.rows.length) this.rows.splice(r,0,[]); if(this.grid) this.grid++; return this; },
    // hidden rows: a test writes them in hiddenRows (by somebody: right-click → Hide row) or filterRows (by a filter), as { rowNumber: true }; hiddenFails → Google does not answer
    getSheetId(){ return this.gid||0; },
    isRowHiddenByUser(r){ this.hiddenAsked=(this.hiddenAsked||0)+1; if(this.hiddenFails) throw new Error("Service Spreadsheets failed while accessing document"); return !!(this.hiddenRows&&this.hiddenRows[r]); },
    isRowHiddenByFilter(r){ return !!(this.filterRows&&this.filterRows[r]); },
    // a copy of this tab in another spreadsheet, as Google names it; setName gives it its name
    copyTo(ss){ const c=new Sheet("Copy of "+this.name, this.rows.map(r=>r.slice())); c.maxCols=this.maxCols; ss.tabs.push(c); return c; }, setName(n){ this.name=n; return this; }
  };
  function Range(sh,r,c,nr,nc){ this.sh=sh;this.r=r;this.c=c;this.nr=nr;this.nc=nc; }
  Range.prototype={
    getValues(){ const out=[]; for(let i=0;i<this.nr;i++){ const row=this.sh.rows[this.r-1+i]||[]; const o=[]; for(let j=0;j<this.nc;j++){ const v=row[this.c-1+j]; o.push(v==null?"":v);} out.push(o);} return out; },
    getDisplayValues(){ return this.getValues().map(r=>r.map(fmtDisp)); },
    // cell notes (Insert → Note): a test writes them in sheet.notes as { "row:column": "text" }
    getNotes(){ const out=[]; for(let i=0;i<this.nr;i++){ const o=[]; for(let j=0;j<this.nc;j++) o.push((this.sh.notes&&this.sh.notes[(this.r+i)+':'+(this.c+j)])||""); out.push(o);} return out; },
    getValue(){ return this.getValues()[0][0]; },
    setValues(v){ for(let i=0;i<v.length;i++){ const ri=this.r-1+i; while(this.sh.rows.length<=ri) this.sh.rows.push([]); for(let j=0;j<v[i].length;j++) this.sh.rows[ri][this.c-1+j]=v[i][j]; } return this; },
    setValue(x){ return this.setValues([[x]]); },
    // a formula is kept as its text ("=..."): getFormulas gives it back, the shown value is the text itself
    getFormulas(){ return this.getValues().map(r=>r.map(v=>typeof v==="string"&&v.charAt(0)==="="?v:"")); },
    getNumberFormats(){ const out=[]; for(let i=0;i<this.nr;i++){ const o=[]; for(let j=0;j<this.nc;j++) o.push((this.sh.formats&&this.sh.formats[(this.r+i)+':'+(this.c+j)])||"General"); out.push(o);} return out; },
    setNumberFormats(f){ for(let i=0;i<f.length;i++) for(let j=0;j<f[i].length;j++) (this.sh.formats=this.sh.formats||{})[(this.r+i)+':'+(this.c+j)]=f[i][j]; return this; },
    setNumberFormat(f){ (this.sh.formats=this.sh.formats||{})[this.r+':'+this.c]=f; return this; }, setFontWeight(){return this;}, setBackground(){return this;}, setFontColor(){return this;}
  };
  function SS(tabs){ this.tabs=tabs; }
  SS.prototype={ getId(){ return this.id||"TESTDB"; }, getUrl(){ return "https://docs.google.com/spreadsheets/d/"+this.getId()+"/edit"; }, getName(){ return this.title||"DATABASE 2C (test copy)"; }, getSheetByName(n){ return this.tabs.find(t=>t.name===n)||null; }, getSheets(){return this.tabs;},
    insertSheet(n){ if(this.getSheetByName(n)) throw new Error('A sheet with the name "'+n+'" already exists.'); const s=new Sheet(n,[]); if(this.__made) s.grid=1000; this.tabs.push(s); return s; }, deleteSheet(sh){ this.tabs.splice(this.tabs.indexOf(sh),1); }, getSpreadsheetTimeZone(){return this.tz||"Asia/Manila";}, setSpreadsheetTimeZone(z){ this.tz=z; } };
  g.__DB = new SS([]);
  g.__Sheet = Sheet;
  // Another spreadsheet than DATABASE 2C (the office's Incoming sheet): a test puts it in __BOOKS under its id. An id that is not there cannot be opened.
  g.__BOOKS = {}; g.__SS = SS; g.__opened = [];
  // A spreadsheet the script makes itself (a backup, the archive): it goes into __BOOKS under a new id, and __created lists them.
  let bookN=0; g.__created=[]; g.__trashed=[]; g.__moved={};
  g.SpreadsheetApp = { ProtectionType:{ SHEET:"SHEET", RANGE:"RANGE" }, create(name){ if(g.__createFails) throw new Error(g.__createFails); const b=new SS([new Sheet("Sheet1",[])]); b.title=name; b.id="mockbook"+(++bookN); b.__made=true; g.__BOOKS[b.id]=b; g.__created.push(b.id); return b; },
    openById(id){ g.__opened.push(id); if (g.__BOOKS[id]) return g.__BOOKS[id];
    if (typeof g.DB_ID === "string" && id !== g.DB_ID) throw new Error("Document " + id + " is missing (perhaps it was deleted, or you don't have read access?)");
    return g.__DB; } };
  const cache={}; g.CacheService={ getScriptCache(){ return { get:k=>cache[k]||null, put:(k,v)=>{cache[k]=v;}, remove:k=>{delete cache[k];},
    getAll:ks=>{ const o={}; ks.forEach(k=>{ if(cache[k]) o[k]=cache[k]; }); return o; } }; } };
  g.__cache=cache;
  // The server keeps the properties it read for a minute (propsAll_). A test that sets one by hand must see it count at once.
  const propsFresh=()=>{ delete cache["2c_props_v1"]; try{ g.propsMemo_=null; }catch(e){} };
  const props=new Proxy({},{ set(t,k,v){ t[k]=v; propsFresh(); return true; }, deleteProperty(t,k){ delete t[k]; propsFresh(); return true; } });
  g.__propReads=0;      // how many times Script Properties were asked (read or written): Google counts each
  g.PropertiesService={ getScriptProperties(){ return { getProperty:k=>{ g.__propReads++; return props[k]||null; }, setProperty:(k,v)=>{ g.__propReads++; props[k]=v; }, deleteProperty:(k)=>{ g.__propReads++; delete props[k]; }, getProperties:()=>{ g.__propReads++; return Object.assign({},props); } }; } };
  g.__props=props;
  // update 108: the service "Google Sheets API" of the script editor. Not there by default (as before a person adds it); a test turns it on: Sheets = __sheetsApi().
  // As on Google: empty cells at the end of a row and empty rows at the end are left out, a date is a number (days since Dec 30, 1899, Manila) or its text, a tab or a row past the grid is an error.
  g.__sheetsApi=function(){ const api={ asked:0, cells:0, fails:"" };
    const ser=v=>v instanceof Date?(v.getTime()+8*3600000)/86400000+25569:v;
    const one=(r,o)=>{ const m=/^'((?:[^']|'')+)'!A(\d+):ZZ(\d*)$/.exec(r); if(!m) throw new Error("Unable to parse range: "+r); const t=g.__DB.tabs.find(x=>x.name===m[1].replace(/''/g,"'")), grid=t&&(t.grid||Math.max(1000,t.rows.length)); if(!t) throw new Error("Unable to parse range: "+r);
      if(+m[2]>grid) throw new Error("Range ("+r+") exceeds grid limits. Max rows: "+grid); const rows=t.rows.slice(+m[2]-1, m[3]?+m[3]:undefined).map(x=>{ const y=Array.from(x,v=>v==null?"":v); while(y.length&&y[y.length-1]==="") y.pop();
        api.cells+=y.length; return y.map(v=>o.valueRenderOption==="FORMATTED_VALUE"||(v instanceof Date&&o.dateTimeRenderOption==="FORMATTED_STRING")?fmtDisp(v):ser(v)); });
      while(rows.length&&!rows[rows.length-1].length) rows.pop(); return rows.length?{ range:r, values:rows }:{ range:r }; };
    api.Spreadsheets={ get(){ api.asked++; if(api.fails) throw new Error(api.fails); return { properties:{ timeZone:"Asia/Manila" }, sheets:g.__DB.tabs.map(t=>({ properties:{ title:t.name, gridProperties:{ rowCount:t.grid||Math.max(1000,t.rows.length) } } })) }; },
      Values:{ batchGet(id,o){ api.asked++; if(api.fails) throw new Error(api.fails); return JSON.parse(JSON.stringify({ valueRanges:o.ranges.map(r=>one(r,o)) })); } } }; return api; };
  g.LockService={ getScriptLock(){ return { tryLock(){return true;}, releaseLock(){} }; } };
  // Who runs the script. In the editor and in a test that calls a function directly: the owner. Through google.script.run (bridge.js sets
  // __webCall for the length of the call): the script still runs as the owner, and Google does not say who is looking at the page.
  g.__owner="owner@example.test"; g.__webCall=false;
  g.Session={ getScriptTimeZone(){ return "Asia/Manila"; }, getActiveUser(){ return { getEmail(){ return g.__webCall ? "" : (g.__activeUser===undefined ? g.__owner : g.__activeUser); } }; }, getEffectiveUser(){ return { getEmail(){ return g.__owner; } }; } };
  const MON=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], DAY=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  function fmt(d,p){ const p2=n=>String(n).padStart(2,"0"); const h=d.getHours();
    if (p==="Z") { const o=-d.getTimezoneOffset(), q=Math.abs(o); return (o<0?"-":"+")+p2(Math.floor(q/60))+p2(q%60); }      // update 124: the offset of the time zone, as Google writes it
    return p.replace(/yyyy|yy|MMM|MM|EEE|dd|d|HH|hh|h|mm|ss|a/g, t=>({yyyy:d.getFullYear(),yy:String(d.getFullYear()).slice(2),MMM:MON[d.getMonth()],MM:p2(d.getMonth()+1),EEE:DAY[d.getDay()],dd:p2(d.getDate()),d:d.getDate(),HH:p2(h),hh:p2(h%12||12),h:(h%12||12),mm:p2(d.getMinutes()),ss:p2(d.getSeconds()),a:h<12?"AM":"PM"})[t]); }

  function sha256(str){
    const K=[0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    const bytes=Array.from(new TextEncoder().encode(str)), l=bytes.length*8; bytes.push(0x80); while(bytes.length%64!==56) bytes.push(0);
    for(let i=7;i>=0;i--) bytes.push(i>3?0:(l>>>(i*8))&255);
    let h=[0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    const rr=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let o=0;o<bytes.length;o+=64){ const w=[]; for(let i=0;i<16;i++) w[i]=(bytes[o+i*4]<<24)|(bytes[o+i*4+1]<<16)|(bytes[o+i*4+2]<<8)|bytes[o+i*4+3];
      for(let i=16;i<64;i++){ const s0=rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3), s1=rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10); w[i]=(w[i-16]+s0+w[i-7]+s1)|0; }
      let [a,b,c,d,e,f,gg,hh]=h;
      for(let i=0;i<64;i++){ const S1=rr(e,6)^rr(e,11)^rr(e,25), ch=(e&f)^(~e&gg), t1=(hh+S1+ch+K[i]+w[i])|0, S0=rr(a,2)^rr(a,13)^rr(a,22), mj=(a&b)^(a&c)^(b&c), t2=(S0+mj)|0;
        hh=gg; gg=f; f=e; e=(d+t1)|0; d=c; c=b; b=a; a=(t1+t2)|0; }
      h=[(h[0]+a)|0,(h[1]+b)|0,(h[2]+c)|0,(h[3]+d)|0,(h[4]+e)|0,(h[5]+f)|0,(h[6]+gg)|0,(h[7]+hh)|0]; }
    const out=[]; h.forEach(x=>{ for(let i=3;i>=0;i--){ const b=(x>>>(i*8))&255; out.push(b>127?b-256:b); } }); return out;
  }
  function b64(s){ return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,"-").replace(/\//g,"_"); }
  g.Utilities={ formatDate:(d,tz,p)=>fmt(d,p), parseDate:(s)=>{ const m=String(s).match(/(\d{4})-(\d{2})-(\d{2})/); return new Date(+m[1],+m[2]-1,+m[3]); }, getUuid:()=>Math.random().toString(36).slice(2)+Date.now(),
    base64EncodeWebSafe:(x)=>typeof x==="string"?b64(x):b64(x.join(",")),
    base64DecodeWebSafe:(s)=>decodeURIComponent(escape(atob(s.replace(/-/g,"+").replace(/_/g,"/")))),
    base64Decode:(s)=>{ try{ return Array.from(atob(String(s)), c=>c.charCodeAt(0)); }catch(e){ return new Array(String(s).length).fill(0); } },
    DigestAlgorithm:{SHA_256:'sha256'},
    computeDigest:(alg,str)=>sha256(str),
    base64Encode:(x)=>{ if(typeof x==='string') return btoa(unescape(encodeURIComponent(x))); let s=''; for(let i=0;i<x.length;i+=8000) s+=String.fromCharCode.apply(null,x.slice(i,i+8000).map(b=>(b+256)%256)); return btoa(s); },
    computeHmacSha256Signature:(payload,secret)=>{ let h=0; const s=secret+payload; for(let i=0;i<s.length;i++) h=(h*31+s.charCodeAt(i))|0; return String(h); },
    computeRsaSha256Signature:(v,pem)=>{ if(!/BEGIN PRIVATE KEY/.test(pem)||/damaged/.test(pem)) throw new Error('Invalid argument: key'); return sha256(v+pem); },
    ungzip:(blob)=>{ if(typeof g.__req!=="function") throw new Error("ungzip is not in the browser stand-in"); return g.Utilities.newBlob(g.__req("zlib").gunzipSync(Buffer.from(blob.getBytes())).toString("utf8"),"text/plain"); },
    newBlob:(data,type,name)=>({ data, type, name, getDataAsString(){ return typeof data==="string"?data:String(data);}, getBytes(){ return data; }, getContentType(){ return type; },
      getName(){ return this.name; }, setName(n){ this.name=n; return this; },
      getAs(t){ if(t!=="application/pdf"||typeof data!=="string") throw new Error("Converting from "+type+" to "+t+" is not supported."); g.__pdfs.push(data); return g.Utilities.newBlob("%PDF-1.4\n"+data,t,String(name||"file").replace(/\.html$/,"")+".pdf"); } }),
    Charset:{UTF_8:"utf8"} };
  // Drive: one upload folder (id F1) with a folder for each month. A file knows its name, type, size and folder.
  // Tests put a file outside the portal's folder with __outside(id, blob); __blobReads lists the files whose bytes were read.
  let fileN=0; const files=[], blobs={}, parents={}, months={}; g.__files=files; g.__blobs=blobs; g.__blobReads=[];
  const iter=a=>{ let i=0; return { hasNext:()=>i<a.length, next:()=>a[i++] }; };
  const mkFile=(b,holder)=>{ files.push(b.name); const n=++fileN, id="mockfile"+n; blobs[id]=b; parents[id]=holder; return { getUrl:()=>"https://drive.google.com/file/d/"+id+"/view", getId:()=>id }; };
  const folder={ getId:()=>"F1", getName:()=>"2C DRIVER PORTAL UPLOADS", getParents:()=>iter([]), createFile:b=>mkFile(b,folder),
    getFoldersByName:n=>iter(months[n]?[months[n]]:[]),
    createFolder:n=>{ const f={ getId:()=>"F1-"+n, getName:()=>n, getParents:()=>iter([folder]), createFile:b=>mkFile(b,f), getFoldersByName:()=>iter([]), createFolder:()=>f }; months[n]=f; return f; } };
  const other={ getId:()=>"OTHER", getName:()=>"another folder", getParents:()=>iter([]) };
  g.__outside=(id,b)=>{ blobs[id]=b; parents[id]=other; };
  const made={}; g.__folders=made;
  const newFolder=n=>{ const id="FOLDER-"+String(n).replace(/[^A-Za-z0-9]+/g,"-"); return made[id]||(made[id]={ getId:()=>id, getName:()=>n, getParents:()=>iter([]) }); };
  g.DriveApp={ getFolderById:(id)=>made[id]||folder, createFolder:(n)=>/BACKUP|ARCHIVE/.test(String(n))?newFolder(n):folder, getFileById:(id)=>{
    if(g.__BOOKS[id]&&g.__BOOKS[id].__made){ const bk=g.__BOOKS[id]; return { getId:()=>id, getName:()=>bk.title, moveTo(f){ g.__moved[id]=f.getId(); return this; }, setTrashed(t){ if(t){ g.__trashed.push(id); delete g.__BOOKS[id]; } return this; } }; }
    const b=blobs[id]; if(!b) throw new Error("No item with the given ID could be found.");
    return { getBlob:()=>{ g.__blobReads.push(id); return b; }, getId:()=>id, getName:()=>String(b.name||""), getMimeType:()=>String(b.type||""),
      getSize:()=>{ const d=b.getBytes(); return d?d.length:0; }, getParents:()=>iter(parents[id]?[parents[id]]:[]) }; } };
  // Google Drive's text reader (OCR), as Code.gs uses it: upload a picture as a Google Doc, export its text, delete the Doc.
  // Tests set __ocrText (what the "photo" says) and __driveApiOff (the Drive API service was not added in the editor).
  g.__ocrText="MSKU 123456 5\n45G1"; g.__ocrCalls=[]; g.__ocrDeleted=[]; g.__driveApiOff=false; let ocrN=0;
  const resp=(code,text)=>({ getContentText:()=>text, getResponseCode:()=>code });
  const apiOff=()=>resp(403,JSON.stringify({error:{code:403,message:"Google Drive API has not been used in project 123456 before or it is disabled.",errors:[{reason:"accessNotConfigured"}]}}));
  g.__viber=[]; g.UrlFetchApp={ fetch:(u,o)=>{ o=o||{};
    if(/googleapis\.com\/(upload\/)?drive\/v3\//.test(u)){
      if(g.__driveApiOff) return apiOff();
      if(!o.headers||!/^Bearer \S+/.test(o.headers.Authorization||"")) return resp(401,"{}");
      if(/\/about\?/.test(u)) return resp(200,'{"kind":"drive#about"}');
      if(/upload\/drive\/v3\/files\?uploadType=multipart/.test(u)){ const body=String(o.payload||"");
        g.__ocrCalls.push({ url:u, contentType:o.contentType, toDoc:/"mimeType":"application\/vnd\.google-apps\.document"/.test(body), base64:/Content-Transfer-Encoding: base64/.test(body), size:body.length });
        return resp(200,JSON.stringify({id:"ocrdoc"+(++ocrN)})); }
      const m=u.match(/drive\/v3\/files\/([^\/?]+)(\/export)?/);
      if(m&&m[2]) return resp(200, typeof g.__ocrText==="function"?g.__ocrText():g.__ocrText);
      if(m&&String(o.method).toLowerCase()==="delete"){ g.__ocrDeleted.push(m[1]); return resp(204,""); }
      return resp(404,"{}");
    }
    if(/^https:\/\/api\.sms-gate\.app\//.test(u)) return smsGate(u,o);
    if(/^https:\/\/(oauth2|fcm)\.googleapis\.com\//.test(u)) return fcm(u,o);
    if(/script\.google\.com\/macros\/s\//.test(u)) return mekaniko(o);
    g.__viber.push(o.payload); return resp(200,JSON.stringify({status:0})); },
    fetchAll:(l)=>l.map(x=>g.UrlFetchApp.fetch(x.url,x)) };
  // Google's log-in for a service account and Firebase Cloud Messaging (update 144). __fcmGone: phones whose app was removed; __fcmPass: the pass that is good now
  g.__fcm=[]; g.__fcmGone={}; g.__fcmPass="pass-1"; g.__fcmAuths=0; g.__fcmRefuse=false; g.__fcmDown=false;
  function fcm(u,o){
    if(g.__fcmDown) throw new Error("Address unavailable: "+u);
    if(/oauth2/.test(u)){ const p=(o.payload||{}), a=String(p.assertion||"").split("."); g.__fcmAuths++;
      if(g.__fcmRefuse||p.grant_type!=="urn:ietf:params:oauth:grant-type:jwt-bearer"||a.length!==3||a.some(x=>!x||/=/.test(x))) return resp(400,'{"error":"invalid_grant"}');
      return resp(200,JSON.stringify({access_token:g.__fcmPass,expires_in:3599})); }
    if(((o.headers||{}).Authorization||"")!=="Bearer "+g.__fcmPass) return resp(401,'{"error":{"status":"UNAUTHENTICATED"}}');
    const m=JSON.parse(o.payload).message; if(!m||!m.token||Object.values(m.data).some(v=>typeof v!=="string")) return resp(400,'{"error":{"status":"INVALID_ARGUMENT"}}');
    if(g.__fcmGone[m.token]) return resp(404,'{"error":{"code":404,"status":"NOT_FOUND","details":[{"errorCode":"UNREGISTERED"}]}}');
    g.__fcm.push(Object.assign({url:u},m)); return resp(200,'{"name":"projects/x/messages/1"}'); }
  // The server of the texting app (update 143), after its published API: Basic log-in, POST /messages (202, 409 for a known id), GET /messages/{id}, GET /devices
  g.__sms=[]; g.__smsDown=false; g.__smsUser="GW1234"; g.__smsPass="pw-made-up"; g.__smsState="Delivered"; g.__smsSeen=null;
  function smsGate(u,o){
    if(g.__smsDown) throw new Error("Address unavailable: "+u);
    if(((o.headers||{}).Authorization||"")!=="Basic "+g.Utilities.base64Encode(g.__smsUser+":"+g.__smsPass)) return resp(401,'{"message":"Unauthorized"}');
    const m=String(o.method||"get").toLowerCase(), path=u.replace(/^.*\/3rdparty\/v1/,"");
    if(m==="get"&&path==="/devices") return resp(200,JSON.stringify([{id:"dev1",name:"Phone",lastSeen:g.__smsSeen||new Date().toISOString()}]));
    if(m==="get"&&path.indexOf("/messages/")===0){ const x=g.__sms.find(y=>y.id===decodeURIComponent(path.slice(10))); return x?resp(200,JSON.stringify({id:x.id,state:g.__smsState,recipients:[{phoneNumber:x.phoneNumbers[0],state:g.__smsState,error:g.__smsState==="Failed"?"RESULT_ERROR_GENERIC_FAILURE":""}]})):resp(404,"{}"); }
    if(m==="post"&&path==="/messages"){ const b=JSON.parse(o.payload); if(o.contentType!=="application/json"||!b.textMessage||!b.textMessage.text||!(b.phoneNumbers||[]).length||String(b.id).length>36) return resp(400,"{}");
      if(g.__sms.some(y=>y.id===b.id)) return resp(409,"{}"); g.__sms.push(b); return resp(202,JSON.stringify({id:b.id,state:"Pending"})); }
    return resp(404,"{}");
  }
  // MyMekaniko's web app (doPost), as Code.gs calls it. Tests set __mmKey, __mmUnits (the motorpool's units) and __mmDown.
  g.__mmKey="KEY-2C-TEST-1234567890"; g.__mmUnits=[]; g.__mmCalls=[]; g.__mmDown=false; let joN=0;
  function mekaniko(o){
    if(g.__mmDown) return resp(500,"<html>Service unavailable</html>");
    let b={}; try{ b=JSON.parse(o.payload||"{}"); }catch(e){ return resp(200,JSON.stringify({ok:false,error:"Body must be JSON."})); }
    g.__mmCalls.push(b);
    const no=x=>resp(200,JSON.stringify({ok:false,error:x}));
    if(b.key!==g.__mmKey) return no("Invalid API key.");
    if(b.action==="status") return resp(200,JSON.stringify({ok:true,data:{company:"2C",units:g.__mmUnits}}));
    if(b.action!=="breakdown"&&b.action!=="problem") return no('Unknown action "'+b.action+'". Use status, breakdown, problem, odometer or dispatch.');
    const k=String(b.plate||"").toUpperCase().replace(/[^A-Z0-9]/g,""), u=g.__mmUnits.find(x=>String(x.PLATE_NO).toUpperCase().replace(/[^A-Z0-9]/g,"")===k);
    if(!u) return no("Unit not found in 2C motorpool: "+b.plate);
    if(!b.complaint) return no("complaint is required.");
    if(b.action==="breakdown"&&u.JO_TYPE==="BREAKDOWN"&&u.JO_NO) return resp(200,JSON.stringify({ok:true,data:{JO_NO:u.JO_NO,existing:true,STATUS:u.STATUS}}));
    const jo="2C-JO-2612-"+String(++joN).padStart(4,"0");
    Object.assign(u,{JO_NO:jo,JO_TYPE:b.action==="breakdown"?"BREAKDOWN":(b.type||"CORRECTIVE REPAIR"),JO_STATUS:"OPEN",JO_PRIORITY:b.action==="breakdown"?"HIGH":(b.priority||"NORMAL"),JO_COMPLAINT:b.complaint,OPEN_JOS:(u.OPEN_JOS||0)+1});
    if(b.action==="breakdown"){ u.STATUS="BREAKDOWN"; u.IN_SERVICE=false; u.AVAILABLE=false; }
    return resp(200,JSON.stringify({ok:true,data:{JO_NO:jo,STATUS:u.STATUS}}));
  }
  // The Index file as the server reads it (for the logo). In the browser test pages it is the page itself.
  g.__pdfs=[]; g.__indexHtml="";
  // a page that is served: the settings doGet puts on it are kept, so that a test can look at them
  const page=(o)=>{ o.meta={}; o.setTitle=(t)=>{ o.title=t; return o; }; o.addMetaTag=(k,v)=>{ o.meta[k]=v; return o; }; o.setXFrameOptionsMode=(m)=>{ o.frame=m; return o; }; o.setFaviconUrl=(u)=>{ if(!/^https?:\/\/\S+$/.test(u)) throw new Error('Invalid argument: iconUrl'); o.favicon=u; return o; }; return o; };
  g.HtmlService={ XFrameOptionsMode:{ ALLOWALL:"ALLOWALL" },
    createHtmlOutputFromFile:(f)=>{ if(f==="PlacesData"){ if(g.__placesB64==null){ if(typeof g.__req==="function") g.__placesB64=g.__req("fs").readFileSync(g.__req("path").join(process.cwd(),"../app/PlacesData.html"),"utf8"); else throw new Error("No HTML file named PlacesData was found."); } return page({ file:f, getContent:()=>g.__placesB64 }); }
      return page({ file:f, getContent:()=>g.__indexHtml||(typeof document!=="undefined"?document.documentElement.outerHTML:"") }); },
    createHtmlOutput:(h)=>page({ getContent:()=>h, getAs:(t)=>g.Utilities.newBlob(h,"text/html","page.html").getAs(t) }) };
  // update 84: ContentService for doPost and the raw app page
  g.ContentService={ MimeType:{ TEXT:"TEXT", JSON:"JSON" }, createTextOutput:(t)=>{ const o={ t:String(t), mime:"TEXT", setMimeType(m){ o.mime=m; return o; }, getContent(){ return o.t; }, getMimeType(){ return o.mime; } }; return o; } };
  // Gmail (update 103): threads in memory. __gm.reply(thread id, from, body, o) is an answer of a line; __gm.fresh(...) one that came as a new email.
  { let gn=0; const G=g.__gm={ get me(){ return String(g.__owner).toLowerCase(); }, threads:[], sent:[], fail:'' };
    const adr=x=>(String(x).toLowerCase().match(/[^\s<>,]+@[^\s<>,]+/g)||[]);
    const msg=(th,o)=>{ const m={ getId:()=>o.id, getThread:()=>th, getFrom:()=>o.from, getTo:()=>o.to||'', getSubject:()=>o.subject, getPlainBody:()=>o.body, getDate:()=>o.date, isDraft:()=>!!o.draft,
        getHeader:n=>(o.headers||{})[n]||'', getAttachments:()=>o.att||[],
        replyAll:(body,x)=>{ if(G.fail) throw new Error(G.fail); const to=adr(o.from).concat(adr(o.to)).filter((e,i,l)=>e!==G.me&&l.indexOf(e)===i).join(','); const r=msg(th,{ id:'m'+(++gn), from:G.me, to, subject:'Re: '+o.subject, body, date:new Date() }); th.ms.push(r); G.sent.push({ to, subject:'Re: '+o.subject, body, thread:th.id, opt:x }); g.__mailQuota--; return r; } }; return m; };
    const thread=()=>{ const th={ id:'t'+(++gn), ms:[], getId:()=>th.id, getMessages:()=>th.ms.slice() }; G.threads.push(th); return th; };
    G.reply=(tid,from,body,o)=>{ const th=G.threads.find(t=>t.id===tid); th.ms.push(msg(th,Object.assign({ id:'m'+(++gn), from, to:G.me, subject:'Re: '+th.ms[0].getSubject(), body, date:new Date() },o||{}))); };
    G.fresh=(from,subject,body)=>{ const th=thread(); th.ms.push(msg(th,{ id:'m'+(++gn), from, to:G.me, subject, body, date:new Date() })); };
    g.GmailApp={ getAliases:()=>{ if(G.denied) throw new Error('no permission'); return []; }, getThreadById:id=>G.threads.find(t=>t.id===id)||null,
      search:q=>{ G.q=q; const f=adr((q.match(/from:\(([^)]*)\)/)||['',''])[1].replace(/ OR /g,',')); return G.threads.filter(t=>t.ms.some(m=>adr(m.getFrom()).some(e=>f.includes(e)))); },
      createDraft:(to,subject,body,opt)=>({ send:()=>{ if(G.fail) throw new Error(G.fail); const th=thread(), m=msg(th,{ id:'m'+(++gn), from:G.me, to:to+(opt&&opt.cc?','+opt.cc:''), subject, body, date:new Date() }); th.ms.push(m); G.sent.push({ to, subject, body, thread:th.id, opt }); g.__mailQuota--; return m; } }) }; }
  g.__mail=[]; g.__mailQuota=100; g.MailApp={ sendEmail:(to,subj,body)=>{ g.__mail.push({to,subj,body}); g.__mailQuota--; }, getRemainingDailyQuota:()=>g.__mailQuota };
  g.Logger={ log(){} };
  g.__triggers=[]; g.__appUrl="https://script.google.com/macros/s/TEST/exec"; g.ScriptApp={ getOAuthToken:()=>"test-token", WeekDay:{SUNDAY:'SUNDAY'}, getService:()=>({getUrl:()=>g.__appUrl}), getProjectTriggers:()=>g.__triggers.map((n,i)=>({getHandlerFunction:()=>n, getUniqueId:()=>"trg-"+(7001+i)+"-"+n, getTriggerSourceId:()=>null}))
      .concat(g.__sheetTriggers.map(t=>({getHandlerFunction:()=>t.fn, getUniqueId:()=>t.uid, getTriggerSourceId:()=>t.src}))),
    deleteTrigger:(t)=>{ const u=t.getUniqueId(), i=g.__sheetTriggers.findIndex(x=>x.uid===u); if(i>-1) g.__sheetTriggers.splice(i,1); else { const j=g.__triggers.findIndex((n,k)=>"trg-"+(7001+k)+"-"+n===u); if(j>-1) g.__triggers.splice(j,1); } },
    newTrigger:(n)=>{ let src=null, change=false; const o={ timeBased:()=>o, everyMinutes:()=>o, everyDays:()=>o, onWeekDay:()=>o, atHour:()=>o,
      forSpreadsheet:(id)=>{ if(g.__noTriggerFor&&g.__noTriggerFor===id) throw new Error("You do not have permission to access the requested document."); src=String(id); return o; }, onChange:()=>{ change=true; return o; },
      create:()=>{ if(src){ if(!change) throw new Error("mock: a spreadsheet trigger needs onChange()"); g.__sheetTriggers.push({ fn:n, src:src, uid:"trg-s"+(++g.__sheetTriggerN)+"-"+n }); } else g.__triggers.push(n); } }; return o; } };
  g.__sheetTriggers=[]; g.__sheetTriggerN=0;      // the "On change" triggers of spreadsheets: { fn, src (the id of the spreadsheet), uid }
})(window);
