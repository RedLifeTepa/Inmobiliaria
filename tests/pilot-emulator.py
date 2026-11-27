"""Pilot browser test. All network outside the three local QA services is blocked."""
import sys, os, pathlib, re
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright, expect
base='http://127.0.0.1:'+os.environ.get('QA_PORT','9270')
auth='http://'+os.environ['FIREBASE_AUTH_EMULATOR_HOST']
db='http://'+os.environ['FIRESTORE_EMULATOR_HOST']
sdk=pathlib.Path(os.environ['FIREBASE_WEB_DIST'])
secret='Fixture-QA-123!'
admin='admin@example.test'
seller_a='seller-a@example.test'
seller_b='seller-b@example.test'
errors=[]
def ok(msg): print('PASS',msg,flush=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,args=['--no-sandbox'])
 def page(mobile=False):
  c=browser.new_context(viewport={'width':390,'height':844} if mobile else {'width':1400,'height':940})
  def route(r):
   u=r.request.url
   if any(u.startswith(x+'/') for x in [base,auth,db]): return r.continue_()
   if 'www.gstatic.com/firebasejs/10.12.2/' in u:
    f=sdk/u.rsplit('/',1)[1]
    if f.is_file():return r.fulfill(path=str(f),content_type='application/javascript')
   return r.abort()
  c.route('**/*',route)
  p=c.new_page();p.set_default_timeout(10000);p.on('pageerror',lambda err:errors.append(str(err)));p.on('console',lambda m: print('BROWSER',m.text[:500],flush=True) if m.type=='error' and ('load' in m.text or 'error' in m.text) and 'net::' not in m.text else None)
  return p
 def sign(p,email,password=secret,good=True):
  p.goto(base+'/confi.html')
  p.fill('#loginForm input[type=email]',email);p.fill('#loginForm input[type=password]',password)
  p.click('#loginForm [type=submit]')
  if good:expect(p.locator('#authGate')).to_be_hidden(timeout=15000)
  else:expect(p.locator('#authError')).to_contain_text(re.compile('suspendida|no son correctos|deshabilitada'),timeout=15000)
 def nav(p,name): p.locator(f'.nav-item[data-panel={name}]').click()
 def open_modal(p,mid):expect(p.locator('#'+mid+'.open')).to_be_visible(timeout=15000)
 def close_modal(p,mid):expect(p.locator('#'+mid+'.open')).to_be_hidden(timeout=15000)
 def fill(p,form,**fields):
  for name,value in fields.items():
   el=p.locator(f'#{form} [name={name}]')
   if el.evaluate('e=>e.tagName')=='SELECT':
    if el.is_visible():el.select_option(value)
    else:
     box=p.locator(f'#{form} [name={name}] + .rpm-select')
     box.locator('.rpm-select__trigger').click()
     box.locator('[data-value]').filter(has_text='').evaluate_all("(items,v)=>items.find(i=>i.dataset.value===v).click()",value)
   else:el.fill(value)
 def submit(p,form):p.click(f'#{form} [type=submit]')
 def scoped_visible(p,north,south):
  for panel,selector in [('crmPanel','#crmKanban'),('documentsPanel','#operationsList'),('collectionsPanel','#collectionsList')]:
   nav(p,panel); area=p.locator(selector)
   # Wait for the result belonging to the requested view, not stale DOM.
   expect(area).to_contain_text('Piloto '+('Norte' if north else 'Sur'),timeout=15000)
   expect(area).to_contain_text('Piloto Norte') if north else expect(area).not_to_contain_text('Piloto Norte')
   expect(area).to_contain_text('Piloto Sur') if south else expect(area).not_to_contain_text('Piloto Sur')
 def receipt_and_balance(p):
  nav(p,'collectionsPanel')
  p.locator('.collection-card').filter(has_text='Piloto Norte').locator('[data-col-detail]').click()
  expect(p.locator('#collectionDetailModal')).to_contain_text('75,000.00')
  expect(p.locator('#collectionDetailModal')).to_contain_text('Pago piloto Norte')
  expect(p.locator('[data-rpm68-receipt]')).to_have_count(1)
  p.evaluate("""() => { window.qaPrint='';window.open=()=>({document:{write:h=>window.qaPrint=h,close(){}},focus(){}}) }""")
  p.locator('[data-rpm68-receipt]').click()
  assert 'Comprobante de abono' in p.evaluate('window.qaPrint') and '25,000.00' in p.evaluate('window.qaPrint')
  p.click('[data-close-collection-detail]')
 if '--restore' in sys.argv:
  p=page();sign(p,seller_a);scoped_visible(p,True,False);receipt_and_balance(p)
  nav(p,'crmPanel');p.locator('.crm-contact-card').filter(has_text='Piloto Norte').click()
  expect(p.locator('#crmDetailModal')).to_contain_text('Seguimiento piloto Norte')
  q=page();sign(q,admin);scoped_visible(q,True,True)
  # Assert the defensive rules independently of any visibility filtering in the UI.
  pairs=[['crmContacts','#crmKanban .crm-contact-card','data-crm-id'],['operations','#operationsList [data-operation-id]','data-operation-id'],['collections','#collectionsList [data-col-detail]','data-col-detail']]
  ids=[]
  for coll,sel,attr in pairs:
   loc=q.locator(sel).filter(has_text='Piloto Sur') if coll=='crmContacts' else q.locator(('#operationsList .operation-card' if coll=='operations' else '#collectionsList .collection-card')).filter(has_text='Piloto Sur').locator('['+attr+']')
   ids.append([coll,loc.get_attribute(attr)])
  for coll,doc in ids:
   result=p.evaluate("([c,id])=>rpmDb.collection(c).doc(id).get({source:'server'}).then(()=> 'visible',e=>e.code)",[coll,doc])
   assert result=='permission-denied',(coll,result)
  ok('Las reglas de Firestore deniegan consultas directas de registros de otro equipo')
  z=page();sign(z,seller_b,good=False)
  assert not errors,errors
  ok('Restauración en emuladores limpios: acceso original, suspensión, expediente, historial, saldo y comprobante')
  sys.exit(0)
 p=page();sign(p,admin)
 nav(p,'teamPanel')
 for email,parent,name in [(seller_a,'qa-consultor-a','Vendedor Norte QA'),(seller_b,'qa-consultor-b','Vendedor Sur QA')]:
  fill(p,'teamCreateForm',name=name,email=email,parentUid=parent,role='vendedor')
  with p.expect_response(lambda r:r.request.method=='POST' and r.url==base+'/api/team/users',timeout=20000) as result:
   submit(p,'teamCreateForm')
  res=result.value
  assert res.status==201,(res.status,res.text())
  created=res.json()
  expect(p.locator('#teamActivationLink')).to_have_value(created['activationLink'])
  expect(p.locator('#teamUsersBody')).to_contain_text(name,timeout=15000)
  activation=page()
  url=created['activationLink'].replace('localhost:', '127.0.0.1:')
  assert url.startswith(auth+'/'),url
  code=parse_qs(urlsplit(url).query)['oobCode'][0]
  activation.goto(base+'/confi.html')
  activation.wait_for_function('!!window.rpmFirebaseApp')
  assert activation.evaluate('(v)=>firebase.auth().verifyPasswordResetCode(v)',code)==email
  activation.evaluate('([c,p])=>firebase.auth().confirmPasswordReset(c,p)',[code,secret])
  if email==seller_a:uid_a=created['uid']
  else:uid_b=created['uid']
 ok('E13 alta real mediante API, superior y rol, folio y activación de contraseña en Auth')
 q=page();sign(q,seller_a)
 r=page(mobile=True);sign(r,seller_b)
 ok('E13 ingreso de ambos vendedores con sus propias credenciales, uno en móvil')
 public=page()
 for tag in ['Norte','Sur']:
  public.goto(base+'/index.html')
  expect(public.locator('#publicGeoMap .leaflet-marker-icon')).to_have_count(2,timeout=15000)
  public.locator('.property-card').filter(has_text='Casa piloto '+tag).locator('.interest-button').click()
  fill(public,'leadForm',name='Piloto '+tag,phone='3780000'+('111' if tag=='Norte' else '222'),message='Solicitud ficticia '+tag)
  public.check('#leadForm [name=consent]');submit(public,'leadForm');close_modal(public,'leadModal')
 ok('E08 catálogo anónimo, mapas y dos solicitudes reales en Firestore local; WhatsApp bloqueado')
 for tag,uid in [('Norte',uid_a),('Sur',uid_b)]:
  nav(p,'interestsPanel')
  p.locator('.public-lead-row').filter(has_text='Piloto '+tag).locator('.convert-crm').click()
  open_modal(p,'crmContactModal');fill(p,'crmContactForm',ownerUid=uid)
  submit(p,'crmContactForm');close_modal(p,'crmContactModal')
 ok('E09 Administración asigna cada solicitud al vendedor correspondiente')
 for tag,sp,pid in [('Norte',q,'casa-a'),('Sur',r,'casa-b')]:
  nav(sp,'crmPanel')
  card=sp.locator('.crm-contact-card').filter(has_text='Piloto '+tag)
  try: card.click()
  except Exception:
   print('CRM panel:',sp.locator('#crmKanban').inner_text(),flush=True)
   raise
  open_modal(sp,'crmDetailModal')
  cid=card.get_attribute('data-crm-id')
  fill(sp,'crmActivityForm',summary='Seguimiento piloto '+tag)
  submit(sp,'crmActivityForm')
  expect(sp.locator('.crm-timeline')).to_contain_text('Seguimiento piloto '+tag,timeout=15000)
  sp.click('[data-close-crm-detail]')
  nav(sp,'documentsPanel');sp.click('#newOperation');open_modal(sp,'operationModal')
  fill(sp,'operationForm',contactId=cid,propertyId=pid,amount='100000')
  submit(sp,'operationForm');close_modal(sp,'operationModal')
  op=sp.locator('.operation-card').filter(has_text='Piloto '+tag).locator('[data-operation-id]')
  oid=op.get_attribute('data-operation-id')
  op.click();open_modal(sp,'operationDetailModal')
  sp.locator('[data-op-doc="0"]').check()
  expect(sp.locator('.operation-history')).to_contain_text('Identificación del cliente: completo',timeout=15000)
  sp.click('[data-close-operation-detail]')
  nav(sp,'collectionsPanel');sp.click('#newCollectionAccount');open_modal(sp,'collectionAccountModal')
  fill(sp,'collectionAccountForm',operationId=oid,totalAmount='100000',dueDate='2027-01-15')
  submit(sp,'collectionAccountForm');close_modal(sp,'collectionAccountModal')
  if tag=='Norte':
   nav(sp,'documentsPanel');op.click();sp.click('#operationRegisterPayment');open_modal(sp,'collectionPaymentModal')
   fill(sp,'collectionPaymentForm',amount='25000',reference='Pago piloto Norte')
   submit(sp,'collectionPaymentForm');close_modal(sp,'collectionPaymentModal');open_modal(sp,'operationDetailModal')
   sp.click('[data-close-operation-detail]')
 ok('E09-E11 seguimiento, expediente, checklist, cuenta por cobrar y abono vinculados')
 scoped_visible(q,True,False);scoped_visible(r,False,True);scoped_visible(p,True,True)
 supervisor=page();sign(supervisor,'supervisor-a@example.test');scoped_visible(supervisor,True,False)
 ok('E09-E11 Norte y Sur aislados, supervisor ve su equipo y Administración ve ambos')
 reopened=page();sign(reopened,seller_a);receipt_and_balance(reopened)
 ok('E11 nuevo ingreso: $100,000 − $25,000 = $75,000 y un comprobante')
 nav(p,'teamPanel');p.once('dialog',lambda d:d.accept())
 p.locator('.team-toggle[data-uid="'+uid_b+'"]').click()
 expect(p.locator('#teamUsersBody tr').filter(has_text='Vendedor Sur QA')).to_contain_text('Suspendido',timeout=15000)
 expect(r.locator('#authGate')).to_be_visible(timeout=15000)
 blocked=page();sign(blocked,seller_b,good=False)
 ok('E13 suspensión: bloquea la sesión existente y un nuevo acceso')
 assert not errors,errors
 print('Sin excepciones JS no capturadas.',flush=True)
