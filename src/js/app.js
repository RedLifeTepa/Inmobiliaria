let properties = []; // V12.0.6.9: datos reales desde Firestore; sin siembra automática de demos.


const localAssetPrefix = ""; // Ambos puntos de entrada están en la raíz.
let developments = [];

const propertyGrid = document.querySelector("#propertyGrid");
const searchInput = document.querySelector("#propertySearch");
const typeSelect = document.querySelector("#propertyType");
const toast = document.querySelector("#toast");
const defaultLogoUrl = "assets/logo-yb-luxe-living.png";
const logoStorageKey = "rpm.logoUrl";
const rememberedEmailKey = "rpm.rememberedEmail";
const rememberUntilKey = "rpm.rememberUntil";
const rememberWindowMs = 7 * 24 * 60 * 60 * 1000;
const themeStorageKey = "rpm.theme";
const whatsappStorageKey = "rpm.whatsappNumber";
// Canal oficial de WhatsApp de YB LUXE LIVING (México: 52 + 10 dígitos).
const RPM_OFFICIAL_WHATSAPP = "523782043784";
const defaultWhatsappNumber = RPM_OFFICIAL_WHATSAPP;
function rpmOfficialWaUrl(message) { return `https://wa.me/${RPM_OFFICIAL_WHATSAPP}?text=${encodeURIComponent(message)}`; }
function rpmOpenOfficialWhatsapp(message) { window.open(rpmOfficialWaUrl(message), '_blank', 'noopener,noreferrer'); }

function initializeFirebaseTestConnection() {
  const indicator = document.querySelector("#firebaseIndicator");
  const status = document.querySelector("#firebaseStatus");
  if (!window.firebase || !window.RPM_FIREBASE_CONFIG || window.RPM_FIREBASE_CONFIG.apiKey.startsWith("REEMPLAZAR")) {
    if (status) status.textContent = "Firebase pendiente de configuración";
    if (indicator) setFirebaseIndicator("offline", "Firebase pendiente de configuración");
    return;
  }
  try {
    const app = window.firebase.apps.length ? window.firebase.app() : window.firebase.initializeApp(window.RPM_FIREBASE_CONFIG);
    window.rpmFirebaseApp = app;
    window.rpmDb = window.firebase.firestore(app);
    window.RPM_FIREBASE_READY = true;
    if (status) status.textContent = `Proyecto Firebase · ${window.RPM_FIREBASE_CONFIG.projectId}`;
    if (!document.body.classList.contains("confi-mode")) void checkFirebaseConnection();
  } catch (error) {
    window.RPM_FIREBASE_READY = false;
    if (status) status.textContent = "No se pudo conectar con Firebase de pruebas";
    if (indicator) setFirebaseIndicator("offline", "Firebase no disponible");
    console.error("Firebase initialization error", error);
  }
}

function setFirebaseIndicator(state, message) {
  const indicator = document.querySelector("#firebaseIndicator");
  if (!indicator) return;
  indicator.className = `firebase-indicator ${state}`;
  indicator.title = message;
  indicator.setAttribute("aria-label", message);
}

async function checkFirebaseConnection() {
  if (!window.rpmDb) return;
  setFirebaseIndicator("checking", "Comprobando conexión con Firebase");
  try {
    await window.rpmDb.collection("zones").limit(1).get({ source: "server" });
    setFirebaseIndicator("online", "Firebase conectado");
  } catch (error) {
    setFirebaseIndicator("offline", "Firebase desconectado o reglas pendientes");
    console.warn("Firebase connection check failed", error);
  }
}

function authMessage(error) {
  const messages = {
    "auth/invalid-credential": "El correo o la contraseña no son correctos.",
    "auth/wrong-password": "La contraseña no es correcta.",
    "auth/user-not-found": "No existe una cuenta con ese correo.",
    "auth/invalid-email": "Escribe un correo electrónico válido.",
    "auth/user-disabled": "Esta cuenta está deshabilitada.",
    "auth/too-many-requests": "Demasiados intentos. Espera un momento y vuelve a intentarlo.",
  };
  return messages[error?.code] || "No fue posible iniciar sesión. Revisa tu conexión e inténtalo nuevamente.";
}

function initializeRpmAuth() {
  if (!document.body.classList.contains("confi-mode")) return;
  const gate = document.querySelector("#authGate");
  const form = document.querySelector("#loginForm");
  const errorBox = document.querySelector("#authError");
  const sessionUser = document.querySelector("#sessionUser");
  const sessionStatus = document.querySelector("#sessionStatus");
  const logoutButton = document.querySelector("#logoutDemo");
  if (!gate || !form) return;
  const shell = document.querySelector(".app-shell");
  const submit = form.querySelector('button[type="submit"]');
  const setLocked = locked => {
    document.body.classList.toggle("rpm-locked", locked);
    gate.classList.toggle("open", locked);
    gate.setAttribute("aria-hidden", String(!locked));
    if (shell) shell.inert = locked;
  };
  setLocked(true);
  if (!window.rpmDb || !window.firebase?.auth) {
    errorBox.textContent = "No se pudo iniciar el servicio de acceso. Revisa la conexión o la configuración de Firebase y recarga.";
    return;
  }
  if (submit) submit.disabled = false;
  let authRevision = 0, lastAuthorizedUid = null, stopProfile = null;

  const auth = window.firebase.auth();
  window.rpmAuth = auth;
  const rememberedEmail = localStorage.getItem(rememberedEmailKey);
  const rememberUntil = Number(localStorage.getItem(rememberUntilKey) || 0);
  if (rememberedEmail && rememberUntil > Date.now()) {
    form.email.value = rememberedEmail;
    form.remember.checked = true;
  } else if (rememberUntil && rememberUntil <= Date.now()) {
    localStorage.removeItem(rememberedEmailKey);
    localStorage.removeItem(rememberUntilKey);
  }
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (submit?.disabled) return;
    if (submit) submit.disabled = true;
    errorBox.textContent = "Validando acceso…";
    const email = form.email.value.trim();
    const password = form.password.value;
    try {
      await auth.setPersistence(form.remember.checked ? window.firebase.auth.Auth.Persistence.LOCAL : window.firebase.auth.Auth.Persistence.SESSION);
      await auth.signInWithEmailAndPassword(email, password);
      if (form.remember.checked) {
        localStorage.setItem(rememberedEmailKey, email);
        localStorage.setItem(rememberUntilKey, String(Date.now() + rememberWindowMs));
      } else {
        localStorage.removeItem(rememberedEmailKey);
        localStorage.removeItem(rememberUntilKey);
      }
      form.reset();
    } catch (error) {
      errorBox.textContent = authMessage(error);
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    await auth.signOut();
    showToast("Sesión cerrada correctamente.");
  });

  auth.onAuthStateChanged(async (user) => {
    const revision = ++authRevision;
    if(stopProfile){stopProfile();stopProfile=null;}
    setLocked(true);
    if (lastAuthorizedUid && lastAuthorizedUid !== user?.uid) { window.location.reload(); return; }
    window.rpmCurrentProfile = null;
    rpm122Me = null;
    rpm122TeamUsers = [];
    rpm122ContextPromise = null;
    if (!user) {
      document.querySelectorAll(".modal-backdrop.open").forEach(modal => {
        modal.classList.remove("open");
        modal.setAttribute("aria-hidden", "true");
      });
      document.getElementById("newAction")?.setAttribute("aria-expanded", "false");
      sessionUser.textContent = "Sin sesión activa";
      sessionStatus.textContent = "Acceso protegido";
      return;
    }

    const rememberUntil = Number(localStorage.getItem(rememberUntilKey) || 0);
    if (rememberUntil && rememberUntil <= Date.now()) {
      localStorage.removeItem(rememberedEmailKey);
      localStorage.removeItem(rememberUntilKey);
      await auth.signOut();
      errorBox.textContent = "Tu periodo de 7 días terminó. Ingresa nuevamente tu contraseña.";
      return;
    }

    try {
      const profile = await window.rpmDb.collection("users").doc(user.uid).get({source:"server"});
      if (revision !== authRevision) return;
      if (!profile.exists) {
        errorBox.textContent = "La cuenta existe, pero todavía no tiene un perfil autorizado en el RPM.";
        await auth.signOut();
        return;
      }
      const role = profile.data().role;
      if(profile.data().active!==true || (profile.data().status||"activo")!=="activo"){ errorBox.textContent="Tu cuenta está suspendida. Contacta al administrador."; await auth.signOut(); return; }
      const allowedRoles = ["superadmin", "admin", "administrador", "direccion", "broker", "consultor", "asesor", "vendedor", "cobranza", "consulta"];
      if (!allowedRoles.includes(role)) {
        errorBox.textContent = "Tu cuenta no tiene un rol autorizado para entrar al RPM.";
        await auth.signOut();
        return;
      }
      lastAuthorizedUid = user.uid;
      window.rpmCurrentProfile={...profile.data(),uid:user.uid};
      sessionUser.textContent = profile.data().name || user.email;
      sessionStatus.textContent = `Sesión activa · ${role}`;
      errorBox.textContent = "";
      rpm122ApplyUi();
      setLocked(false);
      const handleState = snap=>{
        if(revision!==authRevision||snap.metadata?.fromCache)return;
        if(!snap.exists||snap.data().active!==true||(snap.data().status||'activo')!=='activo'){
          setLocked(true);window.rpmCurrentProfile=null;
          void auth.signOut();
        }
      };
      const profileRef=window.rpmDb.collection('users').doc(user.uid);
      if(typeof profileRef.onSnapshot==='function')stopProfile=profileRef.onSnapshot(handleState,()=>{if(revision===authRevision){setLocked(true);void auth.signOut();}});
      void Promise.allSettled([loadRpmProperties(), loadDevelopments(), loadCrm(), loadV10Data(), rpm68LoadPhone(), checkFirebaseConnection()]);
    } catch (error) {
      if (revision !== authRevision) return;
      errorBox.textContent = "No se pudo validar el perfil. Confirma que las reglas de Firestore estén publicadas.";
      console.error("RPM profile validation error", error);
    }
  });
}

function parseMoney(value = "") { const n = Number(String(value).replace(/[^0-9.]/g, "")); return Number.isFinite(n) ? n : 0; }
function publicPropertyVisible(property){ return property.active !== false && property.published === true && !["Vendido","Rentado","No disponible","Apartado","En proceso de venta","En proceso de renta"].includes(property.status); }
function refreshPublicZoneFilter(){
  const el=document.querySelector('#publicZoneFilter'); if(!el)return; const current=el.value;
  const zones=[...new Set(properties.filter(publicPropertyVisible).map(p=>p.zone).filter(Boolean))].sort();
  el.innerHTML='<option value="all">Todas las zonas</option>'+zones.map(z=>`<option value="${escapeHtml(z)}">${escapeHtml(z)}</option>`).join('');
  el.value=zones.includes(current)?current:'all';
}
function renderProperties() {
  if(!propertyGrid || !searchInput || !typeSelect) return;
  refreshPublicZoneFilter();
  const heroCount=document.getElementById("publicHeroCount"); if(heroCount) heroCount.textContent=properties.filter(publicPropertyVisible).length;
  const query = searchInput.value.toLowerCase().trim();
  const type = typeSelect.value;
  const operation=document.querySelector('#publicOperationFilter')?.value||'all';
  const price=document.querySelector('#publicPriceFilter')?.value||'all';
  const zone=document.querySelector('#publicZoneFilter')?.value||'all';
  const filtered = properties.filter((property) => {
    if (!publicPropertyVisible(property)) return false;
    const matchesQuery = `${property.name} ${property.zone} ${property.municipality||''} ${property.meta||''}`.toLowerCase().includes(query);
    const matchesType=type==='all'||property.type===type;
    const matchesOperation=operation==='all'||(property.operation||property.status)===operation;
    const matchesZone=zone==='all'||property.zone===zone;
    const amount=parseMoney(property.price); let matchesPrice=true;
    if(price!=='all'){const limit=Number(price);matchesPrice=limit===5000001?amount>5000000:amount<=limit;}
    return matchesQuery&&matchesType&&matchesOperation&&matchesZone&&matchesPrice;
  });
  const count=document.querySelector('#publicResultCount'); if(count)count.textContent=`${filtered.length} ${filtered.length===1?'propiedad':'propiedades'}`;
  propertyGrid.innerHTML = filtered.length ? filtered.map((property) => `
    <article class="property-card public-property-card">
      <button class="property-visual property-detail-button ${property.type === "Terreno" ? "visual-terrain" : ""}" data-id="${escapeHtml(property.id)}" style="background-image:url('${normalizeImageUrl(property.imageUrl || (/(encino|olivos|centro|hacienda|altos|refugio|campestre|vista)/i.test(property.name||'') ? rpmExamplePhoto(property) : ""))}')" aria-label="Ver detalle de ${escapeHtml(property.name)}">
        <span class="property-badge">${escapeHtml(property.operation||property.status||'Disponible')}</span><span class="property-view-chip">Ver ficha</span>
      </button>
      <div class="property-body"><span class="eyebrow">${escapeHtml(property.type||'Propiedad')} · ${escapeHtml(property.zone||'Zona por definir')}</span><h4>${escapeHtml(property.name)}</h4><p>${escapeHtml(property.meta||property.area||'Información disponible con asesor')}</p>
        <div class="property-meta"><span class="property-price">${escapeHtml(property.price||'Precio a consultar')}</span><div class="property-card-actions"><button class="text-button property-detail-button" data-id="${escapeHtml(property.id)}">Ver detalle</button><button class="text-button interest-button" data-property="${escapeHtml(property.name)}" data-property-id="${escapeHtml(property.id)}">Me interesa →</button></div></div>
      </div></article>`).join("") : `<div class="empty-state glass-panel"><h3>No encontramos coincidencias</h3><p>Prueba con otra zona, operación, precio o tipo de inmueble.</p></div>`;
  document.querySelectorAll('.property-detail-button').forEach(b=>b.addEventListener('click',()=>openPublicPropertyDetail(b.dataset.id)));
  document.querySelectorAll(".interest-button").forEach((button) => button.addEventListener("click", () => openLeadModal(button.dataset.property, button.dataset.propertyId)));
}
function openPublicPropertyDetail(id){
  const property=properties.find(p=>p.id===id); const modal=document.querySelector('#propertyDetailModal'),box=document.querySelector('#propertyDetailContent'); if(!property||!modal||!box)return;
  const location=property.locationPrivacy==='private'?'Ubicación reservada':property.locationPrivacy==='approximate'?`${property.zone||''} · ubicación aproximada`:[property.zone,property.municipality].filter(Boolean).join(', ');
  box.innerHTML=`<div class="public-detail-cover" style="background-image:url('${normalizeImageUrl(property.imageUrl || (/(encino|olivos|centro|hacienda|altos|refugio|campestre|vista)/i.test(property.name||'') ? rpmExamplePhoto(property) : ""))}')"><span class="property-badge">${escapeHtml(property.operation||property.status||'Disponible')}</span></div><div class="public-detail-body"><span class="eyebrow">${escapeHtml(property.type||'Propiedad')}</span><h3>${escapeHtml(property.name)}</h3><p class="public-detail-location">⌖ ${escapeHtml(location||'Ubicación por definir')}</p><div class="public-detail-stats"><div><strong>${escapeHtml(property.area||property.meta||'—')}</strong><span>Superficie / datos</span></div><div><strong>${escapeHtml(property.rooms||property.bedrooms||'—')}</strong><span>Recámaras</span></div><div><strong>${escapeHtml(property.baths||property.bathrooms||'—')}</strong><span>Baños</span></div><div><strong>${escapeHtml(property.status||'Disponible')}</strong><span>Disponibilidad</span></div></div><p>${escapeHtml(property.description||'Solicita información para conocer todos los detalles de esta propiedad.')}</p><div class="public-detail-footer"><strong>${escapeHtml(property.price||'Precio a consultar')}</strong><button class="primary-button detail-interest" data-property="${escapeHtml(property.name)}" data-property-id="${escapeHtml(property.id)}">Solicitar información</button></div></div>`;
  modal.classList.add('open');modal.setAttribute('aria-hidden','false'); box.querySelector('.detail-interest')?.addEventListener('click',e=>{modal.classList.remove('open');openLeadModal(e.currentTarget.dataset.property, e.currentTarget.dataset.propertyId)});
}
function closePublicPropertyDetail(){const m=document.querySelector('#propertyDetailModal');if(m){m.classList.remove('open');m.setAttribute('aria-hidden','true')}}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[character]));
}

function propertyTagClass(status) {
  if (["Vendido", "Rentado"].includes(status)) return "orange";
  if (["Publicado", "Apartado"].includes(status)) return "blue";
  return "green";
}

let rpm68InventoryView="all";
function renderRpmProperties() {
  const body = document.querySelector("#rpmPropertiesBody");
  if (!body) return;
  const query = (document.querySelector("#rpmPropertySearch")?.value || "").toLowerCase().trim();
  const status = document.querySelector("#rpmPropertyStatus")?.value || "all";
  const filtered = properties.filter((property) => {
    if (property.active === false && rpm68InventoryView !== 'closed' && rpm68InventoryView !== 'all') return false;
    const isClosed=['Vendido','Rentado','No disponible'].includes(property.status)||property.active===false;
    const isProcess=['Apartado','En proceso de venta','En proceso de renta'].includes(property.status);
    if(rpm68InventoryView==='closed'&&!isClosed)return false;
    if(rpm68InventoryView==='process'&&!isProcess)return false;
    if(rpm68InventoryView==='available'&&(isClosed||isProcess))return false;
    const searchable = `${property.id} ${property.name} ${property.zone} ${property.municipality || ""} ${property.owner || ""} ${property.advisor || ""}`.toLowerCase();
    return searchable.includes(query) && (status === "all" || property.status === status);
  });
  body.innerHTML = filtered.length ? filtered.map((property) => `
    <tr>
      <td>${escapeHtml(property.id)}</td>
      <td><strong>${escapeHtml(property.name)}</strong><small>${escapeHtml(property.type)} · ${escapeHtml(property.area || property.meta || "Sin superficie")}</small></td>
      <td>${escapeHtml(property.zone)}</td>
      <td>${escapeHtml(property.operation || property.status)} · ${escapeHtml(property.price)}</td>
      <td><strong>${escapeHtml(property.owner || "Sin propietario")}</strong><small>${escapeHtml(property.advisor || "Sin asesor")}</small></td>
      <td><span class="tag ${propertyTagClass(property.status)}">${escapeHtml(property.status)}</span></td>
      <td><div class="row-actions"><button class="visibility-switch ${property.published !== false ? "is-on" : ""}" data-property-visibility="${escapeHtml(property.id)}" role="switch" aria-checked="${property.published !== false}" title="${property.published !== false ? "Visible en portal" : "Oculta en portal"}"><span></span><b>${property.published !== false ? "Visible" : "Oculta"}</b></button><button class="text-button edit-property" data-id="${escapeHtml(property.id)}">Editar</button><button class="text-button delete-property" data-id="${escapeHtml(property.id)}">Desactivar</button></div></td>
    </tr>`).join("") : `<tr><td colspan="7"><div class="empty-state"><h3>No hay propiedades con esos filtros</h3><p>Registra un inmueble nuevo o modifica la búsqueda.</p></div></td></tr>`;
  body.querySelectorAll("[data-property-visibility]").forEach((button) => button.addEventListener("click", () => togglePropertyPublication(button.dataset.propertyVisibility)));
  body.querySelectorAll(".edit-property").forEach((button) => button.addEventListener("click", () => openPropertyModal(button.dataset.id)));
  body.querySelectorAll(".delete-property").forEach((button) => button.addEventListener("click", () => deleteProperty(button.dataset.id)));
}

function renderDevelopmentCard(development, mode) {
  const cover = normalizeImageUrl(development.coverUrl) || `${localAssetPrefix}assets/terraser-cover.png`;
  const amenities = Array.isArray(development.amenities) ? development.amenities : String(development.amenities || "").split(",").map((item) => item.trim()).filter(Boolean);
  const actions = mode === "rpm" ? `<div class="development-actions"><button class="visibility-switch ${development.published ? "is-on" : ""}" data-development-visibility="${escapeHtml(development.id)}" role="switch" aria-checked="${Boolean(development.published)}" title="${development.published ? "Visible en portal" : "Oculto en portal"}"><span></span><b>${development.published ? "Visible" : "Oculto"}</b></button><button class="text-button edit-development" data-id="${escapeHtml(development.id)}">Editar</button><button class="text-button delete-development" data-id="${escapeHtml(development.id)}">Desactivar</button></div>` : "";
  return `<article class="development-card glass-panel"><div class="development-cover" style="background-image:url('${escapeHtml(cover)}')"><span class="development-cover-label">${escapeHtml(development.name)}</span></div><div class="development-body"><div class="development-intro"><div><span class="eyebrow">${escapeHtml(development.city || "Ubicación pendiente")}</span><h3>${escapeHtml(development.type || "Desarrollo")}</h3><p>${escapeHtml(development.description)}</p></div><div class="development-price"><small>Precio inicial</small><strong>${escapeHtml(development.price || "Por definir")}</strong><span>${development.published ? "Publicado" : "Borrador"}</span></div></div><div class="development-stats"><div><strong>${escapeHtml(development.units || 0)}</strong><span>Unidades</span></div><div><strong>${escapeHtml(development.suites || 0)}</strong><span>Suites</span></div><div><strong>${escapeHtml(development.amenitiesCount || amenities.length)}</strong><span>Amenidades</span></div><div><strong>${escapeHtml(development.location || "-")}</strong><span>Ubicación</span></div></div><div class="development-columns"><div><span class="eyebrow">AMENIDADES</span><h4>Servicios destacados</h4><ul class="development-list">${amenities.map((amenity) => `<li>${escapeHtml(amenity)}</li>`).join("") || "<li>Por definir</li>"}</ul></div><div><span class="eyebrow">PUBLICACIÓN</span><h4>${development.published ? "Visible para clientes" : "Solo interno"}</h4><p class="panel-description">${development.demo ? "Ficha de ejemplo basada en el dossier del cliente." : "Registro administrado desde Firebase."}</p></div></div>${actions}</div></article>`;
}

function renderDevelopments() {
  const publicGrid = document.querySelector("#publicDevelopmentsGrid");
  const rpmGrid = document.querySelector("#rpmDevelopmentsGrid");
  const active = developments.filter((development) => development.active !== false);
  renderDevelopmentDashboard(active);
  if (publicGrid) {
    const published = active.filter((development) => development.published);
    publicGrid.innerHTML = published.map((development) => renderDevelopmentCard(development, "public")).join("") || `<div class="empty-state glass-panel"><h3>Próximamente</h3><p>Estamos preparando nuevos desarrollos inmobiliarios.</p></div>`;
  }
  if (rpmGrid) rpmGrid.innerHTML = active.map((development) => renderDevelopmentCard(development, "rpm")).join("");
  document.querySelectorAll("[data-development-visibility]").forEach((button) => button.addEventListener("click", () => toggleDevelopment(button.dataset.developmentVisibility)));
  document.querySelectorAll(".manage-development-units").forEach((button) => button.addEventListener("click", () => selectDevelopmentUnits(button.dataset.id)));
  document.querySelectorAll(".edit-development").forEach((button) => button.addEventListener("click", () => openDevelopmentModal(button.dataset.id)));
  document.querySelectorAll(".toggle-development").forEach((button) => button.addEventListener("click", () => toggleDevelopment(button.dataset.id)));
  document.querySelectorAll(".delete-development").forEach((button) => button.addEventListener("click", () => deleteDevelopment(button.dataset.id)));
}

