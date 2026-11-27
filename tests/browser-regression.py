import sys, threading, functools, http.server, pathlib, os
from playwright.sync_api import sync_playwright, expect
root=pathlib.Path(sys.argv[1]).resolve()
entry=sys.argv[2] if len(sys.argv)>2 else '/confi.html'
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
h=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=h.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{h.server_port}'
fixture=pathlib.Path(__file__).with_name('browser-fixture.js').read_text()
leaf=pathlib.Path(os.environ.get('LEAFLET_DIST','node_modules/leaflet/dist'))
errors=[]; failures=[]; passed=[]
with sync_playwright() as pw:
 executable=os.environ.get('CHROMIUM_PATH','')
 browser=pw.chromium.launch(executable_path=executable if os.path.isfile(executable) else None,args=['--no-sandbox'])
 def page(mock=True, api=True, mobile=False, role='administrador', suspended=False, prefix=''):
  ctx=browser.new_context(accept_downloads=True,viewport={'width':390,'height':844} if mobile else {'width':1440,'height':940})
  ctx.add_init_script(f"window.qaRole={role!r};window.qaSuspended={'true' if suspended else 'false'};")
  def route(r):
   u=r.request.url
   if '/api/team/me' in u: return r.fulfill(json={'uid':'qa-admin','name':'Administración QA','role':role,'active':not suspended,'ancestorUids':[]} if api else {'error':'no backend'},status=200 if api else 404)
   if '/api/team/users' in u: return r.fulfill(json={'users':[]})
   if mock and '/config/firebase-config.js' in u: return r.fulfill(body='window.RPM_FIREBASE_CONFIG={apiKey:"qa-only",projectId:"qa-only"};',content_type='application/javascript')
   if u.startswith(base): return r.continue_()
   if mock and 'firebase-app-compat.js' in u: return r.fulfill(body=fixture,content_type='application/javascript')
   if mock and 'gstatic.com' in u: return r.fulfill(body='',content_type='application/javascript')
   if 'unpkg.com/leaflet@1.9.4/dist/' in u:
    f=leaf/u.split('/dist/',1)[1]
    if f.is_file(): return r.fulfill(path=str(f))
   return r.abort()
  ctx.route('**/*',route);p=ctx.new_page();p.set_default_timeout(3500)
  p.on('pageerror',lambda e:errors.append(str(e)))
  return p
 def run(label,f):
  try: f();passed.append(label);print('PASS',label,flush=True)
  except Exception as e: failures.append(label);print('FAIL',label,str(e)[:1600],flush=True)
 def login(p,password='fixture-only', expect_success=True):
  p.fill('#loginForm input[type=email]','qa@example.invalid')
  p.fill('#loginForm input[type=password]',password)
  p.click('#loginForm [type=submit]')
  if expect_success: expect(p.locator('#authGate')).to_be_hidden(timeout=3000)
 def goto(p,path=entry): p.goto(base+path)
 def modal(p,id): return p.locator('#'+id+'.open')
 def quick(p,action,mid=None):
  p.click('#newAction'); p.locator(f'[data-standalone-action="{action}"]').click()
  if mid: expect(modal(p,mid)).to_be_visible(timeout=3500)
 def fill(p,form,d):
  for k,v in d.items():
   l=p.locator(f'#{form} [name="{k}"]')
   if l.evaluate('(el)=>el.tagName')=='SELECT':
    if not l.is_visible():
     l.evaluate('(el,v)=>{el.value=v;el.dispatchEvent(new Event("change",{bubbles:true}));}',v)
    else: l.select_option(v)
   else:l.fill(v)
 def submit(p,form,mid): p.locator(f'#{form} [type=submit]').click();expect(modal(p,mid)).to_be_hidden(timeout=3800)
 def has_record(p,collection,name,field='name'):
  return p.evaluate('([c,n,f])=>Object.values(window.qaData[c]||{}).some(r=>r[f]===n)',[collection,name,field])
 def wait_record(p,c,n,f='name'):
  p.wait_for_function('([c,n,f])=>Object.values(window.qaData[c]||{}).some(r=>r[f]===n)',arg=[c,n,f])
 pp=page();goto(pp,'/index.html')
 def portal():
  expect(pp.locator('#publicResultCount')).to_contain_text('2 propiedades')
  expect(pp.locator('#publicGeoMap .leaflet-marker-icon')).to_have_count(2)
  assert pp.locator('script[src*="assets/vendor/leaflet/leaflet.js"]').count()
  pp.locator('[data-scroll=mapa]').click()
  pp.wait_for_function("document.querySelector('#mapa').getBoundingClientRect().top < innerHeight/2")
  pp.fill('#propertySearch','Casa QA')
  expect(pp.locator('#publicResultCount')).to_contain_text('1 propiedad')
  pp.click('#clearPublicFilters')
  expect(pp.locator('#publicResultCount')).to_contain_text('2 propiedades')
  pp.locator('button[aria-label="Ver detalle de Casa QA"]').click()
  expect(modal(pp,'propertyDetailModal')).to_contain_text('Casa QA')
  pp.locator('#propertyDetailModal .modal-close').click()
  assert not pp.locator('a[href*="confi.html"],a[href*="/rpm/"],#authGate,#newAction').count()
 run('Catálogo: filtro, restauración, detalle y marcadores',portal)
 def lead():
  pp.locator('.property-card').filter(has_text='Casa QA').locator('.interest-button').click()
  fill(pp,'leadForm',{'name':'Interés QA','phone':'3780000088','message':'Ficha de prueba'})
  pp.check('#leadForm input[name=consent]')
  submit(pp,'leadForm','leadModal')
  assert has_record(pp,'publicLeads','Interés QA')
  urls=pp.evaluate('qaOpened')
  assert any(x.startswith('https://wa.me/523782043784?text=') for x in urls),urls
 run('Interesados: alta simulada antes de WhatsApp oficial',lead)
 p=page();goto(p)
 def signin():
  expect(p.locator('#authGate')).to_be_visible()
  assert p.locator('.app-shell').evaluate('(e)=>e.inert')
  login(p,'incorrecta',False)
  expect(p.locator('#authError')).to_contain_text('no son correctos')
  login(p)
  assert not p.locator('.app-shell').evaluate('(e)=>e.inert')
  expect(p.locator('#newAction')).to_be_visible()
  expect(p.locator('.version-badge')).to_have_text('V12.2.8')
  assert not p.locator('a[href$="index.html"],#portalView').count()
 run('Acceso interno: bloqueo, credencial inválida, ingreso, marca y ruta',signin)
 def no_background_write():
  p.wait_for_function("document.querySelector('#rpmPropertiesBody').textContent.includes('Casa QA')")
  assert p.evaluate('qaWrites.length')==0,p.evaluate('qaWrites')
  assert p.evaluate('!!qaData.publicProperties.keep')
 run('Entrar al RPM no escribe ni limpia el catálogo',no_background_write)
 def menu():
  p.click('#newAction')
  expect(p.locator('#quickActionGrid button')).to_have_count(11)
  p.keyboard.press('Escape')
  expect(modal(p,'quickActionModal')).to_be_hidden()
  expect(p.locator('#newAction')).to_be_focused()
 run('Menú de 11 acciones, Escape y foco',menu)
 def create_property():
  quick(p,'property','propertyModal')
  expect(p.locator('#propertyModal .leaflet-container')).to_be_visible()
  fill(p,'propertyForm',{'name':'Inmueble QA','zone':'Zona QA','price':'1200000','owner':'Solo interno QA','locationPrivacy':'private','latitude':'20.817','longitude':'-102.762'})
  p.check('#propertyForm input[name=published]')
  submit(p,'propertyForm','propertyModal')
  wait_record(p,'properties','Inmueble QA')
  wait_record(p,'publicProperties','Inmueble QA')
  assert p.evaluate("Object.values(qaData.publicProperties).filter(x=>x.name==='Inmueble QA').every(x=>x.owner===undefined && x.latitude===undefined)")
 run('Propiedad: alta y proyección sin propietario ni ubicación privada',create_property)
 def create_dev():
  quick(p,'development','developmentModal')
  fill(p,'developmentForm',{'name':'Desarrollo nuevo QA','city':'Tepatitlán'})
  submit(p,'developmentForm','developmentModal')
  wait_record(p,'developments','Desarrollo nuevo QA')
 run('Desarrollo: alta',create_dev)
 def create_unit():
  quick(p,'unit','unitModal');fill(p,'unitForm',{'developmentId':'d1','name':'Unidad QA'});submit(p,'unitForm','unitModal');wait_record(p,'developmentUnits','Unidad QA')
 run('Unidad: alta vinculada',create_unit)
 def create_zone():
  quick(p,'zone','zoneModal');fill(p,'zoneForm',{'name':'Zona QA','municipality':'Tepatitlán'});submit(p,'zoneForm','zoneModal');wait_record(p,'zones','Zona QA')
 run('Zona: alta',create_zone)
 def create_crm():
  quick(p,'crm','crmContactModal')
  fill(p,'crmContactForm',{'name':'Nuevo prospecto QA','phone':'3780000012'})
  submit(p,'crmContactForm','crmContactModal')
  wait_record(p,'crmContacts','Nuevo prospecto QA')
  assert p.evaluate("Object.values(qaData.crmContacts).find(x=>x.name==='Nuevo prospecto QA').teamPath.includes('qa-admin')")
 run('CRM: alta y UID de responsable',create_crm)
 def create_operation():
  quick(p,'operation','operationModal');fill(p,'operationForm',{'contactId':'seed','propertyId':'p1','amount':'100000'});submit(p,'operationForm','operationModal')
  p.wait_for_function("Object.entries(qaData.operations).some(([id,r])=>id!=='o1'&&r.propertyId==='p1'&&r.contactId==='seed')")
 run('Operaciones: alta ligada a prospecto y propiedad',create_operation)
 def create_collection():
  quick(p,'collection','collectionAccountModal');fill(p,'collectionAccountForm',{'operationId':'o1','totalAmount':'10000','dueDate':'2026-12-20'});submit(p,'collectionAccountForm','collectionAccountModal')
  p.wait_for_function("Object.values(qaData.collections).some(r=>r.operationId==='o1')")
 run('Cobranza: alta de cuenta',create_collection)
 def internal_map():
  p.click('[data-panel=mapsPanel]')
  expect(p.locator('#rpmMap .leaflet-marker-icon')).to_have_count(3)
  p.click('#mapEntityFilter + .rpm-select .rpm-select__trigger');p.click('#mapEntityFilter + .rpm-select [data-value=zone]')
  expect(p.locator('#rpmMap .leaflet-marker-icon')).to_have_count(1)
  p.click('#mapEntityFilter + .rpm-select .rpm-select__trigger');p.click('#mapEntityFilter + .rpm-select [data-value=development]')
  expect(p.locator('#rpmMapStatus')).to_contain_text('No hay registros con coordenadas')
 run('Mapas y zonas: pines, filtro por zona y aviso sin coordenadas',internal_map)
 def expediente():
  p.click('[data-panel=documentsPanel]')
  p.click('[data-operation-id=o1]')
  expect(modal(p,'operationDetailModal')).to_be_visible()
  p.locator('[data-op-doc="0"]').check()
  p.wait_for_function("qaData.operations.o1.checklist?.[0]===true")
  expect(p.locator('.operation-history')).to_contain_text('Documento Identificación del cliente: completo')
  p.click('#rpm68OpPdf')
  assert p.evaluate("qaOpened.some(x=>x.includes('Estado de expediente'))")
  p.click('#operationRegisterAction')
  expect(modal(p,'operationDetailModal')).to_be_hidden()
  expect(modal(p,'crmDetailModal')).to_be_visible()
  p.fill('#crmActivityForm [name=summary]','Seguimiento expediente QA')
  p.evaluate('window.qaDenyWrites=true')
  p.click('#crmActivityForm [type=submit]')
  expect(p.locator('#actionStatus')).to_contain_text('Firebase rechazó el permiso')
  assert not p.evaluate("Object.values(qaData.crmActivities).some(x=>x.summary==='Seguimiento expediente QA')")
  p.evaluate('window.qaDenyWrites=false')
  p.click('#crmActivityForm [type=submit]')
  expect(p.locator('.crm-timeline')).to_contain_text('Seguimiento expediente QA')
  assert p.evaluate("Object.values(qaData.crmActivities).some(x=>x.operationId==='o1'&&x.contactId==='seed')")
  p.click('#crmBackOperation')
  expect(modal(p,'operationDetailModal')).to_be_visible()
 run('Expediente: checklist legado, PDF, acción vinculada y error de permisos',expediente)
 def pay():
  p.click('#operationRegisterPayment')
  expect(modal(p,'collectionPaymentModal')).to_be_visible()
  expect(modal(p,'operationDetailModal')).to_be_hidden()
  p.click('#collectionPaymentForm [data-close-collection-payment]')
  expect(modal(p,'operationDetailModal')).to_be_visible()
  p.click('#operationRegisterPayment')
  expect(modal(p,'collectionPaymentModal')).to_be_visible()
  fill(p,'collectionPaymentForm',{'amount':'1000','reference':'Abono QA'})
  p.evaluate('window.qaDenyWrites=true; window.qaOpened=[]')
  p.click('#collectionPaymentForm [type=submit]')
  expect(p.locator('#paymentStatus')).to_contain_text('Firebase rechazó el permiso')
  assert p.evaluate("Object.keys(qaData.collectionPayments).length===0")
  p.evaluate('window.qaDenyWrites=false')
  submit(p,'collectionPaymentForm','collectionPaymentModal')
  wait_record(p,'collectionPayments','Abono QA','reference')
  assert p.evaluate("Object.keys(qaData.collectionPayments).length===1 && Object.values(qaData.collections)[0].status==='Parcial' && qaOpened.length===0")
  expect(modal(p,'operationDetailModal')).to_be_visible()
  p.click('[data-close-operation-detail]')
  p.click('[data-panel=collectionsPanel]')
  p.locator('[data-col-detail]').first.click()
  expect(modal(p,'collectionDetailModal')).to_contain_text('Abono QA')
  expect(modal(p,'collectionDetailModal')).to_contain_text('9,000.00')
  p.locator('[data-rpm68-receipt]').click()
  assert p.evaluate("qaOpened.some(x=>x.includes('Comprobante de abono'))")
  p.click('#payCollectionCurrent')
  expect(modal(p,'collectionPaymentModal')).to_be_visible()
  p.click('#collectionPaymentForm [data-close-collection-payment]')
  expect(modal(p,'collectionDetailModal')).to_be_visible()
  p.click('[data-close-collection-detail]')
 run('Abono: expediente y cobranza, rechazo, guardado, saldo, historial y PDF',pay)
 def guard_payment():
  p.click('[data-panel=documentsPanel]')
  p.click('[data-operation-id=o1]')
  p.evaluate("window.qaSavedAccounts={...qaData.collections};Object.keys(qaData.collections).forEach(k=>delete qaData.collections[k])")
  p.click('#operationRegisterPayment')
  expect(p.locator('#operationActionStatus')).to_contain_text('No hay una cuenta activa')
  p.evaluate("Object.assign(qaData.collections,qaSavedAccounts);qaData.collections.extra={operationId:'o1',contactName:'Otro saldo',propertyName:'Otra cuenta',totalAmount:500,status:'Pendiente'}")
  p.click('#operationRegisterPayment')
  expect(p.locator('#operationLinkedAccounts button')).to_have_count(2)
  p.locator('#operationLinkedAccounts button').filter(has_text='Otra cuenta').click()
  expect(modal(p,'collectionPaymentModal')).to_be_visible()
  fill(p,'collectionPaymentForm',{'amount':'500','reference':'Exceso QA'})
  p.evaluate("qaData.collectionPayments.other={accountId:'extra',amount:400}")
  p.click('#collectionPaymentForm [type=submit]')
  expect(p.locator('#paymentStatus')).to_contain_text('supera el saldo actualizado')
  assert not has_record(p,'collectionPayments','Exceso QA','reference')
  p.click('#collectionPaymentForm [data-close-collection-payment]')
  p.click('[data-close-operation-detail]')
 run('Abono: sin cuenta, elección entre dos y validación del saldo actualizado',guard_payment)
 def del_contact():
  p.click('[data-panel=crmPanel]')
  p.locator('[data-crm-id]:not([data-crm-id="seed"])').first.click()
  expect(modal(p,'crmDetailModal')).to_be_visible()
  p.once('dialog',lambda d:d.dismiss());p.click('#crmDeleteCurrent')
  assert p.evaluate("Object.values(qaData.crmContacts).every(c=>!c.deleted)")
  dialogues=[]
  def both(d):
   dialogues.append(d.type)
   if d.type=='prompt':d.accept('ELIMINAR')
   else:d.accept()
  p.on('dialog',both);p.click('#crmDeleteCurrent')
  p.wait_for_function("Object.values(qaData.crmContacts).some(c=>c.deleted)")
  p.remove_listener('dialog',both)
  assert dialogues==['confirm','prompt'],dialogues
  assert p.evaluate("Object.values(qaData.crmActivities).some(a=>a.type==='Eliminación lógica')")
 run('CRM: cancelar paso 1, confirmar dos pasos y conservar historial',del_contact)
 def download(action,ext):
  with p.expect_download(timeout=4500) as d: quick(p,action)
  assert d.value.suggested_filename.endswith(ext),d.value.suggested_filename
  return d.value
 def extras():
  quick(p,'automation');expect(p.locator('#toast')).to_contain_text('Revisión de automatizaciones completada')
  download('report','.csv')
  quick(p,'audit');expect(p.locator('#toast')).to_be_visible()
  download('backup','.json')
 run('Automatizaciones, CSV, diagnóstico y respaldo JSON',extras)
 def logout():
  p.click('#logoutDemo');expect(p.locator('#authGate')).to_be_visible()
  assert p.locator('.app-shell').evaluate('(e)=>e.inert')
 run('Cerrar sesión vuelve a bloquear',logout)
 def no_team():
  x=page(api=False);goto(x);login(x);quick(x,'crm','crmContactModal')
  assert x.locator('#crmAssigneeSelect').input_value()=='qa-admin'
 run('Sin /api/team: CRM conserva el perfil verificado de la sesión',no_team)
 def denied():
  x=page(suspended=True);goto(x);login(x,expect_success=False)
  expect(x.locator('#authError')).to_contain_text('suspendida')
  assert x.locator('.app-shell').evaluate('(e)=>e.inert')
 run('Perfil suspendido: acceso bloqueado',denied)
 def ro():
  x=page(role='consulta');goto(x);login(x);x.click('#newAction')
  assert set(x.locator('[data-standalone-action]').evaluate_all("(items)=>items.map(x=>x.dataset.standaloneAction)"))=={'report','audit','automation'}
  x.keyboard.press('Escape')
  x.click('[data-panel=documentsPanel]')
  x.click('[data-operation-id=o1]')
  assert x.locator('#operationRegisterPayment,#operationRegisterAction').count()==0
  expect(x.locator('[data-op-doc="0"]')).to_be_disabled()
 run('Rol de consulta: sin altas rápidas ni respaldo',ro)
 def sdk_failure():
  x=page(mock=False);goto(x);expect(x.locator('#authGate')).to_be_visible()
  expect(x.locator('#authError')).to_contain_text('No se pudo iniciar el servicio')
  expect(x.locator('#loginForm [type=submit]')).to_be_disabled()
  assert x.locator('.app-shell').evaluate('(e)=>e.inert')
 run('Firebase no disponible: bloqueado y mensaje accionable',sdk_failure)
 def mobile():
  x=page(mobile=True);goto(x);login(x);x.click('#newAction')
  expect(modal(x,'quickActionModal')).to_be_visible()
  assert x.evaluate('document.documentElement.scrollWidth <= innerWidth + 2')
  pass  # Capturas opcionales sólo en el equipo de pruebas.
  x.locator('[data-standalone-action=crm]').click()
  expect(modal(x,'crmContactModal')).to_be_visible()
  pass
 run('Móvil 390 px: menú usable y formulario CRM',mobile)
 browser.close()
print('EXCEPCIONES JS',errors)
print('TOTAL',len(passed),'passed;',len(failures),'failed')
if failures or errors:sys.exit(1)
