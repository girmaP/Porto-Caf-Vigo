
const $ = (s,p=document)=>p.querySelector(s);
const $$ = (s,p=document)=>Array.from(p.querySelectorAll(s));
const store = {
  get(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d } catch { return d } },
  set(k,v){ localStorage.setItem(k, JSON.stringify(v)) }
};
const money = v => new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'}).format(v);
const ADMIN_USERS = {
  admin: { password:'portocafe', name:'Administrador general', role:'admin', permissions:['orders','reservations','delete_orders','delete_reservations','status_orders','status_reservations','export','settings'] },
  manager: { password:'manager123', name:'Manager de sala', role:'manager', permissions:['orders','reservations','delete_orders','delete_reservations','status_orders','status_reservations','export'] },
  recepcion: { password:'recepcion123', name:'Recepción', role:'recepcion', permissions:['reservations','delete_reservations','status_reservations'] },
  cocina: { password:'cocina123', name:'Cocina', role:'cocina', permissions:['orders','status_orders'] }
};

function initTicker(){
  const track = $('.ticker-track');
  if(track) track.innerHTML += track.innerHTML;
}
function initMobileMenu(){
  const btn = $('.mobile-btn');
  const panel = $('.mobile-menu');
  if(!btn || !panel) return;
  btn.addEventListener('click', ()=> panel.classList.toggle('open'));
}
function ensureHeaderUtilities(){
  if(document.body.dataset.admin === 'true') return;
  const headerActions = $('.header-actions') || $('.header-inner');
  if(!headerActions || $('.header-utility')) return;
  const utility = document.createElement('div');
  utility.className='header-utility';
  utility.innerHTML = `
    <a class="icon-link" href="favoritos.html" aria-label="Ver favoritos" title="Favoritos">
      <span aria-hidden="true">♡</span>
      <span class="count-badge fav-count">0</span>
    </a>
    <a class="icon-link" href="carrito.html" aria-label="Ver carrito" title="Carrito">
      <span aria-hidden="true">🛒</span>
      <span class="count-badge cart-count">0</span>
    </a>
    <a class="icon-link admin-link" href="admin-login.html" aria-label="Acceso admin" title="Admin">
      <span aria-hidden="true">⌁</span>
    </a>`;
  const reserveBtn = $('.header-actions .btn');
  if(reserveBtn && $('.header-actions')) {
    headerActions.insertBefore(utility, reserveBtn);
  } else {
    headerActions.appendChild(utility);
  }
  const mobileMenu = $('.mobile-menu');
  if(mobileMenu && !mobileMenu.querySelector('[href="favoritos.html"]')){
    mobileMenu.insertAdjacentHTML('beforeend', '<a href="favoritos.html">Favoritos <span class="fav-count">0</span></a><a href="carrito.html">Carrito <span class="cart-count">0</span></a><a href="admin-login.html">Admin</a>');
  }
}
function renderCatalog(selector, cat){
  const grid=$(selector);
  if(!grid) return;
  const items = cat ? window.PORTO_CATALOG.filter(p=>p.cat===cat) : window.PORTO_CATALOG;
  grid.innerHTML = items.map(p=>{
    const fav=isFav(p.id);
    return `
    <article class="card product-card reveal">
      <div class="media"><img src="${p.image}" alt="${p.name}"></div>
      <div class="card-body">
        <div class="top"><span class="pill">${p.badge}</span><button class="btn btn-light" onclick="addToCart('${p.id}')">Añadir</button></div>
        <h3 class="title-md serif product-title ${fav?'fav-title':''}" style="font-size:1.6rem">${p.name}</h3>
        <p class="muted">${p.desc}</p>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><strong class="price">${money(p.price)}</strong><button class="btn btn-ghost fav-toggle ${fav?'active':''}" onclick="toggleFav('${p.id}')"><span class="fav-icon">${fav?'♥':'♡'}</span> <span class="fav-text">${fav?'Favorito':'Guardar'}</span></button></div>
      </div>
    </article>`}).join('');
  initReveal();
}
function rerenderCatalogs(){
  if($('.js-catalog-home')) renderCatalog('.js-catalog-home');
  if($('.js-catalog-pedidos')) renderCatalog('.js-catalog-pedidos');
  if($('.js-catalog-carta')) renderCatalog('.js-catalog-carta');
}
function isFav(id){ return new Set(store.get('porto_favs',[])).has(id); }
function toggleFav(id){
  const f=new Set(store.get('porto_favs',[]));
  const wasFav=f.has(id);
  wasFav?f.delete(id):f.add(id);
  store.set('porto_favs',[...f]);
  renderCartBadge();
  renderFavBadge();
  rerenderCatalogs();
  renderFavoritesPage();
  toast(wasFav ? 'Quitado de favoritos' : 'Guardado en favoritos');
}
function cart(){ return store.get('porto_cart',[]); }
function setCart(v){ store.set('porto_cart', v); renderCartBadge(); renderMiniCart(); renderCartPage(); }
function addToCart(id){
  const items=cart();
  const p=window.PORTO_CATALOG.find(x=>x.id===id); if(!p) return;
  const found=items.find(x=>x.id===id);
  if(found) found.qty +=1; else items.push({id:p.id,name:p.name,price:p.price,qty:1});
  setCart(items); toast('Añadido al pedido');
}
function updateQty(id, delta){
  const items=cart().map(i=>({...i}));
  const found=items.find(x=>x.id===id);
  if(!found) return;
  found.qty += delta;
  const filtered=items.filter(i=>i.qty>0);
  setCart(filtered);
}
function removeFromCart(id){ setCart(cart().filter(i=>i.id!==id)); }
function renderCartBadge(){
  const total = cart().reduce((a,b)=>a+b.qty,0);
  $$('.cart-count').forEach(el=>el.textContent=total);
  $$('.cart-count').forEach(el=>{ if(total===0) el.style.display='none'; else el.style.display='inline-flex'; });
}
function renderFavBadge(){
  const total = store.get('porto_favs',[]).length;
  $$('.fav-count').forEach(el=>el.textContent=total);
  $$('.fav-count').forEach(el=>{ if(total===0) el.style.display='none'; else el.style.display='inline-flex'; });
}
function renderMiniCart(){
  const box = $('.js-mini-cart');
  if(!box) return;
  const items=cart();
  if(!items.length){
    box.innerHTML=`<div class="card"><div class="card-body"><strong>Tu pedido está vacío.</strong><p class="muted">Añade brunch, café o dulces para continuar con tu pedido.</p><div style="margin-top:16px"><a class="btn btn-light" href="carrito.html">Abrir carrito</a></div></div></div>`;
    return;
  }
  const total=items.reduce((a,b)=>a+b.qty*b.price,0);
  box.innerHTML=`<div class="card"><div class="card-body"><h3 class="title-md serif" style="font-size:1.8rem">Tu pedido</h3>${items.map(i=>`<div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #e7ddd2"><span>${i.name} × ${i.qty}</span><strong>${money(i.price*i.qty)}</strong></div>`).join('')}<div style="display:flex;justify-content:space-between;padding-top:16px"><strong>Total</strong><strong class="price">${money(total)}</strong></div><div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><a class="btn btn-light" href="carrito.html" style="flex:1">Ver carrito</a><button class="btn btn-primary" style="flex:1" onclick="checkoutWithStripe()">Pagar con Stripe</button></div><div class="checkout-note">Pago seguro con Stripe al configurar tus claves reales en Vercel.</div></div></div>`;
}
function renderCartPage(){
  const box = $('.js-cart-page');
  if(!box) return;
  const items = cart();
  if(!items.length){
    box.innerHTML = `<div class="card"><div class="card-body"><h1 class="title-lg serif">Tu carrito está vacío</h1><p class="muted">Añade productos desde Carta o Pedidos online.</p><div style="margin-top:18px"><a class="btn btn-primary" href="pedidos.html">Ir a pedidos</a></div></div></div>`;
    return;
  }
  const total=items.reduce((a,b)=>a+b.qty*b.price,0);
  box.innerHTML = `<div class="card"><div class="card-body"><div style="display:flex;justify-content:space-between;align-items:end;gap:18px;flex-wrap:wrap"><div><div class="kicker">Resumen</div><h1 class="title-lg serif">Carrito</h1></div><button class="btn btn-light" onclick="clearCart()">Vaciar</button></div>${items.map(i=>`<div class="line-item"><div><strong>${i.name}</strong><div class="muted">${money(i.price)} por unidad</div></div><div class="qty-controls"><button onclick="updateQty('${i.id}',-1)">−</button><strong>${i.qty}</strong><button onclick="updateQty('${i.id}',1)">+</button></div><div style="display:flex;align-items:center;gap:10px;justify-self:end"><strong class="price">${money(i.qty*i.price)}</strong><button class="inline-icon-btn" onclick="removeFromCart('${i.id}')">Quitar</button></div></div>`).join('')}<div style="display:flex;justify-content:space-between;align-items:center;padding-top:18px;gap:16px;flex-wrap:wrap"><div><strong>Total</strong><div class="muted">Recogida en local</div></div><strong class="price" style="font-size:1.3rem">${money(total)}</strong></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px"><a class="btn btn-light" href="pedidos.html">Seguir pidiendo</a><button class="btn btn-primary" onclick="checkoutWithStripe()">Pagar con Stripe</button></div><div class="checkout-note">El pago online quedará activo al configurar tus claves reales de Stripe en Vercel.</div></div></div>`;
}
function clearCart(){ setCart([]); toast('Carrito vaciado'); }
function renderFavoritesPage(){
  const box = $('.js-favorites-page');
  if(!box) return;
  const favIds = store.get('porto_favs',[]);
  const items = window.PORTO_CATALOG.filter(p=>favIds.includes(p.id));
  if(!items.length){
    box.innerHTML = `<div class="card"><div class="card-body"><h1 class="title-lg serif">Aún no tienes favoritos</h1><p class="muted">Guarda tus productos preferidos con el corazón para verlos aquí.</p><div style="margin-top:18px"><a class="btn btn-primary" href="carta.html">Ver carta</a></div></div></div>`;
    return;
  }
  box.innerHTML = `<div class="grid-3">${items.map(p=>`<article class="card product-card"><div class="media"><img src="${p.image}" alt="${p.name}"></div><div class="card-body"><span class="pill">${p.badge}</span><h3 class="title-md serif product-title fav-title" style="font-size:1.6rem">${p.name}</h3><p class="muted">${p.desc}</p><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><strong class="price">${money(p.price)}</strong><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-light" onclick="addToCart('${p.id}')">Añadir</button><button class="btn btn-ghost fav-toggle active" onclick="toggleFav('${p.id}')"><span class="fav-icon">♥</span> <span class="fav-text">Favorito</span></button></div></div></div></article>`).join('')}</div>`;
}

