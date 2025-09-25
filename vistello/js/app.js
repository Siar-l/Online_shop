/* Vistello Starter – Plain JS SPA-ish with cart & localStorage */
const state = {
  products: [],
  cart: loadCart(),
  route: 'home'
};

const routes = {
  home: renderHome,
  shop: renderShop,
  about: renderAbout,
  imprint: renderImprint,
  privacy: renderPrivacy
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('year').textContent = new Date().getFullYear();
  setupRouter();
  setupCartDrawer();
  updateCartBadge();
  fetch('products.json')
    .then(r => r.json())
    .then(data => { state.products = data; navigate('home'); })
    .catch(() => { state.products = []; navigate('home'); });
});

/* Router */
function setupRouter(){
  document.body.addEventListener('click', (e) => {
    const link = e.target.closest('[data-route]');
    if(!link) return;
    e.preventDefault();
    navigate(link.getAttribute('data-route'));
  });
  window.addEventListener('popstate', () => {
    const r = (location.hash || '#home').replace('#','');
    state.route = r;
    render();
  });
}

function navigate(route){
  state.route = route;
  history.pushState({}, '', `#${route}`);
  render();
}

function render(){
  const node = document.getElementById('app');
  node.innerHTML = '';
  const fn = routes[state.route] || renderHome;
  fn(node);
}

/* Views */
function renderHome(node){
  node.innerHTML = `
    <section class="hero">
      <h1>Frische Styles, dezente Eleganz.</h1>
      <p>Shoppe neue Outfits & Schmuckstücke, kuratiert für dich.</p>
      <div style="margin-top:14px">
        <a class="button" href="#" data-route="shop">Zum Shop</a>
      </div>
    </section>
    <section aria-labelledby="neuheiten">
      <h2 id="neuheiten" class="sr-only">Neuheiten</h2>
      <div class="grid product-grid">
        ${state.products.slice(0,8).map(p => productCard(p)).join('')}
      </div>
    </section>
  `;
  attachCardHandlers(node);
}

function renderShop(node){
  node.innerHTML = `
    <section style="margin:18px 0">
      <input id="search" placeholder="Suche Produkte…" aria-label="Produkte suchen"
        style="width:100%; padding:12px 14px; border-radius:12px; border:1px solid rgba(255,255,255,.18); background:rgba(0,0,0,.2); color:var(--text)">
    </section>
    <div id="results" class="grid product-grid">
      ${state.products.map(p => productCard(p)).join('')}
    </div>
  `;
  attachCardHandlers(node);
  const input = node.querySelector('#search');
  input?.addEventListener('input', (e) => {
    const q = e.target.value.toLowerCase();
    const filtered = state.products.filter(p =>
      [p.title, p.category].join(' ').toLowerCase().includes(q)
    );
    node.querySelector('#results').innerHTML = filtered.map(productCard).join('');
    attachCardHandlers(node);
  });
}

function renderAbout(node){
  node.innerHTML = `
    <div class="card">
      <div class="content">
        <h2>Über Vistello</h2>
        <p class="muted">Wir sind ein junges Label mit Fokus auf zeitlose Damenmode und minimalistischen Schmuck. Qualität, faire Preise und schnelle Lieferung.</p>
      </div>
    </div>
  `;
}

function renderImprint(node){
  node.innerHTML = `<div class="card"><div class="content"><h2>Impressum</h2><p class="muted">Platzhalter – füge hier später die echten Angaben ein.</p></div></div>`;
}

function renderPrivacy(node){
  node.innerHTML = `<div class="card"><div class="content"><h2>Datenschutz</h2><p class="muted">Platzhalter – füge hier später deine Datenschutzerklärung ein.</p></div></div>`;
}

/* Components */
function productCard(p){
  const price = formatPrice(p.price);
  return `
    <article class="card product-card" data-id="${p.id}" style="grid-column: span 6">
      <div class="media"><img src="${p.image || 'assets/placeholder.png'}" alt="${p.title}"></div>
      <div class="content">
        <h3>${p.title}</h3>
        <div class="muted">${p.category}</div>
        <div style="display:flex; align-items:center; justify-content:space-between; margin-top:10px">
          <span class="price">${price}</span>
          <button class="button add-to-cart">In den Warenkorb</button>
        </div>
      </div>
    </article>
  `;
}