function renderDevelopmentDashboard(activeDevelopments = developments.filter((development) => development.active !== false)) {
  const stats = document.querySelector("#developmentDashboardStats");
  const list = document.querySelector("#developmentDashboardList");
  if (!stats && !list) return;
  const published = activeDevelopments.filter((development) => development.published).length;
  const drafts = activeDevelopments.length - published;
  if (stats) stats.innerHTML = `<div><strong>${activeDevelopments.length}</strong><span>Total de proyectos</span></div><div><strong>${published}</strong><span>Publicados</span></div><div><strong>${drafts}</strong><span>Borradores</span></div>`;
  if (list) list.innerHTML = activeDevelopments.slice(0, 4).map((development) => `<div class="dashboard-project-row"><div><strong>${escapeHtml(development.name)}</strong><small>${escapeHtml(development.city || "Ubicación pendiente")} · ${escapeHtml(development.type || "Desarrollo")}</small></div><span class="tag ${development.published ? "green" : "orange"}">${development.published ? "Publicado" : "Borrador"}</span><button class="text-button dashboard-edit-development" data-id="${escapeHtml(development.id)}">Editar</button></div>`).join("") || `<div class="empty-state"><h3>Sin desarrollos registrados</h3><p>Crea el primer proyecto desde el botón de administración.</p></div>`;
  document.querySelectorAll(".dashboard-edit-development").forEach((button) => button.addEventListener("click", () => {
    document.querySelector('[data-panel="developmentManagerPanel"]')?.click();
    openDevelopmentModal(button.dataset.id);
  }));
}

function publicDevelopmentRecord(d = {}) {
  const allowed = ['name','type','city','location','zoneId','latitude','longitude','locationPrivacy','price','units','suites','amenitiesCount','coverUrl','description','amenities'];
  const out = {};
  for (const key of allowed) if (d[key] !== undefined) out[key] = d[key];
  if (out.locationPrivacy === 'private') {
    delete out.latitude; delete out.longitude; delete out.location; delete out.zoneId;
  } else if (out.locationPrivacy === 'approximate') {
    // Do not publish exact private coordinates; municipality is the safe location.
    delete out.latitude; delete out.longitude;
    out.location = out.city || 'Ubicación aproximada';
  }
  return {...out, published: true, active: true};
}
async function syncPublicDevelopment(id, record) {
  if (!window.rpmDb) throw new Error('Firestore no disponible');
  const ref = window.rpmDb.collection('publicDevelopments').doc(id);
  if (record.active === false || record.published !== true) await ref.delete();
  else await ref.set(publicDevelopmentRecord(record));
}
async function loadPublicDevelopments() {
  if (!window.rpmDb) { developments = []; renderDevelopments(); return; }
  try {
    const snap = await window.rpmDb.collection('publicDevelopments').get();
    developments = snap.docs.map(d => ({...d.data(),id:d.id,demo:false}));
  } catch (error) {
    console.error('No se pudieron consultar los desarrollos públicos',error);
    developments = [];
  }
  renderDevelopments();
}
async function loadDevelopments() {
  if (!window.rpmDb) { developments = []; renderDevelopments(); return; }
  if (!document.body.classList.contains('confi-mode')) return loadPublicDevelopments();
  try {
    const snap = await window.rpmDb.collection('developments').get();
    developments = snap.docs.map(d => ({...d.data(),id:d.id,demo:false}));
  } catch (error) {
    console.error('Error consultando developments',error);
    developments = [];
    showToast('No se pudieron consultar desarrollos: revisa reglas de Firebase.');
  }
  renderDevelopments(); refreshDevelopmentSelectors();
}

let editingDevelopmentId = null;

