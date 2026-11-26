/* RPM V12.2.4 - independent quick actions; works even when app.js initialization fails. */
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
  function close() { const el=modal(); if(el){el.classList.remove('open');el.setAttribute('aria-hidden','true');} }
  function open() {
    const el=modal(), grid=byId('quickActionGrid'); if(!el||!grid) return;
    const panel=document.querySelector('.rpm-panel.active-panel')?.id||'dashboardPanel';
    const fav=preferred[panel]||[];
    const sorted=[...actions].sort((a,b)=>Number(fav.includes(b[0]))-Number(fav.includes(a[0])));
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
    el.classList.add('open');el.setAttribute('aria-hidden','false');
    grid.querySelector('button')?.focus();
  }
  function execute(id){
    const a=actions.find(x=>x[0]===id); if(!a)return;
    close();
    const nav=document.querySelector(`.nav-item[data-panel="${a[1]}"]`);
    if(nav&&!nav.classList.contains('active'))nav.click();
    window.setTimeout(()=>{
      const target=byId(a[2]);
      if(target&&!target.disabled){target.click();return;}
      const toast=byId('toast');
      if(toast){toast.textContent='Esta acción no está disponible con los permisos actuales.';toast.classList.add('show');window.setTimeout(()=>toast.classList.remove('show'),3200);}
    },150);
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('#newAction')){e.preventDefault();e.stopImmediatePropagation();open();return;}
    const action=e.target.closest('[data-standalone-action]');
    if(action){e.preventDefault();e.stopImmediatePropagation();execute(action.dataset.standaloneAction);return;}
    if(e.target.closest('[data-close-quick-action]')||e.target===modal()){
      e.preventDefault();e.stopImmediatePropagation();close();
    }
  },true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&modal()?.classList.contains('open'))close();});
})();
