(() => {
 const profile={name:'Administración QA',role:window.qaRole||'administrador',active:!window.qaSuspended,uid:'qa-admin',ancestorUids:[]};
 const prop={name:'Casa QA',type:'Casa',operation:'Venta',price:'1200000',zone:'Centro',active:true,published:true,latitude:20.81,longitude:-102.76};
 const data={users:{'qa-admin':profile},properties:{p1:prop},publicProperties:{p1:{...prop},keep:{...prop,name:'Publicación independiente QA'}},developments:{d1:{name:'Desarrollo QA',active:true}},publicDevelopments:{},crmContacts:{seed:{name:'Prospecto QA',phone:'3780000011',stage:'Nuevo',teamPath:['qa-admin'],ownerUid:'qa-admin',active:true}},operations:{o1:{contactId:'seed',contactName:'Prospecto QA',type:'Venta',status:'Abierta',propertyName:'Casa QA',ownerUid:'qa-admin',teamPath:['qa-admin'],history:{}}},zones:{z1:{name:'Zona inicial QA',latitude:20.814,longitude:-102.752,active:true}},developmentUnits:{},crmActivities:{},publicSettings:{},collections:{},collectionPayments:{}};
 window.qaData=data; window.qaWrites=[];
 let next=1;
 const ds=(id,d)=>({id,exists:!!d,data:()=>d});
 const col=n=>{
  const rows=data[n]??(data[n]={});let preds=[],max=Infinity;
  const ref={where:(k,op,v)=>{preds.push(d=>op==='=='?d[k]===v:op==='array-contains'?d[k]?.includes(v):true);return ref;},orderBy:()=>ref,limit:v=>{max=v;return ref;},get:async()=>{const docs=Object.entries(rows).filter(([id,d])=>preds.every(f=>f(d))).slice(0,max).map(([i,d])=>ds(i,d));return {docs,empty:!docs.length,size:docs.length,forEach:f=>docs.forEach(f)}},doc:(i='new-'+next++)=>({id:i,get:async()=>ds(i,rows[i]),set:async(v,o)=>{qaWrites.push(['set',n,i]);rows[i]=o?.merge?{...rows[i],...v}:v},update:async(v)=>{qaWrites.push(['update',n,i]);if(!rows[i])throw Error('QA doc missing '+i);Object.assign(rows[i],v)},delete:async()=>{qaWrites.push(['delete',n,i]);delete rows[i]}}),add:async(v)=>{qaWrites.push(['add',n]);const i='new-'+next++;rows[i]=v;return {id:i}}};return ref;
 };
 const db={collection:col,runTransaction:async f=>{const b=db.batch(); const r=await f({...b,get:doc=>doc.get()}); await b.commit();return r;},batch:()=>{const q=[];return {set:(r,d)=>q.push(()=>r.set(d)),update:(r,d)=>q.push(()=>r.update(d)),delete:r=>q.push(()=>r.delete()),commit:async()=>{if(window.qaDenyWrites)throw {code:'permission-denied'}; for(const f of q)await f()}}}};
 const auth={currentUser:null,cb:null,setPersistence:async()=>{},onAuthStateChanged(f){this.cb=f;queueMicrotask(()=>f(null));},async signInWithEmailAndPassword(email,p){if(p!=='fixture-only')throw {code:'auth/invalid-credential'};this.currentUser={uid:'qa-admin',email,getIdToken:async()=> 'qa-token'};await this.cb(this.currentUser);},async signOut(){this.currentUser=null;await this.cb(null)}};
 const firestore=()=>db;firestore.Timestamp={now:()=>new Date().toISOString()};firestore.FieldValue={serverTimestamp:()=>new Date().toISOString()};
 const authFactory=()=>auth;authFactory.Auth={Persistence:{LOCAL:'local',SESSION:'session'}};
 window.firebase={apps:[],initializeApp:()=>({}),firestore,auth:authFactory};
 const open=window.open;window.qaOpened=[];window.open=function(url,...args){if(url!==undefined){window.qaOpened.push(url);if(url===''||url==='about:blank')return {document:{body:{},write:html=>qaOpened.push(html),close(){}},location:{replace:x=>qaOpened.push(x)},focus(){},close(){this.closed=true;}};return null;}return open.call(this,url,...args);};
})();