function closeDevelopmentModal() {
  const modal = document.querySelector("#developmentModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function openDevelopmentModal(developmentId = "") {
  const modal = document.querySelector("#developmentModal");
  const form = document.querySelector("#developmentForm");
  if (!modal || !form) return;
  const development = developments.find((item) => item.id === developmentId);
  editingDevelopmentId = development ? developmentId : null;
  form.reset();
  if (development) {
    ["name", "type", "city", "location", "zoneId", "latitude", "longitude", "locationPrivacy", "price", "units", "suites", "amenitiesCount", "coverUrl", "description"].forEach((field) => { if (form.elements[field] && development[field] !== undefined) form.elements[field].value = development[field]; });
    form.elements.amenities.value = Array.isArray(development.amenities) ? development.amenities.join(", ") : development.amenities || "";
    form.elements.published.checked = Boolean(development.published);
  }
  document.querySelector("#developmentModalTitle").textContent = editingDevelopmentId ? "Editar desarrollo" : "Nuevo desarrollo";
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

async function saveDevelopment(event) {
  event.preventDefault();
  if (!window.rpmDb) { showToast("Firebase todavía no está disponible."); return; }
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const record = { name: data.name.trim(), type: data.type, city: data.city.trim(), location: data.location.trim(), zoneId: data.zoneId || "", latitude: data.latitude ? Number(data.latitude) : null, longitude: data.longitude ? Number(data.longitude) : null, locationPrivacy: data.locationPrivacy || "exact", price: data.price.trim(), units: Number(data.units || 0), suites: Number(data.suites || 0), amenitiesCount: Number(data.amenitiesCount || 0), coverUrl: data.coverUrl.trim(), description: data.description.trim(), amenities: data.amenities.split(",").map((item) => item.trim()).filter(Boolean), published: form.elements.published.checked, active: true, updatedAt: window.firebase.firestore.FieldValue.serverTimestamp() };
  try {
    let savedId = editingDevelopmentId;
    if (editingDevelopmentId) {
      const ref = window.rpmDb.collection("developments").doc(editingDevelopmentId);
      const snap = await ref.get();
      if (!snap.exists) record.createdAt = window.firebase.firestore.FieldValue.serverTimestamp();
      await ref.set(record, { merge: true });
    } else {
      record.createdAt = window.firebase.firestore.FieldValue.serverTimestamp();
      const created = await window.rpmDb.collection("developments").add(record);
      savedId = created.id;
    }
    try { await syncPublicDevelopment(savedId, record); }
    catch (syncError) { console.error('Development publication sync error',syncError); showToast('Desarrollo guardado, pero la publicación falló. Revisa publicDevelopments en Firestore.'); }
    closeDevelopmentModal();
    await loadDevelopments();
    showToast(editingDevelopmentId ? "Desarrollo actualizado." : "Desarrollo creado.");
  } catch (error) {
    showToast("No se pudo guardar el desarrollo. Revisa permisos y reglas de Firestore.");
    console.error("Development save error", error);
  }
}

async function saveDemoDevelopment(){ showToast("Las demos están deshabilitadas en esta entrega."); }

async function toggleDevelopment(developmentId) {
  const d = developments.find(x => x.id === developmentId);
  if (!d || !window.rpmDb) return;
  const published = !d.published;
  try {
    await window.rpmDb.collection('developments').doc(developmentId).update({published,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});
    await syncPublicDevelopment(developmentId,{...d,published});
    await loadDevelopments();
    showToast(published ? 'Desarrollo publicado.' : 'Desarrollo ocultado.');
  } catch (error) { console.error('Development visibility error',error); showToast('No se pudo sincronizar la visibilidad del desarrollo.'); }
}

let pendingDevelopmentDeletionId = null;

function openDeleteDevelopmentModal(developmentId) {
  const development = developments.find((item) => item.id === developmentId);
  const modal = document.querySelector("#deleteDevelopmentModal");
  const name = document.querySelector("#deleteDevelopmentName");
  if (!development || !modal) return;
  pendingDevelopmentDeletionId = developmentId;
  if (name) name.textContent = development.name;
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeDeleteDevelopmentModal() {
  const modal = document.querySelector("#deleteDevelopmentModal");
  if (!modal) return;
  pendingDevelopmentDeletionId = null;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

async function confirmDeleteDevelopment() {
  const developmentId = pendingDevelopmentDeletionId;
  closeDeleteDevelopmentModal();
  if (!developmentId || !window.rpmDb) return;
  try { await window.rpmDb.collection("developments").doc(developmentId).update({ active: false, updatedAt: window.firebase.firestore.FieldValue.serverTimestamp() }); await syncPublicDevelopment(developmentId,{active:false,published:false}); await loadDevelopments(); showToast("Desarrollo desactivado. Puedes recuperarlo desde Firebase o volver a registrarlo."); } catch (error) { showToast("No se pudo desactivar el desarrollo."); console.error("Development delete error", error); }
}

function deleteDevelopment(developmentId) { openDeleteDevelopmentModal(developmentId); }

function publicPropertyRecord(property = {}) {
  const privacy = property.locationPrivacy || "exact";
  const record = {
    sourceId: property.id || "",
    name: property.name || "",
    type: property.type || "Propiedad",
    operation: property.operation || "Venta",
    price: property.price || "",
    zone: privacy === "private" ? "" : (property.zone || ""),
    municipality: privacy === "private" ? "" : (property.municipality || ""),
    area: property.area || property.meta || "",
    meta: property.meta || property.area || "",
    rooms: Number(property.rooms ?? property.bedrooms ?? 0),
    baths: Number(property.baths ?? property.bathrooms ?? 0),
    status: property.status || "Disponible",
    imageUrl: property.imageUrl || "",
    gallery: Array.isArray(property.gallery) ? property.gallery : [],
    description: property.description || "",
    services: property.services || "",
    features: property.features || "",
    locationPrivacy: privacy,
    published: true,
    active: true,
    updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
  };
  // Nunca enviamos propietario, asesor, documentos ni otros datos administrativos.
  // Las coordenadas solo se publican cuando el administrador eligió ubicación exacta.
  if (privacy === "exact" && Number.isFinite(Number(property.latitude)) && Number.isFinite(Number(property.longitude))) {
    record.latitude = Number(property.latitude);
    record.longitude = Number(property.longitude);
  }
  return record;
}

async function syncPublicProperty(propertyId, property) {
  if (!window.rpmDb || !propertyId) return;
  const publicRef = window.rpmDb.collection("publicProperties").doc(propertyId);
  const shouldPublish = property && publicPropertyVisible(property);
  if (shouldPublish) {
    await publicRef.set(publicPropertyRecord({ id: propertyId, ...property }), { merge: false });
  } else {
    const snap = await publicRef.get();
    if (snap.exists) await publicRef.delete();
  }
}

async function ensureDemoPropertiesInFirestore() { return; }

async function loadPublicProperties() {
  if (!window.rpmDb || document.body.classList.contains("confi-mode") || !propertyGrid) return;
  try {
    const snapshot = await window.rpmDb.collection("publicProperties").get();
    properties = snapshot.docs.map((document) => ({ ...document.data(), id: document.id, published: document.data().published !== false }));
    renderProperties();
  } catch (error) {
    properties = [];
    renderProperties();
    showToast("No se pudo cargar el catálogo público. Revisa la conexión o las reglas de Firestore.");
    console.error("Public properties load error", error);
  }
}

async function loadRpmProperties() {
  if (!window.rpmDb || !document.querySelector("#rpmPropertiesBody")) return;
  try {
    const snapshot = await window.rpmDb.collection("properties").get();
    properties = snapshot.docs.map((document) => ({ id: document.id, active: document.data().active !== false, ...document.data() }));
    renderRpmProperties();
    showToast(`${properties.length} propiedades cargadas desde Firebase.`);
  } catch (error) {
    renderRpmProperties();
    showToast("No se pudieron cargar las propiedades. Revisa las reglas de Firestore.");
    console.error("Properties load error", error);
  }
}

let editingPropertyId = null;

function closePropertyModal() {
  const modal = document.querySelector("#propertyModal");
  if (!modal) return;
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function openPropertyModal(propertyId = "") {
  const modal = document.querySelector("#propertyModal");
  const form = document.querySelector("#propertyForm");
  if (!modal || !form) return;
  editingPropertyId = propertyId || null;
  form.reset();
  const property = properties.find((item) => item.id === propertyId);
  if (property) {
    Object.entries({
      name: property.name, type: property.type, operation: property.operation || "Venta", price: property.price,
      zone: property.zone, municipality: property.municipality, zoneId: property.zoneId, latitude: property.latitude, longitude: property.longitude, locationPrivacy: property.locationPrivacy || "exact", area: property.area || property.meta,
      rooms: property.rooms, baths: property.baths, status: property.status, imageUrl: property.imageUrl,
      description: property.description, owner: property.owner, advisor: property.advisor, services: property.services, features: property.features, documents: property.documents, gallery: Array.isArray(property.gallery) ? property.gallery.join("\n") : property.gallery,
    }).forEach(([field, value]) => { if (form.elements[field] && value !== undefined) form.elements[field].value = value; });
    form.elements.published.checked = Boolean(property.published);
  }
  document.querySelector("#propertyModalTitle").textContent = property ? "Editar propiedad" : "Registrar propiedad";
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

async function saveProperty(event) {
  event.preventDefault();
  if (!window.rpmDb) { showToast("Firebase todavía no está disponible."); return; }
  const form = event.currentTarget;
  const data = Object.fromEntries(new FormData(form).entries());
  const record = {
    name: data.name.trim(), type: data.type, operation: data.operation, price: data.price.trim(), zone: data.zone.trim(),
    municipality: data.municipality.trim(), zoneId: data.zoneId || "", latitude: data.latitude ? Number(data.latitude) : null, longitude: data.longitude ? Number(data.longitude) : null, locationPrivacy: data.locationPrivacy || "exact", area: data.area.trim(), rooms: Number(data.rooms || 0), baths: Number(data.baths || 0),
    status: data.status, owner: data.owner.trim(), advisor: data.advisor.trim(), services: data.services.trim(), features: data.features.trim(), documents: data.documents.trim(), imageUrl: data.imageUrl.trim(), gallery: data.gallery.split(/[\n,]+/).map((item) => item.trim()).filter(Boolean), description: data.description.trim(), published: form.elements.published.checked, active: true,
    updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
  };
  try {
    let savedPropertyId = editingPropertyId;
    if (editingPropertyId) {
      await window.rpmDb.collection("properties").doc(editingPropertyId).set(record, { merge: true });
    } else {
      record.createdAt = window.firebase.firestore.FieldValue.serverTimestamp();
      const created = await window.rpmDb.collection("properties").add(record);
      savedPropertyId = created.id;
    }
    await syncPublicProperty(savedPropertyId, { id: savedPropertyId, ...record });
    closePropertyModal();
    await loadRpmProperties();
    showToast(editingPropertyId ? "Propiedad actualizada." : "Propiedad registrada.");
  } catch (error) {
    showToast(`No se pudo guardar la propiedad (${error.code || "Firestore"}). Revisa rol y reglas.`);
    console.error("Property save error", error);
  }
}

async function togglePropertyPublication(propertyId) {
  const property = properties.find((item) => item.id === propertyId);
  if (!property || !window.rpmDb) return;
  const next = property.published !== true;
  try {
    const updatedProperty = { ...property, published: next, active: property.active !== false };
    await window.rpmDb.collection("properties").doc(propertyId).set({ ...updatedProperty, updatedAt: window.firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    await syncPublicProperty(propertyId, updatedProperty);
    property.published = next;
    renderRpmProperties();
    renderProperties();
    showToast(next ? "Propiedad visible en el portal." : "Propiedad ocultada del portal sin eliminarla.");
  } catch (error) {
    showToast(`No se pudo cambiar la visibilidad (${error.code || "Firestore"}). Revisa reglas y rol.`);
    console.error("Property publication toggle error", error);
  }
}

async function deleteProperty(propertyId) {
  if (!window.rpmDb || !propertyId || !window.confirm("¿Deseas desactivar esta propiedad del inventario?")) return;
  try {
    const property = properties.find((item) => item.id === propertyId) || {};
    const updatedProperty = { ...property, active: false };
    await window.rpmDb.collection("properties").doc(propertyId).set({ ...updatedProperty, updatedAt: window.firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
    await syncPublicProperty(propertyId, updatedProperty);
    await loadRpmProperties();
    showToast("Propiedad desactivada del inventario.");
  } catch (error) {
    showToast("No se pudo eliminar la propiedad.");
    console.error("Property delete error", error);
  }
}

const RPM_EXAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80',
  'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?w=1200&q=80',
  'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1200&q=80',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?w=1200&q=80',
  'https://images.unsplash.com/photo-1500534623283-312aade485b7?w=1200&q=80',
  'https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?w=1200&q=80',
  'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&q=80',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&q=80'
];
function rpmExamplePhoto(property){
  const label=String(property?.name||'').toLowerCase();
  const names=['encino','olivos','centro','hacienda','altos','refugio','campestre','vista'];
  const n=names.findIndex(x=>label.includes(x));
  return RPM_EXAMPLE_PHOTOS[n<0?0:n];
}
function normalizeImageUrl(value) {
  const placeholder=localAssetPrefix+"assets/property-placeholder.svg";
  if (!value) return placeholder;
  try {
    const input = String(value).trim();
    const url = /^assets\//.test(input) ? new URL(input, document.baseURI) : new URL(input);
    if (!['http:', 'https:'].includes(url.protocol)) return placeholder;
    if (/^assets\//.test(input) && !url.pathname.startsWith(new URL('assets/', document.baseURI).pathname)) return placeholder;
    if (url.hostname === "drive.google.com") {
      const match = url.pathname.match(/\/d\/([^/]+)/) || url.search.match(/[?&]id=([^&]+)/);
      if(match) return `https://drive.google.com/thumbnail?id=${encodeURIComponent(decodeURIComponent(match[1]))}&sz=w1200`;
    }
    if (url.hostname === "easybroker.com" || url.hostname.endsWith(".easybroker.com")) return placeholder;
    return url.href.replace(/['"]/g, ch => ch === "'" ? "%27" : "%22");
  } catch {
    return placeholder;
  }
}

function getSavedLogoUrl() {
  return localStorage.getItem(logoStorageKey) || defaultLogoUrl;
}

function applySavedLogo() {
  const savedLogo = localStorage.getItem(logoStorageKey);
  const logoUrl = normalizeImageUrl(savedLogo || defaultLogoUrl) || defaultLogoUrl;
  document.querySelectorAll("[data-brand-logo]").forEach((image) => {
    image.onerror = null;
    image.onerror = () => {
      image.onerror = null; // evita bucles si también falla el fallback
      if (image.src.endsWith(defaultLogoUrl.replace(/^\.\.\//, ""))) {
        image.style.display = "none";
        return;
      }
      image.src = defaultLogoUrl;
      if (savedLogo && image.id === "logoPreview" && !window.__rpmLogoErrorShown) {
        window.__rpmLogoErrorShown = true;
        showToast("No se pudo cargar el logo personalizado. Se restauró el logo original.");
      }
    };
    image.style.display = "";
    image.src = logoUrl;
  });
  const input = document.querySelector("#logoUrlInput");
  const status = document.querySelector("#logoStatus");
  if (input) input.value = savedLogo || "";
  if (status) status.textContent = savedLogo ? "Logo personalizado" : "Logo original";
}

function applyTheme() {
  const isDark = localStorage.getItem(themeStorageKey) === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  const button = document.querySelector("#themeToggle");
  if (button) {
    button.textContent = isDark ? "☀" : "◐";
    button.title = isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
    button.setAttribute("aria-label", button.title);
  }
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 2800);
}

function openLeadModal(property = "", propertyId = "") {
  const modal = document.querySelector("#leadModal");
  if (!modal) return;
  const form = modal.querySelector("#leadForm");
  const propertyNameInput = form?.querySelector('[name="propertyName"]');
  const propertyIdInput = form?.querySelector('[name="propertyId"]');
  const context = modal.querySelector("#leadPropertyContext");
  const matched = properties.find((item) => item.id === propertyId || item.name === property);
  const resolvedName = matched?.name || property || "Consulta general";
  const resolvedId = matched?.id || propertyId || "";
  if (propertyNameInput) propertyNameInput.value = resolvedName;
  if (propertyIdInput) propertyIdInput.value = resolvedId;
  if (context) {
    context.hidden = !property;
    context.textContent = property ? `Solicitud vinculada a: ${resolvedName}${resolvedId ? ` · ${resolvedId}` : ""}` : "";
  }
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}
function closeModal() {
  const modal = document.querySelector("#leadModal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}


document.querySelectorAll("[data-panel]").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll("[data-panel]").forEach((item) => item.classList.toggle("active", item === button));
  document.querySelectorAll(".rpm-panel").forEach((panel) => panel.classList.toggle("active-panel", panel.id === button.dataset.panel));
}));

const newPropertyButton = document.querySelector("#newProperty");
if (newPropertyButton) newPropertyButton.addEventListener("click", () => openPropertyModal());
document.querySelectorAll("[data-close-property-modal]").forEach((button) => button.addEventListener("click", closePropertyModal));
document.querySelector("#propertyModal")?.addEventListener("click", (event) => { if (event.target.id === "propertyModal") closePropertyModal(); });
document.querySelector("#propertyForm")?.addEventListener("submit", saveProperty);
document.querySelector("#rpmPropertySearch")?.addEventListener("input", renderRpmProperties);
document.querySelector("#rpmPropertyStatus")?.addEventListener("change", renderRpmProperties);
const newDevelopmentButton = document.querySelector("#newDevelopment");
if (newDevelopmentButton) newDevelopmentButton.addEventListener("click", () => openDevelopmentModal());
document.querySelectorAll("[data-close-development-modal]").forEach((button) => button.addEventListener("click", closeDevelopmentModal));
document.querySelector("#developmentModal")?.addEventListener("click", (event) => { if (event.target.id === "developmentModal") closeDevelopmentModal(); });
document.querySelector("#developmentForm")?.addEventListener("submit", saveDevelopment);
document.querySelector("#goDevelopmentManager")?.addEventListener("click", () => document.querySelector('[data-panel="developmentManagerPanel"]')?.click());
document.querySelectorAll("[data-close-delete-development]").forEach((button) => button.addEventListener("click", closeDeleteDevelopmentModal));
document.querySelector("#deleteDevelopmentModal")?.addEventListener("click", (event) => { if (event.target.id === "deleteDevelopmentModal") closeDeleteDevelopmentModal(); });
document.querySelector("#confirmDeleteDevelopment")?.addEventListener("click", confirmDeleteDevelopment);

document.querySelectorAll("[data-close-modal]").forEach((button) => button.addEventListener("click", closeModal));
document.querySelector("#leadModal")?.addEventListener("click", (event) => { if (event.target.id === "leadModal") closeModal(); });
document.querySelector("#leadForm")?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  const data = new FormData(form);
  const name = String(data.get("name") || "").trim();
  const phone = String(data.get("phone") || "").trim();
  const normalizedPhone = phone.replace(/\D/g, "");
  const email = String(data.get("email") || "").trim().toLowerCase();
  const propertyId = String(data.get("propertyId") || "").trim();
  const propertyName = String(data.get("propertyName") || "Consulta general").trim();
  const preferredTime = String(data.get("preferredTime") || "").trim();
  const website = String(data.get("website") || "").trim();
  if (website) { showToast("No se pudo procesar la solicitud."); return; }
  const message = String(data.get("message") || "").trim() || `Solicito información sobre ${propertyName}${propertyId ? ` (${propertyId})` : ""}.`;
  if (name.length < 2 || !/^\d{10,15}$/.test(normalizedPhone) || !form.elements.consent.checked) {
    showToast("Revisa el nombre, el teléfono (10 dígitos) y el consentimiento."); return;
  }
  const submitButton = form.querySelector('button[type="submit"]');
  // Abrir la pestaña durante el clic evita que el navegador bloquee WhatsApp tras esperar Firebase.
  const waTab = window.open("", "_blank");
  if (waTab) { waTab.document.title = "Preparando solicitud"; waTab.document.body.textContent = "Guardando tu solicitud antes de abrir WhatsApp…"; }
  if (submitButton) { submitButton.disabled = true; submitButton.textContent = "Guardando solicitud…"; }
  try {
    if (!window.rpmDb) throw new Error("unavailable: Firebase no está disponible");
    // Un visitante anónimo NO puede consultar publicLeads. Solo se permite crear.
    // La detección de duplicados debe hacerse desde el RPM autenticado o backend seguro.
    await window.rpmDb.collection("publicLeads").add({
      name, phone, normalizedPhone, email, message, propertyId, propertyName, preferredTime,
      consent: true, source: "portal", status: "nuevo", followUpStatus: "pendiente", repeatCount: 0,
      createdAt: window.firebase.firestore.Timestamp.now(),
      lastContactAt: window.firebase.firestore.Timestamp.now()
    });
    const text = `Hola, buen día. Solicito información sobre la propiedad ${propertyName}${propertyId ? ` (clave ${propertyId})` : ""}.\n\nNombre: ${name}\nTeléfono: ${phone}${email ? `\nCorreo: ${email}` : ""}\nHorario preferido: ${preferredTime || "Cualquier horario"}\nMensaje: ${message}\n\nQuedo pendiente de que un asesor me contacte. Muchas gracias.`;
    const url = rpmOfficialWaUrl(text);
    showToast("Solicitud registrada en el RPM. Abriendo WhatsApp…");
    closeModal(); form.reset();
    if (url && waTab) waTab.location.replace(url);
    else if (waTab) { waTab.close(); showToast("Solicitud guardada. WhatsApp oficial aún no está configurado."); }
    else if (url) { showToast("Solicitud guardada. Tu navegador bloqueó WhatsApp; habilita ventanas emergentes para este sitio."); }
  } catch (error) {
    if (waTab && !waTab.closed) waTab.close();
    console.error("Error al registrar interesado en publicLeads:", error?.code, error);
    const code = String(error?.code || "");
    showToast(code.includes("permission-denied") ? "Firebase rechazó la solicitud: revisa las reglas publicLeads de Firestore." : code.includes("unavailable") ? "No hay conexión con Firebase. Intenta de nuevo." : `No se guardó la solicitud${code ? ` (${code})` : ""}. Intenta nuevamente.`);
  } finally {
    if (submitButton) { submitButton.disabled = false; submitButton.textContent = "Enviar interés"; }
  }
});

async function loadPublicLeadsInbox() {
  const list = document.querySelector("#publicLeadsList");
  if (!list || !window.rpmDb) return;
  const summary = document.querySelector("#interestSummary");
  try {
    const snap = await window.rpmDb.collection("publicLeads").orderBy("createdAt", "desc").limit(50).get();
    const rows = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    document.querySelector("#interestBadge") && (document.querySelector("#interestBadge").textContent = String(rows.filter(x=>x.status==="nuevo").length));
    if (summary) summary.textContent = `${rows.length} solicitudes · ${rows.filter(x=>x.status==="nuevo").length} nuevas`;
    if (!rows.length) { list.innerHTML = '<div class="empty-state glass-panel"><h3>Sin solicitudes todavía</h3><p>Los nuevos interesados del portal aparecerán aquí.</p></div>'; return; }
    list.innerHTML = rows.map(lead => `<article class="public-lead-row glass-panel"><div><strong>${escapeHtml(lead.name||"Sin nombre")}</strong><small>${escapeHtml(lead.phone||"")} ${lead.email ? `· ${escapeHtml(lead.email)}` : ""}</small></div><div><span class="tag blue">${escapeHtml(lead.propertyName||"Consulta general")}</span><small>${escapeHtml(lead.message||"")}</small></div><div><strong>${escapeHtml(lead.preferredTime||"Cualquier horario")}</strong><small>${escapeHtml(lead.source||"portal")} · ${escapeHtml(lead.followUpStatus||"pendiente")}</small></div><div class="crm-card-actions"><button class="secondary-button convert-crm" data-lead-id="${escapeHtml(lead.id)}">Pasar a CRM</button><button class="secondary-button lead-whatsapp-admin" data-phone="${escapeHtml(lead.phone||"")}" data-property="${escapeHtml(lead.propertyName||"")}">WhatsApp</button></div></article>`).join("");
    list.querySelectorAll('.convert-crm').forEach(btn=>btn.addEventListener('click',()=>convertLeadToCrm(btn.dataset.leadId)));
    list.querySelectorAll('.lead-whatsapp-admin').forEach(btn=>btn.addEventListener('click',()=>{const phone=(btn.dataset.phone||'').replace(/\D/g,'');const msg=`Hola, te contactamos por tu interés en ${btn.dataset.property||'nuestra propiedad'}.`;rpmOpenOfficialWhatsapp(msg)}));
  } catch (error) { console.error("Lead inbox error", error); if(summary) summary.textContent="No se pudieron cargar las solicitudes"; }
}
document.querySelector("#refreshInterests")?.addEventListener("click", loadPublicLeadsInbox);
document.querySelector('[data-panel="interestsPanel"]')?.addEventListener("click", loadPublicLeadsInbox);

document.querySelector("#heroContact")?.addEventListener("click", () => rpmOpenOfficialWhatsapp("Hola, buen día. Me gustaría recibir información sobre sus propiedades disponibles."));
document.querySelectorAll("[data-scroll]").forEach((button) => button.addEventListener("click", () => document.querySelector(`#${button.dataset.scroll}`).scrollIntoView({ behavior: "smooth" })));
document.querySelector("#newLead")?.addEventListener("click", () => openLeadModal());


document.querySelector("#themeToggle")?.addEventListener("click", () => {
  const nextTheme = document.body.classList.contains("dark-mode") ? "light" : "dark";
  localStorage.setItem(themeStorageKey, nextTheme);
  applyTheme();
  showToast(nextTheme === "dark" ? "Modo oscuro activado." : "Modo claro activado.");
});
const logoSettingsForm = document.querySelector("#logoSettingsForm");
if (logoSettingsForm) {
  logoSettingsForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const value = event.currentTarget.logoUrl.value.trim();
    if (!value) {
      localStorage.removeItem(logoStorageKey);
    } else if (!normalizeImageUrl(value)) {
      showToast("Coloca un enlace válido de imagen o Google Drive.");
      return;
    } else {
      localStorage.setItem(logoStorageKey, value);
    }
    applySavedLogo();
    showToast(value ? "Logo actualizado correctamente." : "Logo original restaurado.");
  });
  document.querySelector("#resetLogoButton").addEventListener("click", () => {
    localStorage.removeItem(logoStorageKey);
    applySavedLogo();
    showToast("Logo original restaurado.");
  });
}
searchInput?.addEventListener("input", renderProperties);
typeSelect?.addEventListener("change", renderProperties);
applyTheme();
applySavedLogo();
if (document.body.classList.contains("confi-mode")) renderProperties();



// V3.3 · Gestión integral de unidades por desarrollo
let developmentUnits = [];
let editingUnitId = null;

function refreshDevelopmentSelectors() {
  const active = developments.filter(d => d.active !== false);
  [document.querySelector('#unitDevelopmentFilter'), document.querySelector('#unitDevelopmentId')].forEach(select => {
    if (!select) return;
    const current = select.value;
    select.innerHTML = (select.id === 'unitDevelopmentFilter' ? '<option value="">Seleccionar desarrollo</option>' : '<option value="">Selecciona...</option>') + active.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.name)}</option>`).join('');
    if (active.some(d => d.id === current)) select.value = current;
  });
}

function selectDevelopmentUnits(developmentId) {
  const filter = document.querySelector('#unitDevelopmentFilter');
  if (filter) filter.value = developmentId;
  loadDevelopmentUnits(developmentId);
  document.querySelector('#developmentUnitsGrid')?.scrollIntoView({behavior:'smooth', block:'start'});
}

async function loadDevelopmentUnits(developmentId = document.querySelector('#unitDevelopmentFilter')?.value || '') {
  refreshDevelopmentSelectors();
  const grid = document.querySelector('#developmentUnitsGrid');
  const title = document.querySelector('#unitsSectionTitle');
  if (!grid) return;
  const development = developments.find(d => d.id === developmentId);
  if (title) title.textContent = development ? `Unidades de ${development.name}` : 'Unidades del desarrollo';
  if (!developmentId) { grid.innerHTML='<div class="empty-state"><h3>Selecciona un desarrollo</h3><p>Desde aquí podrás crear y administrar todas sus unidades.</p></div>'; return; }
  try {
    if (window.rpmDb) {
      const snap = await window.rpmDb.collection('developmentUnits').where('developmentId','==',developmentId).get();
      developmentUnits = snap.docs.map(doc => ({id:doc.id, ...doc.data()}));
    }
  } catch(e) { console.warn('Units load fallback',e); }
  renderDevelopmentUnits();
}

function renderDevelopmentUnits() {
  const grid=document.querySelector('#developmentUnitsGrid'); if(!grid)return;
  const status=document.querySelector('#unitStatusFilter')?.value || 'all';
  const rows=developmentUnits.filter(u=>u.active!==false && (status==='all'||u.status===status));
  grid.innerHTML=rows.map(u=>`<article class="unit-card"><div class="unit-card-head"><strong>${escapeHtml(u.name)}</strong><span class="tag ${u.status==='Disponible'?'green':u.status==='Vendido'?'blue':'orange'}">${escapeHtml(u.status||'Disponible')}</span></div><small>${escapeHtml(u.type||'Unidad')} · ${escapeHtml(u.area||'Superficie pendiente')}</small><small>${u.rooms||0} recámaras · ${u.baths||0} baños</small><strong>${escapeHtml(u.price||'Precio por definir')}</strong><div class="development-actions">${u.demo?`<button class="secondary-button save-demo-unit" data-id="${escapeHtml(u.id)}">Guardar en Firebase</button>`:`<button class="secondary-button edit-unit" data-id="${escapeHtml(u.id)}">Editar</button><button class="danger-button delete-unit" data-id="${escapeHtml(u.id)}">Desactivar</button>`}</div></article>`).join('') || '<div class="empty-state"><h3>Sin unidades</h3><p>Agrega la primera unidad de este desarrollo.</p></div>';
  document.querySelectorAll('.edit-unit').forEach(b=>b.addEventListener('click',()=>openUnitModal(b.dataset.id)));
  document.querySelectorAll('.delete-unit').forEach(b=>b.addEventListener('click',()=>deactivateUnit(b.dataset.id)));
  document.querySelectorAll('.save-demo-unit').forEach(b=>b.addEventListener('click',()=>saveDemoUnit(b.dataset.id)));
}

function openUnitModal(unitId='') {
  const modal=document.querySelector('#unitModal'), form=document.querySelector('#unitForm'); if(!modal||!form)return;
  refreshDevelopmentSelectors(); form.reset(); editingUnitId=null;
  const unit=developmentUnits.find(u=>u.id===unitId);
  if(unit && !unit.demo){ editingUnitId=unitId; ['developmentId','name','type','status','price','area','rooms','baths','imageUrl','description'].forEach(k=>{if(form.elements[k]&&unit[k]!==undefined)form.elements[k].value=unit[k]}); form.elements.published.checked=unit.published!==false; }
  else { const current=document.querySelector('#unitDevelopmentFilter')?.value; if(current) form.elements.developmentId.value=current; form.elements.published.checked=true; }
  document.querySelector('#unitModalTitle').textContent=editingUnitId?'Editar unidad':'Nueva unidad'; modal.classList.add('open'); modal.setAttribute('aria-hidden','false');
}
function closeUnitModal(){const m=document.querySelector('#unitModal');if(m){m.classList.remove('open');m.setAttribute('aria-hidden','true')}}
async function saveUnit(e){e.preventDefault();if(!window.rpmDb){showToast('Firebase todavía no está disponible.');return} const f=e.currentTarget,d=Object.fromEntries(new FormData(f).entries()); const rec={developmentId:d.developmentId,name:d.name.trim(),type:d.type,status:d.status,price:d.price.trim(),area:d.area.trim(),rooms:Number(d.rooms||0),baths:Number(d.baths||0),imageUrl:d.imageUrl.trim(),description:d.description.trim(),published:f.elements.published.checked,active:true,updatedAt:window.firebase.firestore.FieldValue.serverTimestamp()}; try{if(editingUnitId)await window.rpmDb.collection('developmentUnits').doc(editingUnitId).update(rec);else{rec.createdAt=window.firebase.firestore.FieldValue.serverTimestamp();await window.rpmDb.collection('developmentUnits').add(rec)} closeUnitModal();document.querySelector('#unitDevelopmentFilter').value=d.developmentId;await loadDevelopmentUnits(d.developmentId);showToast(editingUnitId?'Unidad actualizada.':'Unidad creada.')}catch(err){console.error(err);showToast('No se pudo guardar la unidad. Revisa las reglas de Firebase.')}}
async function saveDemoUnit(){ showToast("Las unidades demo están deshabilitadas."); }
async function deactivateUnit(id){if(!window.rpmDb||!confirm('¿Desactivar esta unidad? No se eliminará físicamente.'))return;await window.rpmDb.collection('developmentUnits').doc(id).update({active:false,updatedAt:window.firebase.firestore.FieldValue.serverTimestamp()});await loadDevelopmentUnits(document.querySelector('#unitDevelopmentFilter').value);showToast('Unidad desactivada.');}

document.querySelector('#editSelectedDevelopment')?.addEventListener('click',()=>{
  const developmentId=document.querySelector('#unitDevelopmentFilter')?.value || '';
  if(!developmentId){showToast('Selecciona primero un desarrollo.');return;}
  openDevelopmentModal(developmentId);
});
document.querySelector('#newDevelopmentUnit')?.addEventListener('click',()=>openUnitModal());
document.querySelector('#unitDevelopmentFilter')?.addEventListener('change',e=>loadDevelopmentUnits(e.target.value));
document.querySelector('#unitStatusFilter')?.addEventListener('change',renderDevelopmentUnits);
document.querySelector('#unitForm')?.addEventListener('submit',saveUnit);
document.querySelectorAll('[data-close-unit-modal]').forEach(b=>b.addEventListener('click',closeUnitModal));

// V10.0.1 - Selectores Liquid Glass estables y reutilizables en todo el RPM.
(function initLiquidSelects(){
  const ids=['propertyType','publicOperationFilter','publicPriceFilter','publicZoneFilter','rpmPropertyStatus','unitDevelopmentFilter','unitStatusFilter','mapEntityFilter','mapZoneFilter','crmOwnerFilter','crmTypeFilter','crmAssigneeSelect','operationTypeFilter','operationStatusFilter','collectionStatusFilter','collectionDueFilter','dashboardPeriod','reportPeriod','reportOwner'];
  const registry=new Map();
  function closeAll(except){
    document.querySelectorAll('.rpm-select.is-open').forEach(root=>{
      if(root!==except){root.classList.remove('is-open');root.querySelector('.rpm-select__trigger')?.setAttribute('aria-expanded','false');}
    });
  }
  function enhance(select){
    if(!select || registry.has(select)) return;
    select.classList.add('rpm-native-select');
    select.setAttribute('aria-hidden','true');
    select.tabIndex=-1;
    const root=document.createElement('div'); root.className='rpm-select';
    const trigger=document.createElement('button'); trigger.type='button'; trigger.className='rpm-select__trigger'; trigger.setAttribute('aria-haspopup','listbox'); trigger.setAttribute('aria-expanded','false');
    const label=document.createElement('span'); label.className='rpm-select__label';
    const chevron=document.createElement('span'); chevron.className='rpm-select__chevron'; chevron.setAttribute('aria-hidden','true');
    trigger.append(label,chevron);
    const menu=document.createElement('div'); menu.className='rpm-select__menu'; menu.setAttribute('role','listbox');
    select.insertAdjacentElement('afterend',root); root.append(trigger,menu);
    function sync(){
      const current=select.options[select.selectedIndex]; label.textContent=current?.textContent||'Seleccionar'; menu.replaceChildren();
      [...select.options].forEach(opt=>{
        const b=document.createElement('button'); b.type='button'; b.className='rpm-select__option'+(opt.value===select.value?' is-selected':''); b.textContent=opt.textContent; b.dataset.value=opt.value; b.setAttribute('role','option'); b.setAttribute('aria-selected',opt.value===select.value?'true':'false');
        b.addEventListener('click',()=>{select.value=opt.value; select.dispatchEvent(new Event('change',{bubbles:true})); sync(); root.classList.remove('is-open'); trigger.setAttribute('aria-expanded','false');});
        menu.appendChild(b);
      });
    }
    trigger.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const opening=!root.classList.contains('is-open');closeAll(root);root.classList.toggle('is-open',opening);trigger.setAttribute('aria-expanded',String(opening));});
    select.addEventListener('change',sync);
    const observer=new MutationObserver(sync); observer.observe(select,{childList:true,subtree:true});
    registry.set(select,{sync,observer,root}); sync();
  }
  function start(){ids.forEach(id=>enhance(document.getElementById(id)));}
  document.addEventListener('click',()=>closeAll());
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeAll();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

// V5.0 - Catálogo público avanzado
['publicOperationFilter','publicPriceFilter','publicZoneFilter'].forEach(id=>document.getElementById(id)?.addEventListener('change',renderProperties));
document.getElementById('clearPublicFilters')?.addEventListener('click',()=>{if(searchInput)searchInput.value='';if(typeSelect)typeSelect.value='all';['publicOperationFilter','publicPriceFilter','publicZoneFilter'].forEach(id=>{const el=document.getElementById(id);if(el){el.value='all';el.dispatchEvent(new Event('change',{bubbles:true}))}});renderProperties();});
document.querySelectorAll('[data-close-detail-modal]').forEach(b=>b.addEventListener('click',closePublicPropertyDetail));
document.getElementById('propertyDetailModal')?.addEventListener('click',e=>{if(e.target.id==='propertyDetailModal')closePublicPropertyDetail()});

// V4.0 - Geolocalización, mapas y zonas
let rpmZones = [];
let rpmLeafletMap = null;
let rpmMapLayer = null;
let editingZoneId = null;

function hasCoordinates(item){ return v1206Coords(item); }
function zoneName(id){ return rpmZones.find(z=>z.id===id)?.name || ''; }
function refreshZoneSelectors(){
  const opts = rpmZones.filter(z=>z.active!==false).map(z=>`<option value="${escapeHtml(z.id)}">${escapeHtml(z.name)}</option>`).join('');
  ['propertyZoneId','developmentZoneId'].forEach(id=>{ const el=document.getElementById(id); if(!el)return; const v=el.value; el.innerHTML='<option value="">Sin zona asignada</option>'+opts; el.value=v; });
  const f=document.getElementById('mapZoneFilter'); if(f){const v=f.value; f.innerHTML='<option value="all">Todas las zonas</option>'+opts; f.value=[...f.options].some(o=>o.value===v)?v:'all';}
}
async function loadZones(){
  if(!window.rpmDb){ renderZones(); return; }
  try{ const snap=await window.rpmDb.collection('zones').get(); rpmZones=snap.docs.map(d=>({id:d.id,active:d.data().active!==false,...d.data()})); }
  catch(e){ console.warn('Zones load error',e); }
  refreshZoneSelectors(); renderZones(); renderGeoMap();
}
function renderZones(){
  const box=document.getElementById('zonesList'); if(!box)return;
  const rows=rpmZones.filter(z=>z.active!==false);
  box.innerHTML=rows.map(z=>`<div class="zone-row"><div class="zone-row-head"><div><strong>${escapeHtml(z.name)}</strong><small>${escapeHtml(z.municipality||'Municipio sin definir')}</small></div><span class="tag blue">${properties.filter(p=>p.zoneId===z.id&&p.active!==false).length+developments.filter(d=>d.zoneId===z.id&&d.active!==false)} registros</span></div><small>${escapeHtml(z.description||'Sin descripción territorial')}</small><small>${z.advisor?'Asesor: '+escapeHtml(z.advisor):'Sin asesor asignado'}</small><div class="zone-actions"><button class="text-button edit-zone" data-id="${escapeHtml(z.id)}">Editar</button><button class="text-button focus-zone" data-id="${escapeHtml(z.id)}">Ver mapa</button><button class="text-button delete-zone" data-id="${escapeHtml(z.id)}">Eliminar</button></div></div>`).join('')||'<div class="empty-state"><h3>Sin zonas registradas</h3><p>Crea la primera zona comercial para organizar el inventario.</p></div>';
  box.querySelectorAll('.edit-zone').forEach(b=>b.onclick=()=>openZoneModal(b.dataset.id));box.querySelectorAll('.delete-zone').forEach(b=>b.onclick=()=>removeZone(b.dataset.id));
  box.querySelectorAll('.focus-zone').forEach(b=>b.onclick=()=>{const z=rpmZones.find(x=>x.id===b.dataset.id);if(z&&hasCoordinates(z)&&rpmLeafletMap)rpmLeafletMap.setView([z.latitude,z.longitude],15)});
  const gs=document.getElementById('geoStats'); if(gs){const p=properties.filter(x=>x.active!==false&&hasCoordinates(x)).length,d=developments.filter(x=>x.active!==false&&hasCoordinates(x)).length;gs.innerHTML=`<div><strong>${rows.length}</strong><span>Zonas activas</span></div><div><strong>${p}</strong><span>Propiedades geolocalizadas</span></div><div><strong>${d}</strong><span>Desarrollos geolocalizados</span></div><div><strong>${properties.filter(x=>x.locationPrivacy==='approximate').length+developments.filter(x=>x.locationPrivacy==='approximate').length}</strong><span>Ubicaciones aproximadas</span></div>`;}
}
function initGeoMap(){
  const el=document.getElementById('rpmMap'); if(!el||!el.closest('.active-panel')||!window.L)return;
  if(!rpmLeafletMap){rpmLeafletMap=L.map(el,{scrollWheelZoom:true}).setView([20.8169,-102.7635],13);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(rpmLeafletMap);rpmMapLayer=L.layerGroup().addTo(rpmLeafletMap);}
  setTimeout(()=>rpmLeafletMap.invalidateSize(),80);
}
function renderGeoMap(){
  const status=document.getElementById('rpmMapStatus');
  if(!status?.closest('.active-panel'))return;
  if(!window.L){status.textContent='No se pudo iniciar el mapa. Recarga esta página.';return;}
  initGeoMap(); if(!rpmLeafletMap||!rpmMapLayer)return; rpmMapLayer.clearLayers();
  const type=document.getElementById('mapEntityFilter')?.value||'all', zid=document.getElementById('mapZoneFilter')?.value||'all';
  const items=[];
  if(type==='all'||type==='property') properties.filter(x=>x.active!==false&&hasCoordinates(x)&&(zid==='all'||x.zoneId===zid)).forEach(x=>items.push({...x,_kind:'Propiedad'}));
  if(type==='all'||type==='development') developments.filter(x=>x.active!==false&&hasCoordinates(x)&&(zid==='all'||x.zoneId===zid)).forEach(x=>items.push({...x,_kind:'Desarrollo'}));
  if(type==='all'||type==='zone')rpmZones.filter(z=>z.active!==false&&hasCoordinates(z)&&(zid==='all'||z.id===zid)).forEach(z=>{const pin=L.divIcon({className:'rpm-zone-pin',html:'<span style="display:block;background:#e69b30;border:3px solid white;border-radius:50%;width:18px;height:18px;box-shadow:0 2px 8px #0005"></span>',iconSize:[24,24]});L.marker([Number(z.latitude),Number(z.longitude)],{icon:pin}).addTo(rpmMapLayer).bindPopup('<strong>Zona: '+escapeHtml(z.name)+'</strong><br>'+escapeHtml(z.municipality||''));});items.forEach(x=>{const m=L.marker([Number(x.latitude),Number(x.longitude)]).addTo(rpmMapLayer);m.bindPopup(`<div class="geo-popup"><strong>${escapeHtml(x.name||'Sin nombre')}</strong><small>${x._kind} · ${escapeHtml(zoneName(x.zoneId)||x.zone||x.city||'Sin zona')}</small><small>${escapeHtml(x.status||x.type||'')}</small><small>Privacidad: ${x.locationPrivacy==='approximate'?'Aproximada':x.locationPrivacy==='private'?'Privada':'Exacta'}</small></div>`)});
  const pins=rpmMapLayer.getLayers();
  status.textContent=pins.length?'':'No hay registros con coordenadas para estos filtros.';
  rpmLeafletMap.invalidateSize();
  if(pins.length)rpmLeafletMap.fitBounds(L.latLngBounds(pins.map(x=>x.getLatLng())),{maxZoom:15,padding:[20,20]});
}
function openZoneModal(id=''){const m=document.getElementById('zoneModal'),f=document.getElementById('zoneForm');if(!m||!f)return;editingZoneId=id||null;f.reset();const z=rpmZones.find(x=>x.id===id);if(z)['name','municipality','advisor','latitude','longitude','description'].forEach(k=>{if(f.elements[k]&&z[k]!==undefined)f.elements[k].value=z[k]});document.getElementById('zoneModalTitle').textContent=z?'Editar zona comercial':'Nueva zona comercial';m.classList.add('open');m.setAttribute('aria-hidden','false')}
function closeZoneModal(){const m=document.getElementById('zoneModal');if(m){m.classList.remove('open');m.setAttribute('aria-hidden','true')}}
async function saveZone(e){e.preventDefault();if(!window.rpmDb){showToast('Firebase todavía no está disponible.');return}const f=e.currentTarget,d=Object.fromEntries(new FormData(f).entries()),rec={name:d.name.trim(),municipality:d.municipality.trim(),advisor:d.advisor.trim(),latitude:d.latitude?Number(d.latitude):null,longitude:d.longitude?Number(d.longitude):null,description:d.description.trim(),active:true,updatedAt:firebase.firestore.FieldValue.serverTimestamp()};try{if(editingZoneId)await rpmDb.collection('zones').doc(editingZoneId).update(rec);else{rec.createdAt=firebase.firestore.FieldValue.serverTimestamp();await rpmDb.collection('zones').add(rec)}closeZoneModal();await loadZones();showToast(editingZoneId?'Zona actualizada.':'Zona creada.')}catch(err){console.error(err);showToast('No se pudo guardar la zona. Revisa las reglas de Firebase.')}}

async function removeZone(id){const z=rpmZones.find(x=>x.id===id);if(!z||!window.rpmDb)return;const used=properties.filter(p=>p.zoneId===id&&p.active!==false).length+developments.filter(d=>d.zoneId===id&&d.active!==false).length;if(used){showToast('Zona en uso por '+used+' inmuebles. Reasígnalos antes de eliminarla.');return;}if(!confirm('¿Eliminar la zona '+z.name+'? Esta acción no se puede deshacer.'))return;try{await window.rpmDb.collection('zones').doc(id).delete();await loadZones();showToast('Zona eliminada.');}catch(e){console.error('Error eliminando zona',e);showToast('No se pudo eliminar la zona: revisa permisos de Firestore.');}}
async function recoverTerraser(){ showToast("TERRASER debe administrarse como desarrollo real en Firestore."); }
document.getElementById('recoverTerraser')?.addEventListener('click',recoverTerraser);
document.getElementById('newZone')?.addEventListener('click',()=>openZoneModal());
document.getElementById('zoneForm')?.addEventListener('submit',saveZone);
document.querySelectorAll('[data-close-zone-modal]').forEach(b=>b.addEventListener('click',closeZoneModal));
document.getElementById('mapEntityFilter')?.addEventListener('change',renderGeoMap);
document.getElementById('mapZoneFilter')?.addEventListener('change',renderGeoMap);
document.querySelector('[data-panel="mapsPanel"]')?.addEventListener('click',()=>{renderGeoMap();void Promise.allSettled([loadZones(),loadRpmProperties(),loadDevelopments()]).then(renderGeoMap)});

// V7.0 - CRM inmobiliario
const CRM_STAGES=['Nuevo','Contactado','Calificado','Visita agendada','Negociación','Cerrado','Perdido'];
// V12.2 · CRM jerárquico y propiedad comercial de datos.
let rpm122Me=null, rpm122TeamUsers=[], rpm122ContextPromise=null;
function rpm122Role(r){return r==='admin'?'administrador':r==='asesor'?'consultor':r;}
function rpm122IsAdmin(){return ['superadmin','administrador'].includes(rpm122Role(rpm122Me?.role));}
function rpm122TeamPathFor(u){const ancestors=Array.isArray(u?.ancestorUids)?u.ancestorUids:[];return [...new Set([...ancestors,u?.uid].filter(Boolean))];}
async function rpm122LoadContext(){
  const profile=window.rpmCurrentProfile;
  if (!profile || window.rpmAuth?.currentUser?.uid !== profile.uid) return null;
  if (rpm122ContextPromise) return rpm122ContextPromise;
  rpm122ContextPromise=(async()=>{
    let me=profile, users=[];
    try {
      me=await rpm121Api('/me');
      if(me.uid!==profile.uid) me=profile;
      if(rpm122Role(me.role)!=='vendedor') {
        try { const result=await rpm121Api('/users'); users=Array.isArray(result.users)?result.users:[]; }
        catch { /* El perfil autenticado permite trabajar con los prospectos disponibles. */ }
      }
    } catch { /* El servicio de equipos puede no estar publicado en una vista previa. */ }
    if (window.rpmCurrentProfile !== profile || window.rpmAuth?.currentUser?.uid !== profile.uid) return null;
    rpm122Me=me;
    rpm122TeamUsers=[me,...users.filter(u=>u?.uid && u.uid!==me.uid)];
    rpm122ApplyUi();
    return me;
  })();
  return rpm122ContextPromise;
}
function rpm122ApplyUi(){const r=rpm122Role(rpm122Me?.role||window.rpmCurrentProfile?.role);const leadManager=['superadmin','administrador'].includes(r);document.querySelectorAll('[data-panel="interestsPanel"]').forEach(b=>b.hidden=!leadManager);const p=document.getElementById('interestsPanel');if(p)p.hidden=!leadManager;const readOnly=r==='consulta';['newCrmContact','newOperation','newCollectionAccount'].forEach(id=>{const el=document.getElementById(id);if(el)el.hidden=readOnly;});}
function rpm122Assignee(uid){return rpm122TeamUsers.find(u=>u.uid===uid)||((rpm122Me?.uid===uid)?rpm122Me:null);}
function rpm122FillAssignees(selected=''){const el=document.getElementById('crmAssigneeSelect');if(!el)return;const rows=rpm122TeamUsers.filter(u=>u.active!==false&&u.status!=='suspendido');el.innerHTML=rows.map(u=>`<option value="${crmEsc(u.uid)}">${crmEsc(u.name||u.folio||u.email||u.uid)} · ${crmEsc(RPM121_ROLE_LABELS[u.role]||u.role||'Usuario')}</option>`).join('');const preferred=selected&&rows.some(u=>u.uid===selected)?selected:(rpm122Me?.uid||rows[0]?.uid||'');el.value=preferred;}
function rpm122OwnershipFor(uid){const u=rpm122Assignee(uid)||rpm122Me||{};return {ownerUid:u.uid||'',ownerName:u.name||u.folio||u.email||'Sin asignar',owner:u.name||u.folio||u.email||'Sin asignar',brokerUid:u.rootBrokerUid||((rpm122Role(u.role)==='broker')?u.uid:(rpm122Me?.rootBrokerUid||'')),teamPath:rpm122TeamPathFor(u)};}
function rpm122CrmQuery(collection){
 const u=window.rpmCurrentProfile;
 if(!u?.uid)throw Error('Sesión no disponible');
 const q=rpmDb.collection(collection);
 return ['superadmin','administrador'].includes(rpm122Role(u.role))?q:q.where('teamPath','array-contains',u.uid);
}
function rpmScopedQuery(name){
 return ['crmContacts','crmActivities','operations','collections','collectionPayments','documents'].includes(name)?rpm122CrmQuery(name):rpmDb.collection(name);
}
function rpmCopyOwnership(row){
 return {ownerUid:row?.ownerUid||'',teamPath:Array.isArray(row?.teamPath)?row.teamPath:[],ownerName:row?.ownerName||row?.owner||''};
}
function rpmSortRecent(rows,field){
 const millis=v=>v?.toMillis?.()||Date.parse(v||'')||0;
 return rows.sort((a,b)=>millis(b[field])-millis(a[field]));
}

let crmContacts=[], crmActivities=[], editingCrmId=null, activeCrmId=null;
let crmView='active', crmDraggingId=null;
function crmEsc(v){return escapeHtml(String(v??''))}
function crmDate(v){if(!v)return 'Sin fecha';try{const d=v.toDate?v.toDate():new Date(v);return d.toLocaleString('es-MX',{dateStyle:'medium',timeStyle:'short'})}catch{return 'Sin fecha'}}
async function loadCrm(){const box=document.getElementById('crmKanban');if(!box)return;if(!window.rpmDb){renderCrm();return}try{if(!await rpm122LoadContext())return;const cq=rpm122CrmQuery('crmContacts'),aq=rpm122CrmQuery('crmActivities');const [c,a]=await Promise.all([cq.limit(250).get(),aq.limit(500).get()]);crmContacts=c.docs.map(d=>({id:d.id,...d.data()})).sort((x,y)=>String(y.updatedAt?.seconds||'').localeCompare(String(x.updatedAt?.seconds||'')));crmActivities=a.docs.map(d=>({id:d.id,...d.data()}));renderCrm()}catch(e){console.error('CRM load',e);box.innerHTML='<div class="empty-state glass-panel"><h3>No se pudo cargar el CRM jerárquico</h3><p>Verifica V12.2, el servicio de equipos y las reglas de Firestore.</p></div>'}}
function filteredCrm(){const q=(document.getElementById('crmSearch')?.value||'').toLowerCase().trim(),owner=document.getElementById('crmOwnerFilter')?.value||'all',type=document.getElementById('crmTypeFilter')?.value||'all';return crmContacts.filter(c=>c.active!==false&&!c.deleted&&(!q||[c.name,c.phone,c.email,c.propertyName,c.ownerName,c.owner].some(x=>String(x||'').toLowerCase().includes(q)))&&(owner==='all'||(c.ownerName||c.owner)===owner)&&(type==='all'||c.contactType===type))}
function crmCard(c){return `<article class="crm-contact-card" draggable="${crmView==='active'?'true':'false'}" data-crm-id="${crmEsc(c.id)}" tabindex="0"><div class="crm-card-title"><strong>${crmEsc(c.name||'Sin nombre')}</strong>${crmView==='active'?'<span class="crm-drag-hint" title="Arrastra a otra etapa">⠿ Mover</span>':''}</div><small>${crmEsc(c.propertyName||c.contactType||'Sin inmueble relacionado')}</small><div class="crm-contact-meta"><span class="tag blue">${crmEsc(c.contactType||'Nuevo')}</span>${(c.ownerName||c.owner)?`<span class="tag green">${crmEsc(c.ownerName||c.owner)}</span>`:''}</div><span class="crm-contact-next">${crmEsc(c.nextAction||'Sin próxima acción')}${c.nextActionAt?' · '+crmDate(c.nextActionAt):''}</span></article>`}
function renderCrm(){const badge=document.getElementById('crmSidebarCount');if(badge)badge.textContent=String(crmContacts.filter(c=>c.active!==false&&!c.deleted&&!c.archived).length);const box=document.getElementById('crmKanban');if(!box)return;const all=filteredCrm(),active=all.filter(c=>!c.archived&&!['Cerrado','Perdido'].includes(c.stage)),finalized=all.filter(c=>!c.archived&&['Cerrado','Perdido'].includes(c.stage)),archived=all.filter(c=>c.archived===true);const counts={active:active.length,finalized:finalized.length,archived:archived.length};document.querySelectorAll('[data-crm-view]').forEach(b=>{b.classList.toggle('is-selected',b.dataset.crmView===crmView);const n=b.querySelector('.crm-view-count');if(n)n.textContent=counts[b.dataset.crmView]});const owners=[...new Set(crmContacts.map(x=>x.ownerName||x.owner).filter(Boolean))].sort(),of=document.getElementById('crmOwnerFilter');if(of){const v=of.value;of.innerHTML='<option value="all">Todos los responsables</option>'+owners.map(x=>`<option>${crmEsc(x)}</option>`).join('');of.value=owners.includes(v)||v==='all'?v:'all'}const sum=document.getElementById('crmSummary');if(sum){const due=active.filter(x=>x.nextActionAt&&new Date(x.nextActionAt)<=new Date()).length;sum.innerHTML=`<div><strong>${active.length}</strong><span>En seguimiento</span></div><div><strong>${finalized.length}</strong><span>Finalizados</span></div><div><strong>${archived.length}</strong><span>Archivados</span></div><div><strong>${due}</strong><span>Acciones vencidas / hoy</span></div>`}const rows=crmView==='active'?active:crmView==='finalized'?finalized:archived;if(crmView==='active'){box.innerHTML=CRM_STAGES.slice(0,5).map(stage=>{const arr=rows.filter(x=>(x.stage||'Nuevo')===stage);return `<section class="crm-stage" data-drop-stage="${crmEsc(stage)}"><div class="crm-stage-head"><span>${stage}</span><b>${arr.length}</b></div>${arr.map(crmCard).join('')||'<div class="crm-empty">Arrastra aquí un prospecto</div>'}</section>`}).join('')+`<section class="crm-stage crm-final-drop" data-drop-stage="Cerrado"><div class="crm-stage-head">Finalizar: Cerrado</div><div class="crm-empty">Suelta aquí para finalizar</div></section><section class="crm-stage crm-final-drop" data-drop-stage="Perdido"><div class="crm-stage-head">Finalizar: Perdido</div><div class="crm-empty">Suelta aquí para finalizar</div></section>`}else{box.innerHTML=`<div class="crm-record-grid">${rows.map(c=>`<div class="crm-record">${crmCard(c)}<small>Etapa: ${crmEsc(c.stage||'Nuevo')}</small><button type="button" class="secondary-button crm-archive-action" data-action="${crmView==='finalized'?'archive':'restore'}" data-id="${crmEsc(c.id)}">${crmView==='finalized'?'Archivar':'Restaurar al CRM'}</button></div>`).join('')||'<div class="crm-empty">No hay contactos en esta sección.</div>'}</div>`}box.querySelectorAll('[data-crm-id]').forEach(el=>{el.addEventListener('click',e=>{if(e.target.closest('button'))return;openCrmDetail(el.dataset.crmId)});el.addEventListener('keydown',e=>{if(e.key==='Enter')openCrmDetail(el.dataset.crmId)});el.addEventListener('dragstart',e=>{if(crmView!=='active'){e.preventDefault();return;}crmDraggingId=el.dataset.crmId;e.dataTransfer.setData('text/plain',crmDraggingId);e.dataTransfer.effectAllowed='move';el.classList.add('is-dragging')});el.addEventListener('dragend',()=>{crmDraggingId=null;el.classList.remove('is-dragging')})});box.querySelectorAll('[data-drop-stage]').forEach(el=>{el.addEventListener('dragover',e=>{e.preventDefault();el.classList.add('drag-over')});el.addEventListener('dragleave',()=>el.classList.remove('drag-over'));el.addEventListener('drop',async e=>{e.preventDefault();el.classList.remove('drag-over');const id=e.dataTransfer.getData('text/plain')||crmDraggingId;await crmMoveStage(id,el.dataset.dropStage)})});box.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('click',async e=>{e.stopPropagation();await crmSetArchived(b.dataset.id,b.dataset.action==='archive')}))}
async function crmMoveStage(id,stage){const c=crmContacts.find(x=>x.id===id);if(!c||!CRM_STAGES.includes(stage)||c.stage===stage)return;if(['Cerrado','Perdido'].includes(stage)&&!window.confirm(`¿Marcar a ${c.name||'este contacto'} como ${stage}? Quedará en Finalizados.`))return;const old=c.stage;c.stage=stage;renderCrm();try{await rpmDb.collection('crmContacts').doc(id).update({stage,archived:false,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});await rpmDb.collection('crmActivities').add({contactId:id,type:'Cambio de etapa',summary:`${old||'Nuevo'} → ${stage}`,ownerUid:c.ownerUid||'',ownerName:c.ownerName||c.owner||'',teamPath:Array.isArray(c.teamPath)?c.teamPath:[],brokerUid:c.brokerUid||'',actorUid:rpm122Me?.uid||'',createdAt:firebase.firestore.FieldValue.serverTimestamp()});await loadCrm();showToast('Etapa actualizada.')}catch(err){console.error('CRM cambio de etapa',err);c.stage=old;renderCrm();showToast('No se pudo cambiar la etapa en Firebase.')}}
async function crmSetArchived(id,archive){const c=crmContacts.find(x=>x.id===id);if(!c)return;if(archive&&!['Cerrado','Perdido'].includes(c.stage)){showToast('Primero finaliza el contacto.');return}if(!window.confirm(archive?`¿Archivar a ${c.name}? Sus datos e historial se conservarán.`:`¿Restaurar a ${c.name} a la etapa Contactado?`))return;const previous={archived:c.archived,stage:c.stage};c.archived=archive;if(!archive)c.stage='Contactado';renderCrm();try{await rpmDb.collection('crmContacts').doc(id).update({archived:archive,...(!archive?{stage:'Contactado'}:{}),updatedAt:firebase.firestore.FieldValue.serverTimestamp()});await rpmDb.collection('crmActivities').add({contactId:id,type:archive?'Archivado':'Restauración',summary:archive?'Contacto archivado':'Contacto restaurado a Contactado',ownerUid:c.ownerUid||'',ownerName:c.ownerName||c.owner||'',teamPath:Array.isArray(c.teamPath)?c.teamPath:[],brokerUid:c.brokerUid||'',actorUid:rpm122Me?.uid||'',createdAt:firebase.firestore.FieldValue.serverTimestamp()});await loadCrm()}catch(err){console.error(err);Object.assign(c,previous);renderCrm();showToast('No se pudo actualizar el archivo.') }}
document.addEventListener('click', e=>{const b=e.target.closest('[data-crm-view]');if(!b)return;crmView=b.dataset.crmView;renderCrm();});
async function openCrmModal(id='',seed={}){const m=document.getElementById('crmContactModal'),f=document.getElementById('crmContactForm');if(!m||!f)return;if(!await rpm122LoadContext()){showToast("No hay una sesión autorizada para el CRM.");return;}editingCrmId=id||null;f.reset();const c=id?crmContacts.find(x=>x.id===id):seed;['sourceLeadId','name','phone','email','contactType','stage','propertyName','nextAction','nextActionAt','source','preferences','notes'].forEach(k=>{if(f.elements[k]&&c?.[k]!=null)f.elements[k].value=c[k]});rpm122FillAssignees(c?.ownerUid||rpm122Me?.uid||'');f.elements.ownerUid.disabled=!!id;document.getElementById('crmContactModalTitle').textContent=id?'Editar contacto':'Nuevo contacto';m.classList.add('open');m.setAttribute('aria-hidden','false')}
function closeCrmModal(){const m=document.getElementById('crmContactModal');m?.classList.remove('open');m?.setAttribute('aria-hidden','true')}
async function saveCrmContact(e){
 e.preventDefault();
 const f=e.currentTarget,button=f.querySelector('[type=submit]'),id=editingCrmId;
 if(!rpmCanWriteRecords()||!window.rpmDb||button.disabled)return;
 button.disabled=true;
 try{
   if(!await rpm122LoadContext())throw Error('Inicia sesión de nuevo.');
   const d=Object.fromEntries(new FormData(f).entries());
   const old=id?crmContacts.find(c=>c.id===id):null;
   if(id&&!old)throw Error('Contacto no disponible.');
   if(!id&&!rpm122Assignee(d.ownerUid))throw Error('Elige un responsable activo.');
   const own=id?{}:rpm122OwnershipFor(d.ownerUid);
   const ts=firebase.firestore.FieldValue.serverTimestamp();
   const rec={name:d.name.trim(),phone:d.phone.trim(),email:d.email.trim(),contactType:d.contactType,stage:d.stage,
     ...own,propertyName:d.propertyName.trim(),nextAction:d.nextAction.trim(),nextActionAt:d.nextActionAt||'',
     source:d.source.trim()||'Manual',preferences:d.preferences.trim(),notes:d.notes.trim(),updatedAt:ts};
   if(id)await rpmDb.collection('crmContacts').doc(id).update(rec);
   else{
     const leadId=d.sourceLeadId||'';
     if(leadId&&!rpm122IsAdmin())throw Error('La asignación de solicitudes es de Administración.');
     const contacts=rpmDb.collection('crmContacts'),ref=leadId?contacts.doc('portal-'+leadId):contacts.doc();
     const act=rpmDb.collection('crmActivities').doc();
     Object.assign(rec,{sourceLeadId:leadId,active:true,deleted:false,archived:false,createdByUid:rpm122Me.uid,createdAt:ts});
     const history={contactId:ref.id,type:'Alta',summary:'Contacto creado en CRM',...own,actorUid:rpm122Me.uid,createdAt:ts};
     if(leadId){
       const inbox=rpmDb.collection('publicLeads').doc(leadId);
       await rpmDb.runTransaction(async tx=>{
         const src=await tx.get(inbox);
         if(!src.exists||src.data().followUpStatus==='crm')throw Error('Ya se asignó esta solicitud.');
         tx.set(ref,rec);tx.set(act,history);tx.update(inbox,{followUpStatus:'crm',status:'atendido'});
       });
     }else{
       const batch=rpmDb.batch();batch.set(ref,rec);batch.set(act,history);await batch.commit();
     }
   }
   closeCrmModal();await loadCrm();if(rpm122IsAdmin())await loadPublicLeadsInbox();
   showToast(id?'Contacto actualizado.':'Contacto agregado al CRM.');
 }catch(err){console.error('Guardar contacto',err);showToast(err.code?rpmWriteError(err,'No se pudo guardar.'):err.message||'No se pudo guardar.');}
 finally{button.disabled=false;}
}
async function convertLeadToCrm(id){if(!window.rpmDb)return;try{const s=await rpmDb.collection('publicLeads').doc(id).get();if(!s.exists)return;const l=s.data();const dup=crmContacts.find(c=>c.sourceLeadId===id)||(l.normalizedPhone&&crmContacts.find(c=>String(c.phone||'').replace(/\D/g,'')===l.normalizedPhone&&c.propertyName===l.propertyName));if(dup){openCrmDetail(dup.id);showToast('Este interesado ya está en el CRM.');return}openCrmModal('',{sourceLeadId:id,name:l.name,phone:l.phone,email:l.email||'',contactType:'Nuevo',stage:'Nuevo',propertyName:l.propertyName||'',source:l.source||'Portal',notes:l.message||'',nextAction:'Primer contacto'})}catch(e){console.error(e);showToast('No se pudo preparar el contacto.')}}
function openCrmDetail(id, operationId=''){const c=crmContacts.find(x=>x.id===id),m=document.getElementById('crmDetailModal'),box=document.getElementById('crmDetailContent');if(!c||!m||!box)return;activeCrmId=id;const acts=crmActivities.filter(a=>a.contactId===id);box.innerHTML=`<div class="crm-detail-head"><span class="eyebrow">EXPEDIENTE COMERCIAL</span><h3>${crmEsc(c.name)}</h3><p>${crmEsc(c.phone)}${c.email?' · '+crmEsc(c.email):''}</p></div><div class="crm-detail-grid"><div><small>Etapa</small><strong>${crmEsc(c.stage||'Nuevo')}</strong></div><div><small>Perfil</small><strong>${crmEsc(c.contactType||'Nuevo')}</strong></div><div><small>Interés</small><strong>${crmEsc(c.propertyName||'Sin inmueble')}</strong></div><div><small>Responsable</small><strong>${crmEsc(c.ownerName||c.owner||'Sin asignar')}</strong></div><div><small>Próxima acción</small><strong>${crmEsc(c.nextAction||'Sin definir')}</strong><small>${crmDate(c.nextActionAt)}</small></div><div><small>Fuente</small><strong>${crmEsc(c.source||'Manual')}</strong></div></div><div class="crm-card-actions">${operationId?'<button class="secondary-button" id="crmBackOperation" type="button">Volver al expediente de operación</button>':''}<button class="primary-button" id="crmEditCurrent">Editar ficha</button><button class="secondary-button" id="crmWhatsappCurrent">WhatsApp</button><button class="secondary-button crm-delete-button" id="crmDeleteCurrent" type="button">Eliminar prospecto</button></div><h4>Registrar acción</h4><form id="crmActivityForm" class="crm-activity-form"><select name="type"><option>Llamada</option><option>WhatsApp</option><option>Nota</option><option>Cita</option><option>Visita</option><option>Correo</option></select><input name="when" type="datetime-local"/><input name="summary" required placeholder="Resultado / próxima acción"/><button type="submit" class="primary-button">Registrar acción</button></form><p id="actionStatus" class="map-provider-note" role="status"></p><h4>Historial</h4><div class="crm-timeline">${acts.map(a=>`<div class="crm-activity"><strong>${crmEsc(a.type||'Actividad')}</strong><small>${crmDate(a.createdAt)}</small><div>${crmEsc(a.summary||'')}</div></div>`).join('')||'<div class="crm-empty">Sin actividades registradas.</div>'}</div>`;box.querySelector('#crmEditCurrent').onclick=()=>{m.classList.remove('open');openCrmModal(id)};box.querySelector('#crmWhatsappCurrent').onclick=()=>rpmOpenOfficialWhatsapp('Hola '+(c.name||'')+', doy seguimiento a tu interés en '+(c.propertyName||'nuestra oferta inmobiliaria')+'.');box.querySelector('#crmDeleteCurrent').onclick=()=>rpm222DeleteCrm(id);const activityForm=box.querySelector('#crmActivityForm');
 activityForm.hidden=!rpmCanWriteRecords();
 if(activityForm.hidden)activityForm.style.display='none';
 activityForm.onsubmit=e=>saveCrmActivity(e,id,operationId);
 box.querySelector('#crmBackOperation')?.addEventListener('click',()=>{rpmCloseDetail('crmDetailModal');openOperationDetail(operationId);});m.classList.add('open');m.setAttribute('aria-hidden','false')}
async function rpm222DeleteCrm(id){
  const c=crmContacts.find(x=>x.id===id);
  if(!c)return;
  await rpm122LoadContext();
  const role=rpm122Role(rpm122Me?.role||window.rpmCurrentProfile?.role||'');
  if(!['superadmin','administrador'].includes(role)){
    showToast('Solo Administración puede eliminar prospectos.');return;
  }
  // Confirmation 1: deliberate user intent.
  if(!window.confirm(`PASO 1 DE 2\n\n¿Retirar a ${c.name} del CRM?\nSe conservarán su expediente y actividades en Firestore.`))return;
  // Confirmation 2: type exact word to prevent accidental deletion.
  const word=window.prompt(`PASO 2 DE 2\n\nEscribe ELIMINAR para confirmar que deseas retirar a ${c.name}.`);
  if(word!=='ELIMINAR'){showToast('Eliminación cancelada.');return;}
  try{
    const stamp=firebase.firestore.FieldValue.serverTimestamp();
    const batch=rpmDb.batch();
    batch.update(rpmDb.collection('crmContacts').doc(id),{deleted:true,deletedAt:stamp,deletedByUid:rpm122Me?.uid||'',updatedAt:stamp});
    const activity=rpmDb.collection('crmActivities').doc();
    batch.set(activity,{contactId:id,type:'Eliminación lógica',summary:'Prospecto retirado del CRM mediante confirmación doble',ownerUid:c.ownerUid||'',ownerName:c.ownerName||c.owner||'',brokerUid:c.brokerUid||'',teamPath:Array.isArray(c.teamPath)?c.teamPath:[],actorUid:rpm122Me?.uid||'',createdAt:stamp});
    await batch.commit();
    document.getElementById('crmDetailModal')?.classList.remove('open');
    await loadCrm();
    showToast('Prospecto retirado. El historial se conservó.');
  }catch(error){console.error('CRM soft delete',error);showToast('No se pudo retirar el prospecto. Revisa los permisos de Firestore.');}
}
function rpmCanWriteRecords(){
 const r=rpm122Role(window.rpmCurrentProfile?.role);
 return !document.body.classList.contains('rpm-locked') && ['superadmin','administrador','direccion','broker','consultor','vendedor','cobranza'].includes(r);
}
function rpmCloseDetail(id){
 const el=document.getElementById(id);
 if(el?.contains(document.activeElement))document.activeElement.blur();
 el?.classList.remove('open');el?.setAttribute('aria-hidden','true');
}
function rpmWriteError(error,message){
 const code=String(error?.code||'').split('/').pop();
 if(code==='permission-denied')return message+' Firebase rechazó el permiso para esta cuenta.';
 if(code==='unauthenticated')return message+' Vuelve a iniciar sesión.';
 if(['unavailable','deadline-exceeded'].includes(code))return message+' No se pudo confirmar la conexión con Firebase.';
 return message+' No se confirmó el guardado. Revisa la conexión e inténtalo de nuevo.';
}
async function saveCrmActivity(e,id,operationId=''){
 e.preventDefault();
 const form=e.currentTarget, btn=form.querySelector('[type=submit]'), status=document.getElementById('actionStatus');
 const c=crmContacts.find(x=>x.id===id);
 if(!rpmCanWriteRecords()||!window.rpmDb||!c||btn.disabled)return;
 const d=Object.fromEntries(new FormData(form));
 if(!d.summary.trim()){status.textContent='Escribe el resultado o la próxima acción.';return;}
 btn.disabled=true;status.textContent='Registrando acción…';
 const own=rpm122OwnershipFor(c.ownerUid||rpm122Me?.uid);
 if(c.ownerUid){own.ownerUid=c.ownerUid;own.ownerName=c.ownerName||c.owner||own.ownerName;own.owner=own.ownerName;}
 if(Array.isArray(c.teamPath))own.teamPath=c.teamPath;
 if(c.brokerUid)own.brokerUid=c.brokerUid;
 const timestamp=firebase.firestore.FieldValue.serverTimestamp();
 const record={contactId:id,type:d.type,summary:d.summary.trim(),scheduledAt:d.when||'',...own,actorUid:window.rpmCurrentProfile?.uid||rpm122Me?.uid||'',createdAt:timestamp};
 if(operationId)record.operationId=operationId;
 try{
   const batch=rpmDb.batch();
   batch.set(rpmDb.collection('crmActivities').doc(),record);
   batch.update(rpmDb.collection('crmContacts').doc(id),{lastActivityAt:timestamp,updatedAt:timestamp});
   await batch.commit();
 }catch(error){console.error('Registro de acción',error);status.textContent=rpmWriteError(error,'No se pudo registrar la acción.');btn.disabled=false;return;}
 await loadCrm();
 if(document.getElementById('crmDetailModal')?.classList.contains('open')&&id===activeCrmId)openCrmDetail(id,operationId);
 showToast('Acción registrada.');
}
document.getElementById('newCrmContact')?.addEventListener('click',()=>openCrmModal());document.getElementById('crmContactForm')?.addEventListener('submit',saveCrmContact);document.querySelectorAll('[data-close-crm-modal]').forEach(b=>b.onclick=closeCrmModal);document.querySelectorAll('[data-close-crm-detail]').forEach(b=>b.onclick=()=>document.getElementById('crmDetailModal')?.classList.remove('open'));['crmSearch','crmOwnerFilter','crmTypeFilter','crmAssigneeSelect'].forEach(id=>document.getElementById(id)?.addEventListener(id==='crmSearch'?'input':'change',renderCrm));document.querySelector('[data-panel="crmPanel"]')?.addEventListener('click',loadCrm);

// V8.0 - Operaciones, ventas, rentas y expedientes
let rpmOperations=[], editingOperationId=null, activeOperationId=null;
const OP_DOCS=['Identificación del cliente','Comprobante de domicilio','Documento de propiedad','Contrato / convenio','Comprobante de pago inicial'];
function opEsc(v){return escapeHtml(String(v??''))}
function opMoney(v){return v||'Por definir'}
function opDate(v){if(!v)return 'Sin fecha';try{const d=v.toDate?v.toDate():new Date(v);return d.toLocaleDateString('es-MX',{dateStyle:'medium'})}catch{return String(v)}}
async function loadOperations(){const box=document.getElementById('operationsList');if(!box)return;if(!window.rpmDb){renderOperations();return}try{const s=await rpmScopedQuery('operations').limit(250).get();rpmOperations=rpmSortRecent(s.docs.map(d=>({...d.data(),id:d.id})),'updatedAt');renderOperations()}catch(e){console.error('Operations load',e);box.innerHTML='<div class="empty-state glass-panel"><h3>No se pudieron cargar las operaciones</h3><p>Comprueba el proyecto, el perfil y las reglas V12.2.8 en el entorno de pruebas.</p></div>'}}
function filteredOperations(){const q=(document.getElementById('operationSearch')?.value||'').toLowerCase().trim(),t=document.getElementById('operationTypeFilter')?.value||'all',st=document.getElementById('operationStatusFilter')?.value||'all';return rpmOperations.filter(o=>o.active!==false&&(!q||[o.contactName,o.propertyName,o.owner,o.type].some(x=>String(x||'').toLowerCase().includes(q)))&&(t==='all'||o.type===t)&&(st==='all'||o.status===st))}
function renderOperations(){const opBadge=document.getElementById('operationSidebarCount');if(opBadge)opBadge.textContent=String(rpmOperations.filter(o=>o.active!==false&&!['Cerrada','Cancelada'].includes(o.status)).length);const box=document.getElementById('operationsList');if(!box)return;const rows=filteredOperations(),sum=document.getElementById('operationSummary');if(sum)sum.innerHTML=`<div><strong>${rows.length}</strong><span>Operaciones activas</span></div><div><strong>${rows.filter(x=>x.type==='Apartado').length}</strong><span>Apartados</span></div><div><strong>${rows.filter(x=>x.type==='Venta').length}</strong><span>Ventas</span></div><div><strong>${rows.filter(x=>x.type==='Renta').length}</strong><span>Rentas</span></div>`;box.innerHTML=rows.map(o=>`<article class="operation-card"><div><span class="eyebrow">${opEsc(o.type||'Operación')}</span><strong>${opEsc(o.contactName||'Cliente')}</strong><small>${opEsc(o.propertyName||'Sin inmueble')}</small></div><div><strong>${opEsc(o.owner||'Sin responsable')}</strong><small>Responsable</small></div><div><strong>${opEsc(opMoney(o.amount))}</strong><small>Importe</small></div><div><strong>${opEsc(opDate(o.operationDate))}</strong><small>Fecha</small></div><div><span class="tag blue op-status">${opEsc(o.status||'Preparación')}</span><small>${Object.values((o.checklist && typeof o.checklist === "object") ? o.checklist : {}).filter(Boolean).length}/${OP_DOCS.length} documentos</small></div><button class="secondary-button" data-operation-id="${opEsc(o.id)}">Ver expediente</button></article>`).join('')||'<div class="empty-state glass-panel"><span class="empty-icon">▤</span><h3>Sin operaciones registradas</h3><p>Crea un apartado, venta o renta y vincúlalo con un contacto del CRM.</p></div>';box.querySelectorAll('[data-operation-id]').forEach(b=>b.onclick=()=>openOperationDetail(b.dataset.operationId))}
function fillOperationProperties(selected=''){const el=document.getElementById('operationPropertyId');if(!el)return;el.innerHTML='<option value="">Seleccionar inmueble</option>'+properties.filter(p=>p.active!==false).map(p=>`<option value="${opEsc(p.id)}">${opEsc(p.name)} · ${opEsc(p.status||'Disponible')}</option>`).join('');el.value=selected||'';}
function fillOperationContacts(selected=''){const el=document.getElementById('operationContactId');if(!el)return;el.innerHTML='<option value="">Seleccionar contacto CRM</option>'+crmContacts.filter(c=>c.active!==false&&!c.deleted&&!c.archived).map(c=>`<option value="${opEsc(c.id)}">${opEsc(c.name)}${c.propertyName?' · '+opEsc(c.propertyName):''}</option>`).join('');el.value=selected||''}
function openOperationModal(id=''){const m=document.getElementById('operationModal'),f=document.getElementById('operationForm');if(!m||!f)return;editingOperationId=id||null;f.reset();const o=id?rpmOperations.find(x=>x.id===id):null;fillOperationContacts(o?.contactId||'');f.elements.contactId.disabled=!!id;fillOperationProperties(o?.propertyId||'');['type','status','owner','operationDate','amount','commission','conditions','reservationExpiresAt','reservationDeposit'].forEach(k=>{if(f.elements[k]&&o?.[k]!=null)f.elements[k].value=o[k]});document.getElementById('operationModalTitle').textContent=id?'Editar operación':'Nueva operación';m.classList.add('open');m.setAttribute('aria-hidden','false')}
function closeOperationModal(){const m=document.getElementById('operationModal');m?.classList.remove('open');m?.setAttribute('aria-hidden','true')}
async function saveOperation(e){
 e.preventDefault();
 const f=e.currentTarget,button=f.querySelector('[type=submit]'),id=editingOperationId;
 if(!window.rpmDb||!rpmCanWriteRecords()||button.disabled)return;
 const d=Object.fromEntries(new FormData(f).entries()),old=id?rpmOperations.find(x=>x.id===id):null;
 const c=crmContacts.find(x=>x.id===(old?.contactId||d.contactId)),prop=properties.find(x=>x.id===d.propertyId);
 if(!id&&!c?.ownerUid){showToast('Selecciona un contacto con responsable.');return;}
 if(id&&!old)return;
 const ts=firebase.firestore.FieldValue.serverTimestamp();
 const rec={type:d.type,status:d.status,propertyId:d.propertyId||old?.propertyId||'',propertyName:prop?.name||old?.propertyName||'',
   operationDate:d.operationDate||'',amount:d.amount.trim(),commission:d.commission.trim(),conditions:d.conditions.trim(),active:true,updatedAt:ts};
 if(!id)Object.assign(rec,{...rpmCopyOwnership(c),owner:c.ownerName||c.owner||'',contactId:c.id,contactName:c.name,checklist:{},createdAt:ts,history:[{action:'Operación creada',at:new Date().toISOString()}]});
 if(d.type==='Apartado'){rec.reservationExpiresAt=d.reservationExpiresAt||old?.reservationExpiresAt||'';rec.reservationDeposit=Number(d.reservationDeposit||old?.reservationDeposit||0);if(!rec.reservationExpiresAt){showToast('Indica la vigencia del apartado.');return;}if(rec.reservationDeposit<0||!Number.isFinite(rec.reservationDeposit)){showToast('Anticipo inválido.');return;}}
 button.disabled=true;
 try{
   const ref=rpmDb.collection('operations').doc(id||undefined),batch=rpmDb.batch();
   if(id)batch.update(ref,rec);else {rec.folio='OPE-'+ref.id.slice(0,12).toUpperCase();if(rec.type==='Apartado')rec.reservationFolio='APA-'+ref.id.slice(0,12).toUpperCase();batch.set(ref,rec);}
   if(c&&d.status==='Cerrada')batch.update(rpmDb.collection('crmContacts').doc(c.id),{stage:'Cerrado',contactType:'Cliente efectivo',updatedAt:ts});
   await batch.commit();
   closeOperationModal();await loadOperations();
   try{if(rpm122IsAdmin())await rpm68SyncOperationProperty(rec.propertyId||rec.propertyName);}catch(error){console.warn('Disponibilidad no sincronizada',error);}
   showToast(id?'Operación actualizada.':'Operación creada.');
 }catch(error){console.error('Guardar operación',error);showToast(rpmWriteError(error,'No se pudo guardar la operación.'));}
 finally{button.disabled=false;}
}
function openOperationDetail(id){const o=rpmOperations.find(x=>x.id===id),m=document.getElementById('operationDetailModal'),box=document.getElementById('operationDetailContent');if(!o||!m||!box)return;activeOperationId=id;const hist=Array.isArray(o.history)?o.history:[];box.innerHTML=`<span class="eyebrow">EXPEDIENTE · ${opEsc(o.type)} · ${opEsc(o.folio||o.id||'')}</span><h3>${opEsc(o.contactName)} · ${opEsc(o.propertyName)}</h3><div class="operation-detail-grid"><div><small>Estado</small><strong>${opEsc(o.status)}</strong></div><div><small>Responsable</small><strong>${opEsc(o.owner||'Sin asignar')}</strong></div><div><small>Fecha</small><strong>${opEsc(opDate(o.operationDate))}</strong></div><div><small>Importe</small><strong>${opEsc(opMoney(o.amount))}</strong></div><div><small>Comisión</small><strong>${opEsc(opMoney(o.commission))}</strong></div><div><small>Condiciones</small><strong>${opEsc(o.conditions||'Sin condiciones')}</strong></div></div><div class="crm-card-actions"><button class="primary-button" id="editOperationCurrent">Editar operación</button>${rpmCanWriteRecords()?'<button type="button" class="secondary-button" id="operationRegisterAction">Registrar acción</button><button type="button" class="secondary-button" id="operationRegisterPayment">Registrar abono</button>':''}</div><div id="operationLinkedAccounts" role="region" aria-label="Cuentas de la operación"></div><p class="map-provider-note" id="operationActionStatus" role="status"></p><div class="crm-card-actions"><button class="secondary-button" id="rpm123ContractPdf">Generar contrato PDF (borrador)</button><button class="secondary-button" id="rpm68OpPdf">PDF de expediente</button><button class="secondary-button" id="rpm68OpWa">Solicitar documentación por WhatsApp</button></div><h4>Checklist documental</h4><div class="operation-checklist">${OP_DOCS.map((d,i)=>`<div class="operation-check"><label><input type="checkbox" data-op-doc="${i}" ${o.checklist?.[i]?'checked':''}/> ${opEsc(d)}</label><span>${o.checklist?.[i]?'Completo':'Pendiente'}</span></div>`).join('')}</div><h4>Historial de cambios</h4><div class="operation-history">${hist.slice().reverse().map(h=>`<div><strong>${opEsc(h.action)}</strong><small>${opEsc(opDate(h.at))}</small></div>`).join('')||'<div>Sin cambios adicionales.</div>'}</div>`;box.querySelector('#operationRegisterAction')?.addEventListener('click',e=>void operationRegisterAction(o,e.currentTarget));box.querySelector('#operationRegisterPayment')?.addEventListener('click',e=>void operationRegisterPayment(o,e.currentTarget));box.querySelector('#rpm123ContractPdf').onclick=()=>rpm123ContractPdf(o);box.querySelector('#rpm68OpPdf').onclick=()=>rpm68OperationPdf(o);box.querySelector('#rpm68OpWa').onclick=()=>rpm68OperationWa(o);box.querySelector('#editOperationCurrent').onclick=()=>{m.classList.remove('open');openOperationModal(id)};box.querySelectorAll('[data-op-doc]').forEach(ch=>{ch.disabled=!rpmCanWriteRecords();ch.onchange=()=>toggleOperationDoc(id,ch.dataset.opDoc,ch.checked)});m.classList.add('open');m.setAttribute('aria-hidden','false')}
async function toggleOperationDoc(id,key,val){const o=rpmOperations.find(x=>x.id===id);if(!o||!rpmCanWriteRecords())return;const checklist={...(o.checklist||{}),[key]:val},history=[...(Array.isArray(o.history)?o.history:[]),{action:`Documento ${OP_DOCS[Number(key)]}: ${val?'completo':'pendiente'}`,at:new Date().toISOString()}];try{await rpmDb.collection('operations').doc(id).update({checklist,history,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});await loadOperations();if(activeOperationId===id&&document.getElementById('operationDetailModal')?.classList.contains('open'))openOperationDetail(id)}catch(e){console.error(e);if(activeOperationId===id&&document.getElementById('operationDetailModal')?.classList.contains('open'))openOperationDetail(id);showToast(rpmWriteError(e,'No se pudo actualizar el expediente.'));}}
document.getElementById('newOperation')?.addEventListener('click',async()=>{if(!crmContacts.length)await loadCrm();openOperationModal()});document.getElementById('operationForm')?.addEventListener('submit',saveOperation);document.querySelectorAll('[data-close-operation]').forEach(b=>b.onclick=closeOperationModal);document.querySelectorAll('[data-close-operation-detail]').forEach(b=>b.onclick=()=>document.getElementById('operationDetailModal')?.classList.remove('open'));['operationSearch','operationTypeFilter','operationStatusFilter'].forEach(id=>document.getElementById(id)?.addEventListener(id==='operationSearch'?'input':'change',renderOperations));document.querySelector('[data-panel="documentsPanel"]')?.addEventListener('click',loadOperations);

// V9.0 - Cobranza, abonos, deudas y saldos
let rpmCollections=[], rpmCollectionPayments=[], editingCollectionId=null, activeCollectionId=null;
function colNum(v){const n=Number(String(v??'').replace(/[^0-9.-]/g,''));return Number.isFinite(n)?n:0}
function colMoney(v){return new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN'}).format(colNum(v))}
function colDate(v){if(!v)return 'Sin fecha';try{const d=v.toDate?v.toDate():new Date(String(v).length===10?v+'T12:00:00':v);return d.toLocaleDateString('es-MX',{dateStyle:'medium'})}catch{return String(v)}}
function colEffectiveStatus(a){if(a.status==='Bloqueado')return 'Bloqueado';const bal=colBalance(a);if(bal<=0)return 'Pagado';if(a.dueDate&&new Date(a.dueDate+'T23:59:59')<new Date())return 'Vencido';if(colPaid(a)>0)return 'Parcial';return a.status||'Pendiente'}
function colPaid(a){return rpmCollectionPayments.filter(p=>p.accountId===a.id).reduce((s,p)=>s+colNum(p.amount),0)}
function colBalance(a){return Math.max(0,colNum(a.totalAmount)+colNum(a.lateFee)-colPaid(a))}
async function loadCollections(){const box=document.getElementById('collectionsList');if(!box)return;if(!window.rpmDb){renderCollections();return}try{const [a,p]=await Promise.all([rpmScopedQuery('collections').limit(300).get(),rpmScopedQuery('collectionPayments').limit(800).get()]);rpmCollections=rpmSortRecent(a.docs.map(d=>({...d.data(),id:d.id})),'updatedAt');rpmCollectionPayments=rpmSortRecent(p.docs.map(d=>({...d.data(),id:d.id})),'createdAt');renderCollections()}catch(e){console.error('Collections load',e);box.innerHTML='<div class="empty-state glass-panel"><h3>No se pudo cargar la cobranza</h3><p>Comprueba el proyecto, el perfil y las reglas V12.2.8 en el entorno de pruebas.</p></div>'}}
function filteredCollections(){const q=(document.getElementById('collectionSearch')?.value||'').toLowerCase().trim(),st=document.getElementById('collectionStatusFilter')?.value||'all',due=document.getElementById('collectionDueFilter')?.value||'all',now=new Date();return rpmCollections.filter(a=>{if(a.active===false)return false;const eff=colEffectiveStatus(a);if(q&&![a.contactName,a.propertyName,a.operationType,a.owner].some(x=>String(x||'').toLowerCase().includes(q)))return false;if(st!=='all'&&eff!==st)return false;if(due!=='all'){if(!a.dueDate)return false;const d=new Date(a.dueDate+'T23:59:59'),days=(d-now)/86400000;if(due==='overdue'&&days>=0)return false;if(due!=='overdue'&&(days<0||days>Number(due)))return false}return true})}
function renderCollections(){const badge=document.getElementById('collectionSidebarCount');if(badge)badge.textContent=String(rpmCollections.filter(a=>a.active!==false&&colEffectiveStatus(a)!=='Pagado').length);const rows=filteredCollections(),box=document.getElementById('collectionsList'),sum=document.getElementById('collectionSummary');if(!box)return;const active=rpmCollections.filter(a=>a.active!==false),total=active.reduce((s,a)=>s+colBalance(a),0),over=active.filter(a=>colEffectiveStatus(a)==='Vencido').reduce((s,a)=>s+colBalance(a),0),paid=rpmCollectionPayments.reduce((s,p)=>s+colNum(p.amount),0);if(sum)sum.innerHTML=`<div><strong>${colMoney(total)}</strong><span>Cartera pendiente</span></div><div><strong>${colMoney(over)}</strong><span>Cartera vencida</span></div><div><strong>${colMoney(paid)}</strong><span>Abonos registrados</span></div><div><strong>${active.filter(a=>colEffectiveStatus(a)!=='Pagado').length}</strong><span>Cuentas activas</span></div>`;box.innerHTML=rows.map(a=>{const st=colEffectiveStatus(a);return `<article class="collection-card"><div><span class="eyebrow">${opEsc(a.operationType||'OPERACIÓN')}</span><strong>${opEsc(a.contactName||'Cliente')}</strong><small>${opEsc(a.propertyName||'Sin inmueble')}</small></div><div><strong>${colMoney(a.totalAmount)}</strong><small>Importe</small></div><div><strong>${colMoney(colPaid(a))}</strong><small>Abonado</small></div><div><strong>${colMoney(colBalance(a))}</strong><small>Saldo</small></div><div><span class="tag blue collection-status ${st==='Vencido'?'overdue':st==='Pagado'?'paid':''}">${opEsc(st)}</span><small>Vence ${opEsc(colDate(a.dueDate))}</small></div><div class="collection-actions"><button class="secondary-button" data-col-detail="${opEsc(a.id)}">Estado de cuenta</button>${rpmCanWriteRecords()&&!['Pagado','Bloqueado'].includes(st)?`<button class="primary-button" data-col-pay="${opEsc(a.id)}">＋ Abono</button>`:''}</div></article>`}).join('')||'<div class="empty-state glass-panel"><span class="empty-icon">$</span><h3>Sin cuentas por cobrar</h3><p>Crea una cuenta y vincúlala con una operación registrada en V8.</p></div>';box.querySelectorAll('[data-col-detail]').forEach(b=>b.onclick=()=>openCollectionDetail(b.dataset.colDetail));box.querySelectorAll('[data-col-pay]').forEach(b=>b.onclick=()=>openCollectionPayment(b.dataset.colPay))}
function fillCollectionOperations(selected=''){const el=document.getElementById('collectionOperationId');if(!el)return;el.innerHTML='<option value="">Seleccionar operación</option>'+rpmOperations.filter(o=>o.active!==false&&o.status!=='Cancelada').map(o=>`<option value="${opEsc(o.id)}">${opEsc(o.contactName)} · ${opEsc(o.propertyName)} · ${opEsc(o.type)}</option>`).join('');el.value=selected||''}
async function openCollectionAccount(id=''){if(!rpmOperations.length)await loadOperations();const m=document.getElementById('collectionAccountModal'),f=document.getElementById('collectionAccountForm');if(!m||!f)return;editingCollectionId=id||null;f.reset();const a=id?rpmCollections.find(x=>x.id===id):null;fillCollectionOperations(a?.operationId||'');f.elements.operationId.disabled=!!id;['status','totalAmount','dueDate','installments','lateFee','notes'].forEach(k=>{if(f.elements[k]&&a?.[k]!=null)f.elements[k].value=a[k]});document.getElementById('collectionAccountModalTitle').textContent=id?'Editar cuenta por cobrar':'Nueva cuenta por cobrar';m.classList.add('open');m.setAttribute('aria-hidden','false')}
function closeCollectionAccount(){document.getElementById('collectionAccountModal')?.classList.remove('open')}
async function saveCollectionAccount(e){e.preventDefault();if(!window.rpmDb){showToast('Firebase no está disponible.');return}const d=Object.fromEntries(new FormData(e.currentTarget).entries()),old=rpmCollections.find(x=>x.id===editingCollectionId),o=rpmOperations.find(x=>x.id===(old?.operationId||d.operationId));if(!o){showToast('Selecciona una operación válida.');return}const rec={...rpmCopyOwnership(o),operationId:o.id,operationType:o.type||'',contactId:o.contactId||'',contactName:o.contactName||'Cliente',propertyName:o.propertyName||'',owner:o.owner||'',status:d.status,totalAmount:colNum(d.totalAmount),dueDate:d.dueDate,installments:Math.max(1,Number(d.installments)||1),lateFee:colNum(d.lateFee),notes:d.notes.trim(),active:true,updatedAt:firebase.firestore.FieldValue.serverTimestamp()};try{if(editingCollectionId)await rpmDb.collection('collections').doc(editingCollectionId).update(rec);else{rec.createdAt=firebase.firestore.FieldValue.serverTimestamp();await rpmDb.collection('collections').add(rec)}closeCollectionAccount();await loadCollections();showToast(editingCollectionId?'Cuenta actualizada.':'Cuenta por cobrar creada.')}catch(err){console.error(err);showToast('No se pudo guardar. Revisa las reglas V9 de Firebase.')}}
async function operationRegisterAction(o,button){
 const status=document.getElementById('operationActionStatus');
 if(!rpmCanWriteRecords()||button.disabled)return;
 if(!o.contactId){status.textContent='Vincula un contacto del CRM en Editar operación para registrar la acción.';return;}
 button.disabled=true;
 if(!crmContacts.some(c=>c.id===o.contactId))await loadCrm();
 button.disabled=false;
 if(!button.isConnected||!document.getElementById('operationDetailModal')?.classList.contains('open'))return;
 if(!crmContacts.some(c=>c.id===o.contactId&&c.active!==false&&!c.deleted&&!c.archived)){status.textContent='El contacto vinculado no está disponible para este perfil.';return;}
 rpmCloseDetail('operationDetailModal');
 openCrmDetail(o.contactId,o.id);
 document.querySelector('#crmActivityForm [name=summary]')?.focus();
}
async function operationRegisterPayment(o,button){
 const status=document.getElementById('operationActionStatus'),list=document.getElementById('operationLinkedAccounts');
 if(!rpmCanWriteRecords()||button.disabled)return;
 button.disabled=true;status.textContent='Buscando cuentas vinculadas…';list.replaceChildren();
 try{
   const snap=await rpmScopedQuery('collections').where('operationId','==',o.id).get();
   const rows=snap.docs.map(d=>({...d.data(),id:d.id})).filter(a=>a.active!==false&&a.status!=='Pagado'&&a.status!=='Bloqueado');
   if(!button.isConnected||!document.getElementById('operationDetailModal')?.classList.contains('open'))return;
   if(!rows.length){status.textContent='No hay una cuenta activa con saldo para esta operación. Revisa el módulo Cobranza.';return;}
   rows.forEach(a=>{rpmCollections=rpmCollections.filter(x=>x.id!==a.id);rpmCollections.push(a);});
   const start=async a=>{if(await openCollectionPayment(a.id,{operationId:o.id,source:button}))rpmCloseDetail('operationDetailModal');};
   status.textContent='';
   if(rows.length===1){await start(rows[0]);return;}
   status.textContent='Elige la cuenta a la que corresponde el abono.';
   rows.forEach(a=>{
     const choice=document.createElement('button');choice.type='button';choice.className='secondary-button';
     choice.textContent=`${a.propertyName||'Cuenta'} · Total ${colMoney(a.totalAmount)} · Vence ${colDate(a.dueDate)} · ${a.id}`;
     choice.onclick=()=>void start(a);list.append(choice);
   });
 }catch(error){console.error('Cuentas de expediente',error);status.textContent=rpmWriteError(error,'No se pudieron consultar las cuentas.');}
 finally{button.disabled=false;}
}
let paymentOpening=false;
let paymentOrigin=null;
function closeCollectionPayment(returnToOrigin=true){
 const origin=paymentOrigin;paymentOrigin=null;
 rpmCloseDetail('collectionPaymentModal');
 if(returnToOrigin&&origin?.operationId)openOperationDetail(origin.operationId);
 else if(returnToOrigin&&origin?.fromAccount)openCollectionDetail(origin.fromAccount);
}
async function openCollectionPayment(id, origin=null){
 const m=document.getElementById('collectionPaymentModal'), f=document.getElementById('collectionPaymentForm');
 if(!m||!f||!rpmCanWriteRecords()||!window.rpmDb||paymentOpening||m.classList.contains('open'))return false;
 paymentOpening=true;
 const originModal=origin?.operationId?'operationDetailModal':origin?.fromAccount?'collectionDetailModal':'';
 try{
   const [snap,payments]=await Promise.all([rpmDb.collection('collections').doc(id).get(),rpmScopedQuery('collectionPayments').where('accountId','==',id).get()]);
   if(originModal&&!document.getElementById(originModal)?.classList.contains('open'))return false;
   if(!snap.exists){showToast('La cuenta ya no está disponible.');return false;}
   const a={...snap.data(),id};
   rpmCollections=[...rpmCollections.filter(x=>x.id!==id),a];
   rpmCollectionPayments=[...rpmCollectionPayments.filter(x=>x.accountId!==id),...payments.docs.map(d=>({...d.data(),id:d.id}))];
   const balance=colBalance(a);
   if(a.active===false||['Pagado','Bloqueado'].includes(a.status)||balance<=0){showToast('La cuenta está bloqueada o no tiene saldo por cobrar.');return false;}
   paymentOrigin=origin;f.reset();
   f.elements.accountId.value=id;f.elements.amount.max=balance;
   const now=new Date();f.elements.paymentDate.value=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
   document.getElementById('paymentContext').textContent=`${a.contactName||'Cuenta'} · Saldo pendiente: ${colMoney(balance)}`;
   document.getElementById('paymentStatus').textContent='';
   m.classList.add('open');m.setAttribute('aria-hidden','false');f.elements.amount.focus();return true;
 }catch(error){console.error('Consulta de abonos',error);showToast(rpmWriteError(error,'No se pudo abrir el abono.'));return false;}
 finally{paymentOpening=false;}
}
async function saveCollectionPayment(e){
 e.preventDefault();
 const form=e.currentTarget,btn=form.querySelector('[type=submit]'),status=document.getElementById('paymentStatus');
 if(!window.rpmDb||!rpmCanWriteRecords()||btn.disabled)return;
 const d=Object.fromEntries(new FormData(form)),amount=colNum(d.amount),cents=Math.round(amount*100);
 if(!d.accountId||cents<=0){status.textContent='Captura un abono válido.';return;}
 btn.disabled=true;status.textContent='Registrando abono…';
 form.querySelector('[data-close-collection-payment]')?.setAttribute('disabled','');
 document.querySelector('#collectionPaymentModal .modal-close').disabled=true;
 const acctRef=rpmDb.collection('collections').doc(d.accountId), payRef=rpmDb.collection('collectionPayments').doc();
 const timestamp=firebase.firestore.FieldValue.serverTimestamp();
 let invalid='';
 try{
   await rpmDb.runTransaction(async tx=>{
     invalid='';
     const snap=await tx.get(acctRef);
     const a=snap.exists?{...snap.data(),id:snap.id}:null;
     if(!a||a.active===false||['Bloqueado','Pagado'].includes(a.status)){invalid='La cuenta ya no admite abonos.';throw Error(invalid);}
     // Every payment updates this same account in the transaction. A concurrent
     // writer changes its revision, so Firestore retries against the latest payments.
     const history=await rpmScopedQuery('collectionPayments').where('accountId','==',a.id).get({source:'server'});
     const paid=history.docs.reduce((n,row)=>n+Math.round(colNum(row.data().amount)*100),0);
     const remaining=Math.round(colNum(a.totalAmount)*100)+Math.round(colNum(a.lateFee)*100)-paid-cents;
     if(remaining<0){invalid='El abono supera el saldo actualizado. Cierra y vuelve a abrir la cuenta.';throw Error(invalid);}
     tx.set(payRef,{...rpmCopyOwnership(a),accountId:a.id,operationId:a.operationId||'',contactName:a.contactName||'',propertyName:a.propertyName||'',amount:cents/100,paymentDate:d.paymentDate,method:d.method,reference:d.reference.trim(),notes:d.notes.trim(),createdAt:timestamp});
     tx.update(acctRef,{status:remaining===0?'Pagado':'Parcial',updatedAt:timestamp});
   });
 }catch(error){console.error('Registro de abono',error);status.textContent=invalid||rpmWriteError(error,'No se pudo registrar el abono.');return;}
 finally{btn.disabled=false;form.querySelector('[data-close-collection-payment]')?.removeAttribute('disabled');document.querySelector('#collectionPaymentModal .modal-close').disabled=false;}
 const origin=paymentOrigin;
 closeCollectionPayment(false);
 await loadCollections();
 if(origin?.operationId)openOperationDetail(origin.operationId);
 else openCollectionDetail(d.accountId);
 showToast('Abono registrado. El comprobante está en el estado de cuenta.');
}
function openCollectionDetail(id){const a=rpmCollections.find(x=>x.id===id),m=document.getElementById('collectionDetailModal'),box=document.getElementById('collectionDetailContent');if(!a||!m||!box)return;activeCollectionId=id;const pays=rpmCollectionPayments.filter(p=>p.accountId===id),st=colEffectiveStatus(a);box.innerHTML=`<span class="eyebrow">ESTADO DE CUENTA · V9.0</span><h3>${opEsc(a.contactName)} · ${opEsc(a.propertyName)}</h3><div class="collection-detail-grid"><div><small>Estado</small><strong>${opEsc(st)}</strong></div><div><small>Importe total</small><strong>${colMoney(a.totalAmount)}</strong></div><div><small>Recargos</small><strong>${colMoney(a.lateFee)}</strong></div><div><small>Abonado</small><strong>${colMoney(colPaid(a))}</strong></div><div><small>Saldo</small><strong>${colMoney(colBalance(a))}</strong></div><div><small>Vencimiento</small><strong>${opEsc(colDate(a.dueDate))}</strong></div></div><div class="crm-card-actions"><button class="secondary-button" id="editCollectionCurrent">Editar cuenta</button>${rpmCanWriteRecords()&&!['Pagado','Bloqueado'].includes(st)?'<button class="primary-button" id="payCollectionCurrent">＋ Registrar abono</button>':''}</div><div class="crm-card-actions"><button class="secondary-button" id="rpm68Statement">PDF estado de cuenta</button></div><h4>Historial de abonos</h4><div class="payment-history">${pays.map(p=>`<div class="payment-row"><div><strong>${colMoney(p.amount)}</strong><small>${opEsc(p.method||'Pago')}</small></div><div><strong>${opEsc(colDate(p.paymentDate))}</strong><small>Fecha</small></div><div><strong>${opEsc(p.reference||'Sin referencia')}</strong><small>${opEsc(p.notes||'')}</small></div><div><button class="secondary-button" data-rpm68-receipt="${opEsc(p.id)}">PDF</button><button class="secondary-button" data-payment-wa="${opEsc(p.id)}">Preparar WhatsApp</button></div></div>`).join('')||'<div class="empty-state"><p>Sin abonos registrados.</p></div>'}</div>`;box.querySelector('#rpm68Statement').onclick=()=>rpm68StatementPdf(a,pays);box.querySelectorAll('[data-rpm68-receipt]').forEach(b=>b.onclick=()=>{const p=pays.find(x=>x.id===b.dataset.rpm68Receipt);if(p){const ordered=pays.slice().sort((x,y)=>String(x.paymentDate).localeCompare(String(y.paymentDate)));const prior=ordered.filter(x=>x.id!==p.id&&String(x.paymentDate)<=String(p.paymentDate)).reduce((n,x)=>n+colNum(x.amount),0);rpm68OpenReceipt(a,p,Math.max(0,colNum(a.totalAmount)+colNum(a.lateFee)-prior-colNum(p.amount)));}});box.querySelectorAll('[data-payment-wa]').forEach(b=>b.onclick=()=>{const p=pays.find(x=>x.id===b.dataset.paymentWa);if(p)rpm68PaymentWhatsApp(a,p.amount,colBalance(a));});box.querySelector('#editCollectionCurrent').onclick=()=>{m.classList.remove('open');openCollectionAccount(id)};box.querySelector('#payCollectionCurrent')?.addEventListener('click',async()=>{if(await openCollectionPayment(id,{fromAccount:id}))rpmCloseDetail('collectionDetailModal');});m.classList.add('open');m.setAttribute('aria-hidden','false')}
document.getElementById('newCollectionAccount')?.addEventListener('click',()=>openCollectionAccount());document.getElementById('collectionAccountForm')?.addEventListener('submit',saveCollectionAccount);document.getElementById('collectionPaymentForm')?.addEventListener('submit',saveCollectionPayment);document.querySelectorAll('[data-close-collection-account]').forEach(b=>b.onclick=closeCollectionAccount);document.querySelectorAll('[data-close-collection-payment]').forEach(b=>b.onclick=()=>closeCollectionPayment());document.querySelectorAll('[data-close-collection-detail]').forEach(b=>b.onclick=()=>document.getElementById('collectionDetailModal')?.classList.remove('open'));['collectionSearch','collectionStatusFilter','collectionDueFilter'].forEach(id=>document.getElementById(id)?.addEventListener(id==='collectionSearch'?'input':'change',renderCollections));document.querySelector('[data-panel="collectionsPanel"]')?.addEventListener('click',loadCollections);

// V10.0 - Dashboard, indicadores y reportes
let v10Data={properties:[],crm:[],operations:[],collections:[],payments:[]};
function v10Num(v){const n=Number(String(v??0).replace(/[^0-9.-]/g,''));return Number.isFinite(n)?n:0}
function v10Money(v){return new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:0}).format(v10Num(v))}
function v10Date(v){if(!v)return null;if(v?.toDate)return v.toDate();const d=new Date(v);return isNaN(d)?null:d}
function v10InPeriod(row,days){if(days==='all')return true;const d=v10Date(row.updatedAt)||v10Date(row.createdAt)||v10Date(row.operationDate)||v10Date(row.paymentDate);return !d||((Date.now()-d.getTime())/86400000<=Number(days))}
function v10Group(rows,key,labels=[]){const out={};labels.forEach(x=>out[x]=0);rows.forEach(r=>{const k=r[key]||'Sin definir';out[k]=(out[k]||0)+1});return out}
function v10Bars(target,data){const el=document.getElementById(target);if(!el)return;const entries=Object.entries(data),max=Math.max(1,...entries.map(([,v])=>v));el.innerHTML=entries.map(([k,v])=>`<div class="analytics-row"><span title="${opEsc(k)}">${opEsc(k)}</span><div class="analytics-track"><div class="analytics-fill" style="width:${Math.max(3,(v/max)*100)}%"></div></div><strong>${v}</strong></div>`).join('')||'<div class="empty-state"><p>Sin datos para este periodo.</p></div>'}
async function loadV10Data(){
 if(!window.rpmDb)return;
 const names=['properties','crmContacts','operations','collections','collectionPayments'];
 const results=await Promise.allSettled(names.map(name=>rpmScopedQuery(name).get()));
 const data=results.map((result,i)=>{if(result.status==='rejected'){console.warn('Indicadores: colección inaccesible',names[i],result.reason);return [];}return result.value.docs.map(d=>({id:d.id,...d.data()}));});
 v10Data={properties:data[0],crm:data[1],operations:data[2],collections:data[3],payments:data[4]};
 renderV10Dashboard();renderV10Reports();
 if(results.some(r=>r.status==='rejected'))console.warn('Indicadores parciales: verificar permisos de las colecciones indicadas.');
}
function v10Balance(a){const paid=v10Data.payments.filter(p=>p.accountId===a.id).reduce((s,p)=>s+v10Num(p.amount),0);return Math.max(0,v10Num(a.totalAmount)+v10Num(a.lateFee)-paid)}
function renderV10Dashboard(){const days=document.getElementById('dashboardPeriod')?.value||'all',p=v10Data.properties.filter(x=>x.active!==false),c=v10Data.crm.filter(x=>x.active!==false&&v10InPeriod(x,days)),o=v10Data.operations.filter(x=>x.active!==false&&v10InPeriod(x,days)),a=v10Data.collections.filter(x=>x.active!==false),pending=a.reduce((s,x)=>s+v10Balance(x),0),closed=o.filter(x=>x.status==='Cerrada'),amount=closed.reduce((s,x)=>s+v10Num(x.amount),0),metrics=document.getElementById('dashboardMetrics');if(metrics)metrics.innerHTML=`<article class="metric-card glass-panel"><span>Inventario activo</span><strong>${p.length}</strong><small>${p.filter(x=>x.published).length} publicados</small></article><article class="metric-card glass-panel"><span>Prospectos CRM</span><strong>${c.length}</strong><small>${c.filter(x=>x.stage==='Negociación').length} en negociación</small></article><article class="metric-card glass-panel"><span>Operaciones cerradas</span><strong>${closed.length}</strong><small>${v10Money(amount)} operado</small></article><article class="metric-card glass-panel"><span>Cartera pendiente</span><strong>${v10Money(pending)}</strong><small>${a.filter(x=>v10Balance(x)>0).length} cuentas con saldo</small></article>`;v10Bars('dashboardFunnel',v10Group(c,'stage',['Nuevo','Contactado','Calificado','Visita agendada','Negociación','Cerrado']));v10Bars('dashboardOperations',v10Group(o,'type',['Apartado','Venta','Renta']));v10Bars('dashboardCollections',v10Group(a.map(x=>({...x,status:typeof colEffectiveStatus==='function'?colEffectiveStatus(x):(x.status||'Pendiente')})),'status',['Pendiente','Parcial','Pagado','Vencido','Bloqueado']));v10Bars('dashboardInventory',v10Group(p,'type'));const u=document.getElementById('dashboardUpdated');if(u)u.textContent='Actualizado '+new Date().toLocaleString('es-MX')}
function v10Filtered(){const days=document.getElementById('reportPeriod')?.value||'all',owner=document.getElementById('reportOwner')?.value||'all';const match=r=>v10InPeriod(r,days)&&(owner==='all'||(r.owner||'Sin asignar')===owner);return{crm:v10Data.crm.filter(x=>x.active!==false&&match(x)),ops:v10Data.operations.filter(x=>x.active!==false&&match(x)),cols:v10Data.collections.filter(x=>x.active!==false&&match(x))}}
function renderV10Reports(){const owners=[...new Set([...v10Data.crm,...v10Data.operations,...v10Data.collections].map(x=>x.owner).filter(Boolean))].sort(),sel=document.getElementById('reportOwner');if(sel){const old=sel.value;sel.innerHTML='<option value="all">Todos los responsables</option>'+owners.map(x=>`<option>${opEsc(x)}</option>`).join('');sel.value=owners.includes(old)?old:'all'}const {crm,ops,cols}=v10Filtered(),closed=ops.filter(x=>x.status==='Cerrada'),amount=closed.reduce((s,x)=>s+v10Num(x.amount),0),pending=cols.reduce((s,x)=>s+v10Balance(x),0),sum=document.getElementById('reportSummary');if(sum)sum.innerHTML=`<div><strong>${crm.length}</strong><span>Contactos CRM</span></div><div><strong>${ops.length}</strong><span>Operaciones</span></div><div><strong>${v10Money(amount)}</strong><span>Importe cerrado</span></div><div><strong>${v10Money(pending)}</strong><span>Cartera pendiente</span></div>`;const allOwners=[...new Set([...crm,...ops,...cols].map(x=>x.owner||'Sin asignar'))].sort(),body=document.getElementById('advisorReportBody');if(body)body.innerHTML=allOwners.map(owner=>{const cc=crm.filter(x=>(x.owner||'Sin asignar')===owner),oo=ops.filter(x=>(x.owner||'Sin asignar')===owner),cl=oo.filter(x=>x.status==='Cerrada'),co=cols.filter(x=>(x.owner||'Sin asignar')===owner);return `<tr><td><strong>${opEsc(owner)}</strong></td><td>${cc.length}</td><td>${oo.length}</td><td>${cl.length}</td><td>${v10Money(cl.reduce((s,x)=>s+v10Num(x.amount),0))}</td><td>${v10Money(co.reduce((s,x)=>s+v10Balance(x),0))}</td></tr>`}).join('')||'<tr><td colspan="6">Sin información para el filtro seleccionado.</td></tr>'}
function exportV10Csv(){const {crm,ops,cols}=v10Filtered(),rows=[['Metrica','Valor'],['Contactos CRM',crm.length],['Operaciones',ops.length],['Operaciones cerradas',ops.filter(x=>x.status==='Cerrada').length],['Importe cerrado',ops.filter(x=>x.status==='Cerrada').reduce((s,x)=>s+v10Num(x.amount),0)],['Cartera pendiente',cols.reduce((s,x)=>s+v10Balance(x),0)],[],['Responsable','Tipo','Cliente','Propiedad','Estado','Importe']];ops.forEach(x=>rows.push([x.owner||'Sin asignar',x.type||'',x.contactName||'',x.propertyName||'',x.status||'',v10Num(x.amount)]));const csv='\ufeff'+rows.map(r=>r.map(v=>`"${String(v??'').replace(/"/g,'""')}"`).join(',')).join('\n'),blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`RPM_Reporte_V10_${new Date().toISOString().slice(0,10)}.csv`;a.click();URL.revokeObjectURL(url);showToast('Reporte CSV generado.')}
document.getElementById('refreshDashboard')?.addEventListener('click',loadV10Data);document.getElementById('dashboardPeriod')?.addEventListener('change',renderV10Dashboard);['reportPeriod','reportOwner'].forEach(id=>document.getElementById(id)?.addEventListener('change',renderV10Reports));document.getElementById('exportExecutiveReport')?.addEventListener('click',exportV10Csv);document.querySelector('[data-panel="dashboardPanel"]')?.addEventListener('click',loadV10Data);document.querySelector('[data-panel="reportsPanel"]')?.addEventListener('click',()=>{loadV10Data()});

// V11.0 - Automatizaciones, recordatorios e integraciones
const v11SettingsKey='rpm.v11.automationSettings',v11TemplatesKey='rpm.v11.whatsappTemplates';
const v11Defaults={crmEnabled:true,crmDays:1,collectionEnabled:true,collectionDays:3,operationEnabled:true};
const v11TemplateDefaults={firstContact:'Hola {nombre}, gracias por tu interés en {propiedad}. Soy {responsable} y con gusto te comparto la información.',followUp:'Hola {nombre}, doy seguimiento a tu interés en {propiedad}. ¿Te apoyo con alguna duda o agendamos una visita?',visit:'Hola {nombre}, te recordamos tu visita relacionada con {propiedad}. Quedamos atentos.',payment:'Hola {nombre}, te recordamos que tienes un pago próximo relacionado con {propiedad}. Saldo pendiente: {saldo}.'};
function v11Read(key,def){try{return {...def,...JSON.parse(localStorage.getItem(key)||'{}')}}catch(e){return {...def}}}
function v11Date(v){if(!v)return null;if(v?.toDate)return v.toDate();const d=new Date(v);return isNaN(d)?null:d}
function v11DaysUntil(v){const d=v11Date(v);return d?Math.ceil((d-new Date())/86400000):99999}
function v11Money(n){return new Intl.NumberFormat('es-MX',{style:'currency',currency:'MXN',maximumFractionDigits:0}).format(Number(n)||0)}
function v11Balance(a){const paid=(rpmCollectionPayments||[]).filter(p=>p.accountId===a.id).reduce((s,p)=>s+(Number(p.amount)||0),0);return Math.max(0,(Number(a.amount)||0)+(Number(a.surcharge)||0)-paid)}
function v11Fill(t,d){return String(t||'').replace(/\{(nombre|propiedad|responsable|saldo)\}/g,(_,k)=>({nombre:d.name||'cliente',propiedad:d.propertyName||'la propiedad',responsable:d.owner||'nuestro equipo',saldo:d.balance!=null?v11Money(d.balance):''}[k]||''))}
function v11LoadForms(){const s=v11Read(v11SettingsKey,v11Defaults),f=document.getElementById('automationSettingsForm');if(f){f.crmEnabled.checked=s.crmEnabled;f.crmDays.value=s.crmDays;f.collectionEnabled.checked=s.collectionEnabled;f.collectionDays.value=s.collectionDays;f.operationEnabled.checked=s.operationEnabled}const t=v11Read(v11TemplatesKey,v11TemplateDefaults),tf=document.getElementById('whatsappTemplatesForm');if(tf)Object.keys(v11TemplateDefaults).forEach(k=>{if(tf.elements[k])tf.elements[k].value=t[k]})}
async function v11EnsureData(){await Promise.allSettled([loadCrm(),loadCollections(),loadOperations()])}
function v11BuildAlerts(){const s=v11Read(v11SettingsKey,v11Defaults),alerts=[];if(s.crmEnabled)(crmContacts||[]).filter(c=>c.active!==false&&c.nextActionAt&& !['Cerrado','Perdido'].includes(c.stage)).forEach(c=>{const days=v11DaysUntil(c.nextActionAt);if(days<=Number(s.crmDays))alerts.push({type:'CRM',severity:days<0?'Vencido':'Próximo',title:c.nextAction||'Seguimiento pendiente',name:c.name,propertyName:c.propertyName,owner:c.owner,phone:c.phone,days,template:'followUp'})});if(s.collectionEnabled)(rpmCollections||[]).filter(a=>a.active!==false&&a.status!=='Pagado').forEach(a=>{const days=v11DaysUntil(a.dueDate),balance=v11Balance(a);if(days<=Number(s.collectionDays))alerts.push({type:'Cobranza',severity:days<0?'Vencido':'Próximo',title:days<0?'Pago vencido':'Pago próximo',name:a.contactName,propertyName:a.propertyName,owner:a.owner,phone:a.phone,days,balance,template:'payment'})});if(s.operationEnabled)(rpmOperations||[]).filter(o=>o.active!==false&&!['Cerrada','Cancelada'].includes(o.status)).forEach(o=>{const checklist=(o.checklist&&typeof o.checklist==='object')?o.checklist:{};const missing=OP_DOCS.filter((_,i)=>!checklist[i]).length;if(missing)alerts.push({type:'Operación',severity:'Pendiente',title:`${missing} documento(s) pendiente(s)`,name:o.contactName,propertyName:o.propertyName,owner:o.owner,phone:o.phone,days:999,template:'followUp'})});return alerts}
function v11Render(){const alerts=v11BuildAlerts(),summary=document.getElementById('automationSummary');if(summary){const overdue=alerts.filter(x=>x.severity==='Vencido').length,crm=alerts.filter(x=>x.type==='CRM').length,col=alerts.filter(x=>x.type==='Cobranza').length;summary.innerHTML=`<div><strong>${alerts.length}</strong><span>Alertas activas</span></div><div><strong>${overdue}</strong><span>Vencidas</span></div><div><strong>${crm}</strong><span>Seguimientos CRM</span></div><div><strong>${col}</strong><span>Avisos de cobranza</span></div>`}const box=document.getElementById('automationAlerts');if(!box)return;box.innerHTML=alerts.map((a,i)=>`<div class="automation-alert"><div><span class="eyebrow">${opEsc(a.type)} · ${opEsc(a.severity)}</span><strong>${opEsc(a.title)}</strong><small>${opEsc(a.name||'Sin contacto')} · ${opEsc(a.propertyName||'Sin inmueble')}${a.days!==999?' · '+(a.days<0?Math.abs(a.days)+' día(s) vencido':a.days+' día(s)'):''}</small></div><div class="automation-alert-actions">${a.phone?`<button class="secondary-button" data-v11-wa="${i}">WhatsApp</button>`:''}</div></div>`).join('')||'<div class="empty-state"><h3>Todo al día</h3><p>No se detectaron alertas con las reglas actuales.</p></div>';box.querySelectorAll('[data-v11-wa]').forEach(b=>b.onclick=()=>{const a=alerts[Number(b.dataset.v11Wa)],tpl=v11Read(v11TemplatesKey,v11TemplateDefaults)[a.template]||v11TemplateDefaults.followUp,msg=v11Fill(tpl,a);rpmOpenOfficialWhatsapp(msg)})}
async function v11Run(){showToast('Revisando CRM, operaciones y cobranza…');await v11EnsureData();v11Render();showToast('Revisión de automatizaciones completada.')}
document.getElementById('automationSettingsForm')?.addEventListener('submit',e=>{e.preventDefault();const f=e.currentTarget,s={crmEnabled:f.crmEnabled.checked,crmDays:Number(f.crmDays.value)||0,collectionEnabled:f.collectionEnabled.checked,collectionDays:Number(f.collectionDays.value)||0,operationEnabled:f.operationEnabled.checked};localStorage.setItem(v11SettingsKey,JSON.stringify(s));v11Render();showToast('Reglas de automatización guardadas.')});
document.getElementById('whatsappTemplatesForm')?.addEventListener('submit',e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget).entries());localStorage.setItem(v11TemplatesKey,JSON.stringify(d));showToast('Plantillas de WhatsApp guardadas.')});
document.getElementById('runAutomationCheck')?.addEventListener('click',v11Run);document.getElementById('refreshAutomationAlerts')?.addEventListener('click',v11Run);document.querySelector('[data-panel="automationsPanel"]')?.addEventListener('click',async()=>{await v11EnsureData();v11Render();});v11LoadForms();

/* ===== V12.0 · Seguridad, respaldo y publicación ===== */
const V12_COLLECTIONS=['properties','developments','developmentUnits','zones','publicLeads','crmContacts','crmActivities','operations','collections','collectionPayments','settings'];
const V12_CHECK_KEY='rpm-v12-deployment-checks';
function v12Escape(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}
function v12LoadChecks(){let saved={};try{saved=JSON.parse(localStorage.getItem(V12_CHECK_KEY)||'{}')}catch(e){}document.querySelectorAll('[data-v12-check]').forEach(x=>{x.checked=!!saved[x.dataset.v12Check];x.onchange=()=>{const all={};document.querySelectorAll('[data-v12-check]').forEach(c=>all[c.dataset.v12Check]=c.checked);localStorage.setItem(V12_CHECK_KEY,JSON.stringify(all))}})}
async function v12Audit(){const checks=[];checks.push({name:'Conexión Firebase',ok:!!window.rpmDb,detail:window.rpmDb?'Firestore inicializado':'Firestore no disponible'});checks.push({name:'Sesión autenticada',ok:!!window.firebase?.auth?.().currentUser,detail:window.firebase?.auth?.().currentUser?.email||'Sin usuario autenticado'});const secure=location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname);checks.push({name:'Conexión segura HTTPS',ok:secure,detail:secure?'Contexto seguro':'Publica con HTTPS antes de producción'});checks.push({name:'Diseño responsive',ok:!document.documentElement.scrollWidth||document.documentElement.scrollWidth<=window.innerWidth+2,detail:document.documentElement.scrollWidth<=window.innerWidth+2?'Sin desbordamiento horizontal detectado':'Se detectó desbordamiento horizontal'});let readable=0;if(window.rpmDb){for(const c of ['properties','crmContacts','operations','collections']){try{await window.rpmDb.collection(c).limit(1).get();readable++}catch(e){}}}checks.push({name:'Colecciones operativas',ok:readable===4,detail:`${readable}/4 colecciones críticas accesibles`});const box=document.getElementById('systemAuditList');if(box)box.innerHTML=checks.map(x=>`<div class="security-check ${x.ok?'ok':'warn'}"><b>${x.ok?'✓':'!'}</b><div><strong>${v12Escape(x.name)}</strong><small>${v12Escape(x.detail)}</small></div></div>`).join('');const ok=checks.filter(x=>x.ok).length,sum=document.getElementById('securitySummary');if(sum)sum.innerHTML=`<div><strong>${ok}/${checks.length}</strong><span>Pruebas correctas</span></div><div><strong>${window.rpmDb?'Activa':'Revisar'}</strong><span>Base de datos</span></div><div><strong>${secure?'HTTPS':'Pendiente'}</strong><span>Seguridad web</span></div><div><strong>V12.0</strong><span>Versión técnica</span></div>`;showToast(ok===checks.length?'Diagnóstico completado sin alertas.':'Diagnóstico completado. Hay puntos por revisar.');return checks}
function v12Serializable(v){if(v?.toDate)return v.toDate().toISOString();if(Array.isArray(v))return v.map(v12Serializable);if(v&&typeof v==='object'){const o={};for(const [k,x] of Object.entries(v))o[k]=v12Serializable(x);return o}return v}
async function v12Backup(){if(!window.rpmDb){showToast('Firebase no está disponible para generar el respaldo.');return}if(!['superadmin','admin','administrador'].includes(window.rpmCurrentProfile?.role)){showToast('Solo Administración puede generar un respaldo.');return;}const btn=document.getElementById('exportSystemBackup'),status=document.getElementById('backupStatus');if(btn)btn.disabled=true;if(status)status.textContent='Generando respaldo…';const backup={system:'RPM Inmobiliario',version:'12.2.8',createdAt:new Date().toISOString(),collections:{},errors:{}};for(const name of V12_COLLECTIONS){try{const snap=await rpmScopedQuery(name).get();backup.collections[name]=snap.docs.map(d=>({id:d.id,...v12Serializable(d.data())}))}catch(e){backup.errors[name]=e?.message||'Sin acceso'}}const blob=new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`RPM_respaldo_${new Date().toISOString().slice(0,10)}.json`;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(a.href);if(btn)btn.disabled=false;if(status)status.textContent=`Respaldo generado: ${Object.keys(backup.collections).length} colecciones · ${Object.keys(backup.errors).length} con alerta.`;const cb=document.querySelector('[data-v12-check="backup"]');if(cb){cb.checked=true;cb.dispatchEvent(new Event('change'))}showToast('Respaldo JSON generado.');}
document.getElementById('runSystemAudit')?.addEventListener('click',v12Audit);document.getElementById('exportSystemBackup')?.addEventListener('click',v12Backup);v12LoadChecks();

// V12.0.6 - Ubicación geográfica, mapas públicos y reporte PDF
const v1206Maps = new Map();
function v1206Coords(row){const lat=row?.latitude,lon=row?.longitude;return lat!==null&&lat!==undefined&&lat!==''&&lon!==null&&lon!==undefined&&lon!==''&&Number.isFinite(Number(lat))&&Number.isFinite(Number(lon))&&Math.abs(Number(lat))<=90&&Math.abs(Number(lon))<=180}
function v1206InitPicker(form){if(!window.L)return;const el=form.querySelector('[data-geo-picker]');if(!el)return;let map=v1206Maps.get(el);if(!map){map=L.map(el).setView([20.8169,-102.7635],12);L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap',maxZoom:19}).addTo(map);let marker;const set=(lat,lng,write=true)=>{if(!marker)marker=L.marker([lat,lng],{draggable:true}).addTo(map);else marker.setLatLng([lat,lng]);if(write){form.elements.latitude.value=lat.toFixed(6);form.elements.longitude.value=lng.toFixed(6)}marker.off('dragend').on('dragend',()=>{const q=marker.getLatLng();set(q.lat,q.lng)})};map.on('click',e=>set(e.latlng.lat,e.latlng.lng));form.querySelectorAll('[name=latitude],[name=longitude]').forEach(i=>i.addEventListener('change',()=>{if(v1206Coords({latitude:form.elements.latitude.value,longitude:form.elements.longitude.value})){const lat=Number(form.elements.latitude.value),lon=Number(form.elements.longitude.value);set(lat,lon,false);map.setView([lat,lon],15)}}));v1206Maps.set(el,{map,set})}const state=v1206Maps.get(el);setTimeout(()=>{state.map.invalidateSize();if(v1206Coords({latitude:form.elements.latitude.value,longitude:form.elements.longitude.value})){const lat=Number(form.elements.latitude.value),lon=Number(form.elements.longitude.value);state.set(lat,lon,false);state.map.setView([lat,lon],15)}},180)}
['propertyModal','developmentModal'].forEach(id=>{const modal=document.getElementById(id);if(!modal)return;new MutationObserver(()=>{if(modal.classList.contains('open'))v1206InitPicker(modal.querySelector('form'))}).observe(modal,{attributes:true,attributeFilter:['class']})});
let v1206PublicMapInstance=null;
async function v1206PublicMap(){
 const el=document.getElementById('publicGeoMap')||document.getElementById('rpmLandingGeoMap');
 if(!el)return;
 const status=document.getElementById('publicMapStatus');
 if(!window.L||!window.rpmDb){if(status)status.textContent='El mapa no está disponible en este momento.';return;}
 if(v1206PublicMapInstance){v1206PublicMapInstance.invalidateSize();return;}
 const map=L.map(el).setView([20.8169,-102.7635],12);v1206PublicMapInstance=map;
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap',maxZoom:19}).addTo(map);
 setTimeout(()=>map.invalidateSize(),150);
 const requests=await Promise.allSettled([
   window.rpmDb.collection('publicProperties').get(),
   window.rpmDb.collection('publicDevelopments').get()
 ]);
 requests.forEach((r,i)=>{if(r.status==='rejected')console.warn('Mapa público: no se pudo leer',i?'publicDevelopments':'publicProperties',r.reason)});
 const ps=requests[0].status==='fulfilled'?requests[0].value.docs:[];
 const ds=requests[1].status==='fulfilled'?requests[1].value.docs:[];
 const rows=[...ps.map(d=>({id:d.id,...d.data(),kind:'Propiedad'})).filter(d=>d.active!==false&&d.published!==false&&d.locationPrivacy!=='private'),...ds.map(d=>({id:d.id,...d.data(),kind:'Desarrollo'})).filter(d=>d.active!==false&&d.published!==false&&d.locationPrivacy!=='private')].filter(v1206Coords);
 if(status)status.textContent=requests.some(r=>r.status==='rejected')?'Parte del inventario del mapa no se pudo cargar.':rows.length?'':'Todavía no hay ubicaciones públicas con coordenadas.';
 rows.forEach(x=>{const label=x.name||x.title||'Inmueble';const html=`<div class="geo-popup"><strong>${escapeHtml(label)}</strong><small>${escapeHtml(x.kind)} · ${escapeHtml(x.zone||x.city||'')}</small><small>${escapeHtml(x.price||'Consultar precio')}</small><button type="button" class="secondary-button" data-geo-open="${escapeHtml(x.id)}" data-geo-kind="${x.kind}">Ver detalles</button></div>`;L.marker([Number(x.latitude),Number(x.longitude)]).addTo(map).bindPopup(html)});
 map.on('popupopen',e=>{e.popup.getElement()?.querySelector('[data-geo-open]')?.addEventListener('click',ev=>{const id=ev.currentTarget.dataset.geoOpen,kind=ev.currentTarget.dataset.geoKind,row=rows.find(x=>x.id===id&&x.kind===kind);if(kind==='Propiedad'){const found=properties.find(p=>p.id===id);if(!found)properties.push(row);else Object.assign(found,row);openPublicPropertyDetail(id);}else if(kind==='Desarrollo'){document.getElementById('publicDevelopmentsGrid')?.scrollIntoView({behavior:'smooth',block:'center'});showToast('Desarrollo: '+(row?.name||''));}else showToast(row?.name||'Ficha del inmueble')})});
 if(rows.length)map.fitBounds(rows.map(x=>[Number(x.latitude),Number(x.longitude)]),{padding:[25,25],maxZoom:14});
 setTimeout(()=>map.invalidateSize(),350);
}

function v1206Pdf(){const {crm,ops,cols}=v10Filtered(),closed=ops.filter(x=>x.status==='Cerrada'),period=document.getElementById('reportPeriod')?.selectedOptions[0]?.textContent||'Todo',owner=document.getElementById('reportOwner')?.selectedOptions[0]?.textContent||'Todos';const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const rows=ops.map(x=>`<tr><td>${esc(x.owner||'Sin asignar')}</td><td>${esc(x.type)}</td><td>${esc(x.contactName)}</td><td>${esc(x.propertyName)}</td><td>${esc(x.status)}</td><td>${esc(v10Money(x.amount))}</td></tr>`).join('');const html=`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Reporte RPM Inmobiliario</title><style>@page{size:A4;margin:16mm}body{font:12px Arial;color:#1e3347}header{border-bottom:3px solid #16628c;padding-bottom:16px}h1{font-size:25px;margin:4px 0;color:#153955}h2{font-size:16px;margin-top:24px}.muted{color:#687e91}.metrics{display:flex;gap:10px;margin-top:22px}.metric{border:1px solid #d8e4ec;padding:12px;flex:1;border-radius:8px}.metric strong{display:block;font-size:18px;color:#14628e}table{width:100%;border-collapse:collapse;margin-top:12px}th{background:#164d70;color:white;text-align:left}td,th{padding:9px;border-bottom:1px solid #dae3e9}tr{break-inside:avoid}footer{margin-top:30px;color:#6a8191;font-size:10px}@media print{button{display:none}}</style></head><body><header><div class="muted">${esc(rpmBrand?.name||'RPM Inmobiliario')} · RPM INMOBILIARIO</div><h1>Reporte ejecutivo</h1><div>Periodo: ${esc(period)} · Responsable: ${esc(owner)}</div><div class="muted">Generado: ${esc(new Date().toLocaleString('es-MX'))}</div></header><div class="metrics"><div class="metric">Contactos CRM<strong>${crm.length}</strong></div><div class="metric">Operaciones<strong>${ops.length}</strong></div><div class="metric">Importe cerrado<strong>${esc(v10Money(closed.reduce((s,x)=>s+v10Num(x.amount),0)))}</strong></div><div class="metric">Cartera pendiente<strong>${esc(v10Money(cols.reduce((s,x)=>s+v10Balance(x),0)))}</strong></div></div><h2>Detalle de operaciones</h2><table><thead><tr><th>Responsable</th><th>Tipo</th><th>Cliente</th><th>Inmueble</th><th>Estado</th><th>Importe</th></tr></thead><tbody>${rows||'<tr><td colspan="6">Sin operaciones para el filtro seleccionado.</td></tr>'}</tbody></table><footer>Documento generado desde RPM Inmobiliario. Información sujeta a los registros del sistema.</footer><script>window.onload=()=>window.print()<\/script></body></html>`;const w=window.open('','_blank');if(!w){showToast('Permite ventanas emergentes para exportar PDF.');return}w.document.open();w.document.write(html);w.document.close()}
document.getElementById('exportExecutivePdf')?.addEventListener('click',v1206Pdf);

// V12.0.6.8 - herramientas documentales y comunicación asistida.
function rpm68Esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function rpm68Print(title,body){const w=window.open('','_blank');if(!w){showToast('Permite ventanas emergentes para generar el PDF.');return;}w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${rpm68Esc(title)}</title><style>body{font:14px Arial,sans-serif;color:#17243a;margin:42px}header{border-bottom:3px solid #223e63;padding-bottom:15px;margin-bottom:24px}h1{font-size:24px}h2{font-size:17px;margin-top:24px}table{width:100%;border-collapse:collapse}th,td{text-align:left;border-bottom:1px solid #ddd;padding:9px}th{background:#f1f5f9}.summary{background:#f1f5f9;padding:18px;border-radius:8px}footer{margin-top:45px;color:#666;font-size:11px}@media print{button{display:none}}</style></head><body><header><b>${rpm68Esc(rpmBrand?.name||'RPM Inmobiliario')}</b><h1>${rpm68Esc(title)}</h1><small>Generado: ${new Date().toLocaleString('es-MX')}</small></header>${body}<footer>Documento administrativo generado desde RPM. No sustituye factura fiscal ni certificación notarial.</footer><p><button onclick="window.print()">Imprimir / Guardar como PDF</button></p></body></html>`);w.document.close();w.focus();}
function rpm68Row(k,v){return `<tr><th>${rpm68Esc(k)}</th><td>${rpm68Esc(v)}</td></tr>`;}
function rpm68OpenReceipt(a,p,balance){rpm68Print('Comprobante de abono',`<table>${rpm68Row('Folio',p.id||'Pendiente')}${rpm68Row('Cliente',a.contactName)}${rpm68Row('Inmueble',a.propertyName)}${rpm68Row('Fecha',p.paymentDate)}${rpm68Row('Método',p.method)}${rpm68Row('Referencia',p.reference||'Sin referencia')}${rpm68Row('Abono',colMoney(p.amount))}${rpm68Row('Saldo después del abono',colMoney(balance))}</table>`);}
function rpm68StatementPdf(a,pays){const sorted=pays.slice().sort((x,y)=>String(x.paymentDate).localeCompare(String(y.paymentDate)));rpm68Print('Estado de cuenta',`<table>${rpm68Row('Cliente',a.contactName)}${rpm68Row('Inmueble',a.propertyName)}${rpm68Row('Importe total',colMoney(a.totalAmount))}${rpm68Row('Recargos',colMoney(a.lateFee))}${rpm68Row('Total abonado',colMoney(colPaid(a)))}${rpm68Row('Saldo',colMoney(colBalance(a)))}</table><h2>Movimientos</h2><table><tr><th>Fecha</th><th>Método</th><th>Referencia</th><th>Abono</th></tr>${sorted.map(p=>`<tr><td>${rpm68Esc(p.paymentDate)}</td><td>${rpm68Esc(p.method)}</td><td>${rpm68Esc(p.reference)}</td><td>${colMoney(p.amount)}</td></tr>`).join('')}</table>`);}
function rpm68OperationPdf(o){const docs=OP_DOCS.map((d,i)=>`<tr><td>${rpm68Esc(d)}</td><td>${o.checklist?.[i]?'Recibido':'Pendiente'}</td></tr>`).join('');rpm68Print('Estado de expediente',`<table>${rpm68Row('Cliente',o.contactName)}${rpm68Row('Inmueble',o.propertyName)}${rpm68Row('Tipo',o.type)}${rpm68Row('Etapa',o.status)}${rpm68Row('Responsable',o.owner)}${rpm68Row('Condiciones',o.conditions)}</table><h2>Documentación</h2><table><tr><th>Documento</th><th>Estado</th></tr>${docs}</table>`);}
function rpm68PhoneOf(contactId){const c=crmContacts.find(x=>x.id===contactId);return String(c?.phone||'').replace(/\D/g,'');}
function rpm68Wa(phone,message){rpmOpenOfficialWhatsapp(message);}
function rpm68OperationWa(o){const missing=OP_DOCS.filter((d,i)=>!o.checklist?.[i]);if(!missing.length){showToast('El expediente no tiene documentos pendientes.');return;}rpm68Wa(rpm68PhoneOf(o.contactId),`Hola ${o.contactName||''}, le contactamos de ${rpmBrand?.name||'la inmobiliaria'} respecto a ${o.propertyName||'su operación'}. Para continuar con la etapa ${o.status||''}, agradeceremos compartir la siguiente documentación pendiente:\n- ${missing.join('\n- ')}\nMuchas gracias.`);}
function rpm68PaymentWhatsApp(a,amount,balance){const phone=rpm68PhoneOf(a.contactId);if(!phone){showToast('Abono guardado. Sin teléfono CRM para preparar WhatsApp.');return;}rpm68Wa(phone,`Hola ${a.contactName||''}, confirmamos el registro de un abono de ${colMoney(amount)} para ${a.propertyName||'su inmueble'}. Su saldo restante es ${colMoney(balance)}. Gracias por su pago. Este mensaje se envía al confirmar en WhatsApp.`);}
async function rpm68LoadPhone(){try{if(!window.rpmDb)return;const d=await rpmDb.collection('publicSettings').doc('communication').get();const phone=RPM_OFFICIAL_WHATSAPP;const input=document.getElementById('rpm68Phone');if(input)input.value=phone;}catch(e){console.warn('Configuración WhatsApp',e);}}
document.getElementById('rpm68PhoneForm')?.addEventListener('submit',async e=>{e.preventDefault();const phone=document.getElementById('rpm68Phone').value.replace(/\D/g,'');if(phone!==RPM_OFFICIAL_WHATSAPP){showToast('Esta versión utiliza el número oficial 3782043784.');document.getElementById('rpm68Phone').value=RPM_OFFICIAL_WHATSAPP;return;}try{await rpmDb.collection('publicSettings').doc('communication').set({whatsapp:phone,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});showToast('WhatsApp oficial guardado.');}catch(err){console.error(err);showToast('No se pudo guardar. Se requiere rol administrador.');}});


// Conciliación de disponibilidad basada en operaciones vigentes. No adivinar inmuebles con nombres duplicados.
async function rpm68SyncOperationProperty(propertyRef){
 if(!window.rpmDb||!propertyRef)return;
 const normalized=v=>String(v||'').trim().toLocaleLowerCase('es-MX');
 let prop=properties.find(p=>p.id===propertyRef);
 if(!prop){const matches=properties.filter(p=>normalized(p.name)===normalized(propertyRef));if(matches.length!==1){console.warn('No se actualizó disponibilidad: inmueble ambiguo o no encontrado',propertyRef);return;}prop=matches[0];}
 const active=rpmOperations.filter(o=>o.active!==false&&(o.propertyId===prop.id||(!o.propertyId&&normalized(o.propertyName)===normalized(prop.name)))&&!['Cancelada','Cerrada'].includes(o.status));
 const closed=rpmOperations.filter(o=>o.active!==false&&(o.propertyId===prop.id||(!o.propertyId&&normalized(o.propertyName)===normalized(prop.name)))&&o.status==='Cerrada');
 let next;if(closed.length){next=closed.some(o=>o.type==='Venta')?'Vendido':closed.some(o=>o.type==='Renta')?'Rentado':prop.status;}else if(active.length){next=active.some(o=>o.type==='Apartado')?'Apartado':active.some(o=>o.type==='Venta')?'En proceso de venta':'En proceso de renta';}else if(['Apartado','En proceso de venta','En proceso de renta'].includes(prop.status)){next='Disponible';}else{return;}
 if(prop.status===next)return;await rpmDb.collection('properties').doc(prop.id).update({status:next,updatedAt:firebase.firestore.FieldValue.serverTimestamp()});prop.status=next;await syncPublicProperty(prop.id,prop);
}

document.querySelectorAll('[data-rpm68-view]').forEach(b=>b.addEventListener('click',()=>{rpm68InventoryView=b.dataset.rpm68View;document.querySelectorAll('[data-rpm68-view]').forEach(x=>x.classList.toggle('is-active',x===b));renderRpmProperties();}));


// V12.0.6.9 - marca configurable y aislamiento portal/admin.
const RPM_DEFAULT_BRAND={name:'YB LUXE LIVING INMOBILIARIA',logo:defaultLogoUrl};
let rpmBrand={...RPM_DEFAULT_BRAND};
function applyBranding(){
 document.querySelectorAll('[data-brand-name]').forEach(el=>el.textContent=rpmBrand.name);
 document.querySelectorAll('[data-brand-logo]').forEach(img=>{img.src=rpmBrand.logo;img.alt=rpmBrand.name;img.onerror=function(){this.onerror=null;this.src=RPM_DEFAULT_BRAND.logo;};});
 const fav=document.getElementById('dynamicFavicon');if(fav)fav.href=rpmBrand.logo;
 if(document.body.classList.contains('confi-mode')) document.title=`RPM Inmobiliario · ${rpmBrand.name}`; else document.title=`Catálogo inmobiliario · ${rpmBrand.name}`;
 const n=document.getElementById('brandNameInput'),l=document.getElementById('brandLogoInput');if(n)n.value=rpmBrand.name;if(l)l.value=rpmBrand.logo.startsWith('http')?rpmBrand.logo:'';
}
async function loadBranding(){try{if(window.rpmDb){const d=await rpmDb.collection('publicSettings').doc('branding').get();if(d.exists){const savedName=String(d.data().name||'').trim();
const savedLogo=String(d.data().logo||'').trim();
// Compatibility: old default Altos Film branding in Firestore must not override the new client identity.
const legacyBrand=!savedName||/^altos\s*film$/i.test(savedName);
rpmBrand={name:legacyBrand?RPM_DEFAULT_BRAND.name:savedName,logo:(legacyBrand||!savedLogo||/logo-altosfilm/i.test(savedLogo))?RPM_DEFAULT_BRAND.logo:savedLogo};}}}catch(e){console.warn('Branding público no disponible',e);}applyBranding();}
document.getElementById('brandingSettingsForm')?.addEventListener('submit',async e=>{e.preventDefault();const name=document.getElementById('brandNameInput').value.trim(),logo=document.getElementById('brandLogoInput').value.trim();if(name.length<2){showToast('Captura el nombre de la inmobiliaria.');return;}try{await rpmDb.collection('publicSettings').doc('branding').set({name,logo:logo||RPM_DEFAULT_BRAND.logo,updatedAt:firebase.firestore.FieldValue.serverTimestamp()},{merge:true});await loadBranding();showToast('Marca actualizada.');}catch(err){console.error('Branding save',err);showToast('No se pudo guardar la marca. Revisa tu rol y reglas.');}});
setTimeout(loadBranding,700);


// V12.1 · Usuarios, roles, jerarquías, suspensión y permisos.
const RPM121_ROLE_LABELS={superadmin:'Superadministrador',administrador:'Administrador',admin:'Administrador',broker:'Broker',consultor:'Consultor / Asesor',asesor:'Consultor / Asesor',vendedor:'Vendedor'};
const RPM121_CHILDREN={superadmin:['administrador','broker'],administrador:['broker'],admin:['broker'],broker:['consultor'],consultor:['vendedor'],asesor:['vendedor'],vendedor:[]};
function rpm121Escape(v=''){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function rpm121Role(role){return role==='admin'?'administrador':role==='asesor'?'consultor':role;}
function rpm121AllowedChildren(role){return RPM121_CHILDREN[role]||RPM121_CHILDREN[rpm121Role(role)]||[];}
async function rpm121Api(path,options={}){const user=window.rpmAuth?.currentUser;if(!user)throw Error('Inicia sesión nuevamente.');const token=await user.getIdToken();const response=await fetch('/api/team'+path,{method:options.method||'GET',headers:{Authorization:'Bearer '+token,...(options.body?{'Content-Type':'application/json'}:{})},body:options.body?JSON.stringify(options.body):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)});let data={};try{data=await response.json()}catch{}if(!response.ok)throw Error(data.error||'No se pudo completar la acción.');return data;}
function rpm121UpdateSummary(users=[],me={}){const el=document.getElementById('teamSummary');if(!el)return;const active=users.filter(u=>u.active!==false&&u.status!=='suspendido').length,suspended=users.length-active,vals=[users.length,active,suspended,RPM121_ROLE_LABELS[me.role]||me.role||'—'];el.querySelectorAll('strong').forEach((x,i)=>x.textContent=vals[i]??'—');}
async function rpm121LoadTeam(){const info=document.getElementById('teamInfo'),body=document.getElementById('teamUsersBody'),form=document.getElementById('teamCreateForm'),roleSelect=document.getElementById('teamRoleSelect');if(!info||!body)return;try{const me=await rpm121Api('/me'),allowed=rpm121AllowedChildren(me.role);info.innerHTML=`Sesión: <strong>${rpm121Escape(me.name||me.folio)}</strong> · ${rpm121Escape(RPM121_ROLE_LABELS[me.role]||me.role)}. ${allowed.length?'Puedes dar de alta: '+allowed.map(r=>RPM121_ROLE_LABELS[r]).join(', '):'Este perfil no crea usuarios.'}`;const {users}=await rpm121Api('/users');
 if(form&&roleSelect){
   const global=['superadmin','administrador'].includes(rpm121Role(me.role)), parentSelect=document.getElementById('teamParentSelect');
   const parents=[me,...(global?users:[])].filter(u=>u.active!==false&&u.status!=='suspendido'&&rpm121AllowedChildren(u.role).some(r=>r!=='administrador'||rpm121Role(me.role)==='superadmin'));
   form.hidden=!parents.length;
   const previous=parentSelect.value;
   parentSelect.replaceChildren(...parents.map(u=>new Option((u.name||u.email||u.uid)+' · '+(RPM121_ROLE_LABELS[u.role]||u.role),u.uid)));
   if(parents.some(u=>u.uid===previous))parentSelect.value=previous;
   function syncRoles(){const picked=parents.find(u=>u.uid===parentSelect.value), roles=rpm121AllowedChildren(picked?.role).filter(r=>r!=='administrador'||rpm121Role(me.role)==='superadmin');
     roleSelect.replaceChildren(...roles.map(r=>new Option(RPM121_ROLE_LABELS[r]||r,r)));}
   parentSelect.onchange=syncRoles;syncRoles();
 }
 rpm121UpdateSummary(users,me);body.innerHTML=users.map(u=>`<tr><td><strong>${rpm121Escape(u.folio||'—')}</strong></td><td>${rpm121Escape(u.name)}<small>${rpm121Escape(u.email||'')}</small></td><td>${rpm121Escape(RPM121_ROLE_LABELS[u.role]||u.role)}</td><td>${rpm121Escape(u.parentName||u.parentUid||'—')}</td><td><span class="status-chip ${u.active===false?'warn':'ok'}">${u.active===false?'Suspendido':'Activo'}</span></td><td><button class="secondary-button team-toggle" data-uid="${rpm121Escape(u.uid)}" data-status="${u.active===false?'activo':'suspendido'}">${u.active===false?'Reactivar':'Suspender'}</button></td></tr>`).join('')||'<tr><td colspan="6">Todavía no hay usuarios visibles en tu equipo.</td></tr>';body.querySelectorAll('.team-toggle').forEach(b=>b.addEventListener('click',async()=>{const action=b.dataset.status==='suspendido'?'Suspender':'Reactivar';if(!confirm(`${action} esta cuenta? El historial no se eliminará.`))return;try{b.disabled=true;await rpm121Api('/users/'+encodeURIComponent(b.dataset.uid)+'/status',{method:'POST',body:{status:b.dataset.status}});showToast(`Usuario ${b.dataset.status}.`);await rpm121LoadTeam()}catch(e){showToast(e.message)}finally{b.disabled=false}}));}catch(e){if(form)form.hidden=true;info.textContent='Usuarios y equipos no disponible: '+e.message;body.innerHTML='<tr><td colspan="6">Configura el servicio V12.1 en tu servidor para administrar Authentication de forma segura.</td></tr>';rpm121UpdateSummary([],window.rpmCurrentProfile||{});}}
document.querySelector('[data-panel="teamPanel"]')?.addEventListener('click',rpm121LoadTeam);document.getElementById('teamRefresh')?.addEventListener('click',rpm121LoadTeam);
document.getElementById('teamCreateForm')?.addEventListener('submit',async e=>{e.preventDefault();const f=e.currentTarget,btn=f.querySelector('button[type=submit]');try{btn.disabled=true;const d=Object.fromEntries(new FormData(f));const created=await rpm121Api('/users',{method:'POST',body:d});f.reset();rpm122ContextPromise=null;void rpm122LoadContext();document.getElementById('teamActivationLink').value=created.activationLink;document.getElementById('teamActivation').hidden=false;showToast('Usuario creado: '+created.folio);await rpm121LoadTeam()}catch(err){showToast(err.message)}finally{btn.disabled=false}});
document.getElementById('teamCopyActivation')?.addEventListener('click',()=>navigator.clipboard.writeText(document.getElementById('teamActivationLink').value).then(()=>showToast('Enlace copiado')).catch(()=>showToast('Selecciona y copia el enlace manualmente.')));



// Start once after all feature registries and state declarations exist.
initializeFirebaseTestConnection();
if (document.body.classList.contains("confi-mode")) {
  initializeRpmAuth();
} else {
  renderProperties();
  if (!window.rpmDb) { const msg=document.querySelector("#propertyGrid .empty-state"); if(msg) msg.textContent="El catálogo no está disponible en este momento."; }
  void Promise.allSettled([loadPublicDevelopments(), loadPublicProperties(), loadZones()]).then(v1206PublicMap);
}

// V12.3.0 - Contrato demostrativo. No sustituye revisión jurídica ni firma.
function rpm123ContractPdf(o){
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const folio='CON-'+String(o.id||'SIN-ID').slice(0,12).toUpperCase();
 const w=window.open('','_blank');if(!w){showToast('Permite ventanas emergentes para generar el contrato.');return;}
 const type=o.type==='Renta'?'arrendamiento':o.type==='Apartado'?'apartado':'compraventa';
 w.document.write(`<!doctype html><html lang="es"><meta charset="utf-8"><title>${esc(folio)}</title><style>@page{size:letter;margin:22mm}body{font:12pt/1.6 Georgia,serif;color:#1c2630}h1{font:700 19pt Arial;color:#142b42}h2{font:700 12pt Arial;margin-top:24px}.note{padding:12px;background:#f5f1e9;border:1px solid #cabf9d}p{text-align:justify}.sign{display:flex;justify-content:space-between;gap:30px;margin-top:70px}.sign div{width:46%;border-top:1px solid;text-align:center;padding-top:8px}@media print{button{display:none}}</style><h1>YB LUXE LIVING INMOBILIARIA</h1><p><strong>CONTRATO DEMOSTRATIVO DE ${esc(type.toUpperCase())}</strong><br>Folio: ${esc(folio)}<br>Referencia de operación: ${esc(o.folio||o.id)}</p><p class="note"><strong>BORRADOR PARA REVISIÓN JURÍDICA.</strong> No constituye contrato definitivo ni acredita pago, propiedad o transmisión de derechos.</p><h2>PARTES Y OBJETO</h2><p>Interesado(a): <strong>${esc(o.contactName)}</strong>. Inmueble: <strong>${esc(o.propertyName)}</strong>. Las partes acuerdan revisar las condiciones para la operación de ${esc(type)} descrita en este documento.</p><h2>CONDICIONES ECONÓMICAS</h2><p>Importe referencial: <strong>${esc(o.amount||'Por definir')}</strong>. Anticipo propuesto: <strong>${esc(o.reservationDeposit??'Por definir')}</strong>. Vigencia del apartado: <strong>${esc(o.reservationExpiresAt||'No aplica')}</strong>.</p><h2>CONDICIONES PARTICULARES</h2><p>${esc(o.conditions||'Pendientes de negociación y revisión documental.')}</p><h2>REVISIÓN Y FORMALIZACIÓN</h2><p>El presente documento es un borrador administrativo. La validez, obligaciones, penalizaciones, plazos y firmas deberán establecerse en el contrato definitivo revisado por profesionales competentes.</p><div class="sign"><div>Cliente / interesado</div><div>Representante autorizado</div></div><p><button onclick="print()">Imprimir / Guardar como PDF</button></p></html>`);w.document.close();
}