function attachCardHandlers(scope=document){
  scope.querySelectorAll('.product-card .add-to-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const card = e.target.closest('.product-card');
      const id = card.dataset.id;
      const product = state.products.find(p => String(p.id) === String(id));
      addToCart(product);
    });
  });
}

/* Cart */
function setupCartDrawer(){
  const drawer = document.getElementById('cartDrawer');
  const openBtn = document.getElementById('cartButton');
  const closeBtn = document.getElementById('drawerClose');
  const backdrop = document.getElementById('drawerBackdrop');
  const checkout = document.getElementById('checkoutBtn');

  function open(){ drawer.classList.add('open'); drawer.setAttribute('aria-hidden','false'); }
  function close(){ drawer.classList.remove('open'); drawer.setAttribute('aria-hidden','true'); }

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  checkout.addEventListener('click', () => alert('Checkout-Flow kommt später ✨'));
  renderCart();
}

function addToCart(product){
  const line = state.cart.lines.find(l => l.id === product.id);
  if(line) line.qty += 1;
  else state.cart.lines.push({ id: product.id, title: product.title, price: product.price, image: product.image, qty:1 });
  saveCart(); renderCart(); pulseBadge();
}

function removeFromCart(id){
  state.cart.lines = state.cart.lines.filter(l => l.id !== id);
  saveCart(); renderCart();
}

function changeQty(id, delta){
  const line = state.cart.lines.find(l => l.id === id);
  if(!line) return;
  line.qty = Math.max(1, line.qty + delta);
  saveCart(); renderCart();
}

function renderCart(){
  const wrap = document.getElementById('cartItems');
  const subtotal = state.cart.lines.reduce((s,l) => s + l.price * l.qty, 0);
  document.getElementById('cartSubtotal').textContent = formatPrice(subtotal);
  updateCartBadge();

  if(state.cart.lines.length === 0){
    wrap.innerHTML = `<p class="muted">Dein Warenkorb ist leer.</p>`;
    return;
  }
  wrap.innerHTML = state.cart.lines.map(l => `
    <div class="cart-line">
      <img src="${l.image || 'assets/placeholder.png'}" alt="" width="64" height="64" style="border-radius:10px"/>
      <div>
        <div><strong>${l.title}</strong></div>
        <div class="muted">${formatPrice(l.price)}</div>
      </div>
      <div style="text-align:right">
        <div class="qty">
          <button class="icon-button" aria-label="Menge verringern" data-action="dec" data-id="${l.id}">–</button>
          <span>${l.qty}</span>
          <button class="icon-button" aria-label="Menge erhöhen" data-action="inc" data-id="${l.id}">+</button>
        </div>
        <button class="icon-button" aria-label="Artikel entfernen" data-action="remove" data-id="${l.id}" style="margin-top:8px">Entfernen</button>
      </div>
    </div>
  `).join('');

  wrap.querySelectorAll('[data-action]').forEach(el => {
    const id = Number(el.getAttribute('data-id'));
    const action = el.getAttribute('data-action');
    el.addEventListener('click', () => {
      if(action === 'inc') changeQty(id, +1);
      if(action === 'dec') changeQty(id, -1);
      if(action === 'remove') removeFromCart(id);
    });
  });
}

function updateCartBadge(){
  const count = state.cart.lines.reduce((s,l) => s + l.qty, 0);
  document.getElementById('cartCount').textContent = count;
}

function pulseBadge(){
  const badge = document.getElementById('cartCount');
  badge.animate([{transform:'scale(1)'},{transform:'scale(1.2)'},{transform:'scale(1)'}], {duration:300});
}

/* Storage & Utils */
function loadCart(){
  try{ return JSON.parse(localStorage.getItem('vistello_cart')) || { lines: [] }; }
  catch{ return { lines: [] }; }
}
function saveCart(){
  localStorage.setItem('vistello_cart', JSON.stringify(state.cart));
}
function formatPrice(n){ return (n).toLocaleString('de-DE',{style:'currency', currency:'EUR'}); }