async function checkoutWithStripe(){
  const items = cart();
  if(!items.length){ toast('Tu carrito está vacío'); return; }
  try{
    const response = await fetch('/api/create-checkout-session', {
      method:'POST',
      headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ items, origin: window.location.origin })
    });
    const data = await response.json();
    if(!response.ok){ throw new Error(data.error || 'No se pudo iniciar el pago.'); }
    if(!window.Stripe){
      await new Promise((resolve, reject)=>{
        const script = document.createElement('script');
        script.src = 'https://js.stripe.com/v3/';
        script.onload = resolve;
        script.onerror = ()=>reject(new Error('No se pudo cargar Stripe.js'));
        document.head.appendChild(script);
      });
    }
    const stripe = window.Stripe(data.publishableKey);
    const result = await stripe.redirectToCheckout({ sessionId: data.sessionId });
    if(result?.error){ throw new Error(result.error.message); }
  }catch(error){
    toast(error.message || 'Error al redirigir a Stripe');
  }
}
function handlePaidReturn(){
  const isSuccessPage = /pago-exito\.html$/.test(window.location.pathname);
  if(!isSuccessPage) return;
  const params = new URLSearchParams(window.location.search);
  const sessionId = params.get('session_id') || 'local-session';
  const processed = new Set(store.get('porto_paid_sessions', []));
  if(processed.has(sessionId)) return;
  const items = cart();
  if(items.length){
    const orders=store.get('porto_orders',[]);
    const order={id:'S'+Date.now().toString().slice(-6), createdAt:new Date().toLocaleString('es-ES'), customer:'Pago Stripe', items, total:items.reduce((a,b)=>a+b.qty*b.price,0), status:'Pagado'};
    orders.unshift(order);
    store.set('porto_orders',orders);
    processed.add(sessionId);
    store.set('porto_paid_sessions',[...processed]);
    setCart([]);
  }
}
function bindReservation(){
  const form=$('#reservation-form'); if(!form) return;
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form).entries());
    const list=store.get('porto_reservations',[]);
    list.unshift({...data, id:'R'+Date.now().toString().slice(-6), createdAt:new Date().toLocaleString('es-ES'), status:'Pendiente'});
    store.set('porto_reservations', list);
    form.reset(); toast('Reserva guardada');
  });
}
function bindAdminLogin(){
  const form=$('#admin-login-form'); if(!form) return;
  form.addEventListener('submit', e=>{
    e.preventDefault();
    const data=Object.fromEntries(new FormData(form).entries());
    const userKey=(data.user||'').trim().toLowerCase();
    const account=ADMIN_USERS[userKey];
    if(account && data.password===account.password){
      const auth={ok:true, username:userKey, name:account.name, role:account.role, permissions:account.permissions, at:Date.now()};
      store.set('porto_admin_auth', auth);
      logAdminAction('Inicio de sesión', 'auth', userKey, `${account.name} ha accedido al panel` , auth);
      window.location.href='admin/index.html';
      return;
    }
    toast('Credenciales incorrectas');
  });
}
function requireAdminAuth(){
  if(document.body.dataset.admin !== 'true') return;
  const auth = store.get('porto_admin_auth', null);
  if(!auth?.ok){ window.location.href = '../admin-login.html'; }
}
function getAdminAuth(){ return store.get('porto_admin_auth', null); }
function can(permission){
  const auth=getAdminAuth();
  return !!auth?.permissions?.includes(permission);
}
function logoutAdmin(){
  const auth=getAdminAuth();
  if(auth) logAdminAction('Cierre de sesión', 'auth', auth.username, `${auth.name} ha cerrado sesión`, auth);
  localStorage.removeItem('porto_admin_auth');
  window.location.href = '../admin-login.html';
}
function logAdminAction(action, type, targetId, detail, auth=getAdminAuth()){
  const logs=store.get('porto_activity_logs',[]);
  logs.unshift({
    id:'L'+Date.now().toString().slice(-6),
    at:new Date().toLocaleString('es-ES'),
    by: auth?.name || 'Sistema',
    role: auth?.role || 'system',
    action,
    type,
    targetId,
    detail
  });
  store.set('porto_activity_logs', logs.slice(0,120));
}
function updateOrderStatus(id, status){
  if(!can('status_orders')) return toast('Tu perfil no puede modificar pedidos');
  const list=store.get('porto_orders',[]);
  const order=list.find(x=>x.id===id); if(!order) return;
  order.status=status; store.set('porto_orders',list);
  logAdminAction('Actualización de pedido','order',id,`Pedido ${id} actualizado a ${status}`);
  initAdmin(); toast('Pedido actualizado');
}
function deleteOrder(id){
  if(!can('delete_orders')) return toast('Tu perfil no puede eliminar pedidos');
  const list=store.get('porto_orders',[]);
  const target=list.find(x=>x.id===id); if(!target) return;
  store.set('porto_orders', list.filter(x=>x.id!==id));
  logAdminAction('Eliminación de pedido','order',id,`Se eliminó el pedido ${id} (${target.customer||'cliente'})`);
  initAdmin(); toast('Pedido eliminado');
}
function updateReservationStatus(id, status){
  if(!can('status_reservations')) return toast('Tu perfil no puede modificar reservas');
  const list=store.get('porto_reservations',[]);
  const item=list.find(x=>x.id===id); if(!item) return;
  item.status=status; store.set('porto_reservations',list);
  logAdminAction('Actualización de reserva','reservation',id,`Reserva ${id} actualizada a ${status}`);
  initAdmin(); toast('Reserva actualizada');
}
function deleteReservation(id){
  if(!can('delete_reservations')) return toast('Tu perfil no puede eliminar reservas');
  const list=store.get('porto_reservations',[]);
  const target=list.find(x=>x.id===id); if(!target) return;
  store.set('porto_reservations', list.filter(x=>x.id!==id));
  logAdminAction('Eliminación de reserva','reservation',id,`Se eliminó la reserva ${id} de ${target.nombre||'cliente'}`);
  initAdmin(); toast('Reserva eliminada');
}
function exportAdminData(kind){
  if(!can('export')) return toast('Tu perfil no puede exportar');
  const rows = store.get(kind==='orders'?'porto_orders':'porto_reservations',[]);
  if(!rows.length) return toast('No hay datos para exportar');
  const keys = Array.from(rows.reduce((set,row)=>{Object.keys(row).forEach(k=>set.add(k)); return set;}, new Set()));
  const csv = [keys.join(','), ...rows.map(r=>keys.map(k=>JSON.stringify(r[k]??'')).join(','))].join('\n');
  const blob = new Blob([csv], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a=document.createElement('a'); a.href=url; a.download=`porto-${kind}.csv`; a.click(); URL.revokeObjectURL(url);
  logAdminAction('Exportación','export',kind,`Se exportó ${kind}`);
}
function setAdminIdentity(){
  const auth=getAdminAuth();
  const el=$('#admin-identity');
  if(el && auth) el.innerHTML=`<strong>${auth.name}</strong><span>${auth.role}</span>`;
}
function renderDashboard(){
  const root=$('#admin-dashboard'); if(!root) return;
  const orders=store.get('porto_orders',[]), reservations=store.get('porto_reservations',[]), logs=store.get('porto_activity_logs',[]);
  const revenue=orders.reduce((a,b)=>a+(Number(b.total)||0),0);
  const pendingOrders=orders.filter(o=>!['Entregado','Pagado'].includes(o.status)).length;
  const pendingReservations=reservations.filter(r=>!['Confirmada','Completada'].includes(r.status)).length;
  root.innerHTML=`
    <article class="card stat-card"><div class="card-body"><div class="kicker">Pedidos</div><div class="metric">${orders.length}</div><p class="muted">${pendingOrders} en curso</p></div></article>
    <article class="card stat-card"><div class="card-body"><div class="kicker">Reservas</div><div class="metric">${reservations.length}</div><p class="muted">${pendingReservations} pendientes</p></div></article>
    <article class="card stat-card"><div class="card-body"><div class="kicker">Ingresos</div><div class="metric">${money(revenue)}</div><p class="muted">Estimación local</p></div></article>
    <article class="card stat-card"><div class="card-body"><div class="kicker">Actividad</div><div class="metric">${logs.length}</div><p class="muted">acciones registradas</p></div></article>`;
}
function renderOrdersTable(){
  const orders=$('#orders-table'); if(!orders) return;
  const query=($('#order-search')?.value||'').toLowerCase().trim();
  const statusFilter=$('#order-status-filter')?.value||'all';
  const list=store.get('porto_orders',[]).filter(o=>{
    const q=!query || [o.id,o.createdAt,o.customer,o.status].join(' ').toLowerCase().includes(query);
    const s=statusFilter==='all' || o.status===statusFilter;
    return q && s;
  });
  if(!list.length){
    orders.innerHTML=`<div class="card"><div class="card-body">Sin pedidos para los filtros seleccionados.</div></div>`;
    return;
  }
  orders.innerHTML=`<div class="table-shell"><table class="admin-table"><thead><tr><th>ID</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${list.map(o=>`<tr>
    <td>${o.id}</td><td>${o.createdAt}</td><td>${o.customer||'Recogida web'}</td><td>${money(o.total||0)}</td>
    <td><span class="status-pill">${o.status||'Nuevo'}</span></td>
    <td><div class="admin-actions">${can('status_orders')?`<select onchange="updateOrderStatus('${o.id}', this.value)">
      ${['Nuevo','Preparando','Listo','Entregado','Pagado'].map(st=>`<option value="${st}" ${o.status===st?'selected':''}>${st}</option>`).join('')}
    </select>`:''}${can('delete_orders')?`<button class="inline-icon-btn danger-btn" onclick="deleteOrder('${o.id}')">Eliminar</button>`:''}</div></td>
  </tr>`).join('')}</tbody></table></div>`;
}
function renderReservationsTable(){
  const res=$('#reservations-table'); if(!res) return;
  const query=($('#reservation-search')?.value||'').toLowerCase().trim();
  const statusFilter=$('#reservation-status-filter')?.value||'all';
  const list=store.get('porto_reservations',[]).filter(r=>{
    const q=!query || [r.id,r.nombre,r.fecha,r.hora,r.telefono,r.status].join(' ').toLowerCase().includes(query);
    const s=statusFilter==='all' || (r.status||'Pendiente')===statusFilter;
    return q && s;
  });
  if(!list.length){
    res.innerHTML=`<div class="card"><div class="card-body">Sin reservas para los filtros seleccionados.</div></div>`;
    return;
  }
  res.innerHTML=`<div class="table-shell"><table class="admin-table"><thead><tr><th>ID</th><th>Cliente</th><th>Fecha</th><th>Hora</th><th>Personas</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>${list.map(r=>`<tr>
    <td>${r.id}</td><td>${r.nombre||''}</td><td>${r.fecha||''}</td><td>${r.hora||''}</td><td>${r.personas||''}</td>
    <td><span class="status-pill">${r.status||'Pendiente'}</span></td>
    <td><div class="admin-actions">${can('status_reservations')?`<select onchange="updateReservationStatus('${r.id}', this.value)">${['Pendiente','Confirmada','Completada','Cancelada'].map(st=>`<option value="${st}" ${(r.status||'Pendiente')===st?'selected':''}>${st}</option>`).join('')}</select>`:''}${can('delete_reservations')?`<button class="inline-icon-btn danger-btn" onclick="deleteReservation('${r.id}')">Eliminar</button>`:''}</div></td>
  </tr>`).join('')}</tbody></table></div>`;
}
function renderActivityLog(){
  const box=$('#activity-log'); if(!box) return;
  const logs=store.get('porto_activity_logs',[]).slice(0,12);
  if(!logs.length){
    box.innerHTML=`<div class="card"><div class="card-body">Aún no hay actividad registrada.</div></div>`;
    return;
  }
  box.innerHTML=`<div class="card"><div class="card-body">${logs.map(l=>`<div class="activity-item"><div><strong>${l.action}</strong><div class="muted">${l.detail}</div></div><div class="activity-meta"><span>${l.by}</span><span>${l.at}</span></div></div>`).join('')}</div></div>`;
}
function bindAdminFilters(){
  ['#order-search','#order-status-filter','#reservation-search','#reservation-status-filter'].forEach(sel=>{
    const el=$(sel); if(el && !el.dataset.bound){ el.dataset.bound='1'; el.addEventListener('input', initAdmin); el.addEventListener('change', initAdmin); }
  });
}
function initAdmin(){
  if(document.body.dataset.admin !== 'true') return;
  bindAdminFilters();
  setAdminIdentity();
  renderDashboard();
  renderOrdersTable();
  renderReservationsTable();
  renderActivityLog();
}
function initSlider(){
  const track=$('.slider-track'); const dots=$$('.slider-dots button');
  if(!track || !dots.length) return;
  let idx=0;
  const go=i=>{ idx=i; const card = track.children[0]; if(!card) return; const gap=18; const width=card.getBoundingClientRect().width+gap; track.scrollTo({left:width*i, behavior:'smooth'}); dots.forEach((d,n)=>d.classList.toggle('active',n===i)); };
  dots.forEach((d,n)=>d.addEventListener('click',()=>go(n)));
  setInterval(()=>{ idx=(idx+1)%dots.length; go(idx); }, 3200);
}
function initReveal(){
  const items=$$('.reveal');
  const io=new IntersectionObserver((entries)=>{ entries.forEach(entry=>{ if(entry.isIntersecting){ entry.target.classList.add('in'); io.unobserve(entry.target); } }) },{threshold:.12});
  items.forEach(i=>io.observe(i));
}
function toast(msg){
  const el=document.createElement('div');
  el.textContent=msg;
  el.style.cssText='position:fixed;right:14px;bottom:92px;background:#0f2e31;color:#fff;padding:12px 16px;border-radius:14px;box-shadow:0 12px 30px rgba(0,0,0,.2);z-index:99';
  document.body.appendChild(el); setTimeout(()=>el.remove(),1800);
}
window.updateOrderStatus = updateOrderStatus;
window.deleteOrder = deleteOrder;
window.updateReservationStatus = updateReservationStatus;
window.deleteReservation = deleteReservation;
window.exportAdminData = exportAdminData;
window.logoutAdmin = logoutAdmin;
window.renderCatalog = renderCatalog;
window.addToCart = addToCart;
window.toggleFav = toggleFav;
window.updateQty = updateQty;
window.removeFromCart = removeFromCart;
window.clearCart = clearCart;
window.checkoutWithStripe = checkoutWithStripe;
window.addEventListener('DOMContentLoaded', ()=>{
  requireAdminAuth();
  initTicker(); initMobileMenu(); ensureHeaderUtilities(); renderCartBadge(); renderFavBadge(); renderMiniCart(); renderCartPage(); renderFavoritesPage(); bindReservation(); bindAdminLogin(); initAdmin(); initSlider(); initReveal(); handlePaidReturn();
});
