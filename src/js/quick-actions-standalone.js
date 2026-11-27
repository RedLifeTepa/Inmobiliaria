/* RPM V12.2.8 · Single quick action controller. */
(() => {
  'use strict';
  const actions = [
    ['property','propertiesPanel','newProperty','Registrar propiedad','Crear un inmueble'],
    ['development','developmentManagerPanel','newDevelopment','Nuevo desarrollo','Registrar un desarrollo'],
    ['unit','developmentManagerPanel','newDevelopmentUnit','Nueva unidad','Agregar unidad a un desarrollo'],
    ['zone','mapsPanel','newZone','Nueva zona','Registrar una zona comercial'],
    ['crm','crmPanel','newCrmContact','Nuevo contacto CRM','Registrar un prospecto'],
    ['operation','documentsPanel','newOperation','Nueva operación','Registrar apartado, venta o renta'],
    ['collection','collectionsPanel','newCollectionAccount','Nueva cuenta por cobrar','Crear cuenta de cobranza'],
    ['automation','automationsPanel','runAutomationCheck','Revisar automatizaciones','Ejecutar comprobación'],
    ['report','reportsPanel','exportExecutiveReport','Exportar reporte','Descargar reporte'],
    ['audit','securityPanel','runSystemAudit','Diagnóstico','Revisar el sistema'],
    ['backup','securityPanel','exportSystemBackup','Respaldo','Descargar copia de seguridad']
  ];
  const preferred = {
    dashboardPanel:['property','crm','operation'],propertiesPanel:['property'],developmentManagerPanel:['development','unit'],
    mapsPanel:['zone'],crmPanel:['crm'],interestsPanel:['crm'],documentsPanel:['operation'],collectionsPanel:['collection'],
    automationsPanel:['automation'],reportsPanel:['report'],securityPanel:['audit','backup'],settingsPanel:['audit']
  };
  const byId = id => document.getElementById(id);
  const modal = () => byId('quickActionModal');
  const writers = new Set(['superadmin','admin','administrador','direccion','broker','consultor','asesor','vendedor','cobranza']);
  const administrative = new Set(['superadmin','admin','administrador']);
  function canRun(a) {
    const profile=window.rpmCurrentProfile;
    if(!profile || document.body.classList.contains('rpm-locked'))return false;
    const nav=document.querySelector(`.nav-item[data-panel="${a[1]}"]`);
    const target=byId(a[2]);
    if(!nav || nav.hidden || nav.disabled || !target || target.disabled || target.hidden)return false;
    if(a[0]==='backup')return administrative.has(profile.role);
    return ['report','audit','automation'].includes(a[0]) || writers.has(profile.role);
  }
  function close(restoreFocus = true) {
    const el=modal(), trigger=byId('newAction');
    if(!el?.classList.contains('open')) return;
    if(restoreFocus)trigger?.focus();else if(el.contains(document.activeElement))document.activeElement.blur();
    el.classList.remove('open');
    el.setAttribute('aria-hidden','true');
    trigger?.setAttribute('aria-expanded','false');
  }
  function open() {
    const el=modal(), grid=byId('quickActionGrid'); if(!el||!grid||!window.rpmCurrentProfile||document.body.classList.contains('rpm-locked')) return;
    const panel=document.querySelector('.rpm-panel.active-panel')?.id||'dashboardPanel';
    const fav=preferred[panel]||[];
    const sorted=actions.filter(canRun).sort((a,b)=>Number(fav.includes(b[0]))-Number(fav.includes(a[0])));
    const ctx=byId('quickActionContext');
    if(ctx)ctx.textContent='Selecciona una acción. Las relacionadas con el módulo actual aparecen primero.';
    grid.replaceChildren();
    sorted.forEach(a=>{
      const button=document.createElement('button'); button.type='button';
      button.className='quick-action-card'+(fav.includes(a[0])?' context-action':'');
      button.dataset.standaloneAction=a[0];
      const icon=document.createElement('span');icon.className='quick-action-icon';icon.textContent='+';
      const info=document.createElement('span'),strong=document.createElement('strong'),small=document.createElement('small');
      strong.textContent=a[3];small.textContent=a[4];info.append(strong,small);button.append(icon,info);grid.append(button);
    });
    if(!sorted.length&&ctx)ctx.textContent='No hay acciones disponibles para tu perfil.';
    el.classList.add('open');el.setAttribute('aria-hidden','false');
    byId('newAction')?.setAttribute('aria-expanded','true');
    (grid.querySelector('button')||el.querySelector('[data-close-quick-action]'))?.focus();
  }
  function execute(id){
    const a=actions.find(x=>x[0]===id);
    if(!a||!canRun(a)){close();return;}
    close(false);
    const nav=document.querySelector(`.nav-item[data-panel="${a[1]}"]`);
    if(!nav.classList.contains('active'))nav.click();
    byId(a[2]).click();
  }
  document.addEventListener('click',e=>{
    if(!modal()||!(e.target instanceof Element))return;
    if(e.target.closest('#newAction')){e.preventDefault();open();return;}
    const action=e.target.closest('[data-standalone-action]');
    if(action){e.preventDefault();execute(action.dataset.standaloneAction);return;}
    if(e.target.closest('[data-close-quick-action]')||e.target===modal()){
      e.preventDefault();close();
    }
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal()?.classList.contains('open')){ e.preventDefault(); close(); }});
})();
