'use strict';
const path=require('node:path'),express=require('../backend/node_modules/express');
const app=require('../backend/server.cjs');
const admin=require('../backend/node_modules/firebase-admin');
const root=path.resolve(__dirname,'..');
const {GCLOUD_PROJECT,FIRESTORE_EMULATOR_HOST,FIREBASE_AUTH_EMULATOR_HOST,QA_PORT='9270'}=process.env;
function endpoint(host){if(!/^127\.0\.0\.1:\d+$/.test(host||''))throw Error('Sólo emuladores locales');return Number(host.split(':')[1]);}
if(!/^demo-/.test(GCLOUD_PROJECT||''))throw Error('Sólo proyecto demo');
const authPort=endpoint(FIREBASE_AUTH_EMULATOR_HOST),dbPort=endpoint(FIRESTORE_EMULATOR_HOST);
app.get('/config/firebase-config.js',(_q,r)=>r.type('text/javascript').send(`
window.RPM_FIREBASE_CONFIG={apiKey:'fake-demo-key',authDomain:'demo-rpm128.firebaseapp.com',projectId:${JSON.stringify(GCLOUD_PROJECT)},appId:'1:123:web:abc'};
{
 const init=window.firebase.initializeApp;
 window.firebase.initializeApp=function(...args){
  const a=init.apply(this,args);
  if(typeof a.auth==='function')a.auth().useEmulator('http://127.0.0.1:${authPort}',{disableWarnings:true});
  a.firestore().useEmulator('127.0.0.1',${dbPort});
  return a;
 };
}
`));
app.use('/assets',express.static(path.join(root,'assets')));
app.use('/src',express.static(path.join(root,'src')));
for(const file of ['index.html','confi.html'])app.get('/'+file,(_q,r)=>r.sendFile(path.join(root,file)));
async function seed(){
 const auth=admin.auth(),db=admin.firestore();
 const users=[
  {uid:'qa-admin',email:'admin@example.test',role:'administrador',name:'Administración QA',ancestorUids:[]},
  {uid:'qa-broker-a',email:'broker-a@example.test',role:'broker',name:'Broker Norte',ancestorUids:['qa-admin']},
  {uid:'qa-broker-b',email:'broker-b@example.test',role:'broker',name:'Broker Sur',ancestorUids:['qa-admin']},
  {uid:'qa-consultor-a',email:'supervisor-a@example.test',role:'consultor',name:'Supervisor Norte',ancestorUids:['qa-admin','qa-broker-a'],rootBrokerUid:'qa-broker-a'},
  {uid:'qa-consultor-b',email:'supervisor-b@example.test',role:'consultor',name:'Supervisor Sur',ancestorUids:['qa-admin','qa-broker-b'],rootBrokerUid:'qa-broker-b'},
  {uid:'qa-reader',email:'consulta@example.test',role:'consulta',name:'Consulta QA',ancestorUids:[]}
 ];
 for(const u of users){
  await auth.createUser({uid:u.uid,email:u.email,password:'Fixture-QA-123!',displayName:u.name});
  await db.collection('users').doc(u.uid).set({...u,active:true,status:'activo'});
 }
 for(const collection of ['properties','publicProperties']){
  for(const [id,name,lat] of [['casa-a','Casa piloto Norte',20.81],['casa-b','Casa piloto Sur',20.84]]){
   await db.collection(collection).doc(id).set({name,type:'Casa',operation:'Venta',status:'Disponible',published:true,active:true,zone:'Centro',price:'100000',latitude:lat,longitude:-102.76});
  }
 }
 console.log('Fixtures cargadas.');
}
(async()=>{
 if(process.argv.includes('--seed'))await seed();
 app.listen(Number(QA_PORT),'127.0.0.1',()=>console.log('QA ready '+QA_PORT));
})().catch(e=>{console.error(e);process.exitCode=1;});
