'use strict';
const products = [
  {id:'eden',name:'Rosier Pierre de Ronsard',category:'roses',type:'Rosier grimpant',description:'Des roses généreuses, un charme intemporel.',price:3500,oldPrice:4200,image:'assets/rose-garden.jpg',tag:'Le coup de cœur',warm:true},
  {id:'lavande',name:'Lavande de Provence',category:'plantes',type:'Plante aromatique',description:'Un parfum d’été, toute l’année.',price:1800,image:'assets/lavender.jpg',tag:'Facile à vivre'},
  {id:'iceberg',name:'Rosier Iceberg',category:'roses',type:'Rosier buisson',description:'L’élégance d’une floraison blanc pur.',price:2800,image:'assets/white-roses.jpg',tag:'Floraison généreuse'},
  {id:'olivier',name:'Olivier méditerranéen',category:'plantes',type:'Arbre de jardin',description:'Un petit air de Méditerranée, chez vous.',price:6500,image:'assets/olive.jpg',tag:'La touche du Sud',warm:true},
  {id:'blanche',name:'Rosier Blanc de Jardin',category:'roses',type:'Rosier paysager',description:'Une touche de lumière pour vos massifs.',price:3200,image:'assets/white-roses.jpg',tag:'Sélection maison'},
  {id:'lavande-duo',name:'Le duo de lavandes',category:'plantes',type:'Duo de plantes aromatiques',description:'Deux fois plus de douceur au jardin.',price:3200,oldPrice:3600,image:'assets/lavender.jpg',tag:'À partager',warm:true}
];
const $ = selector => document.querySelector(selector);
const money = value => `${new Intl.NumberFormat('fr-DZ').format(value)} DA`;
function stored(key,fallback){try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}}
let cart = stored('flora-cart',{});
if(!cart || typeof cart !== 'object' || Array.isArray(cart)) cart={};
cart=Object.fromEntries(Object.entries(cart).filter(([id,quantity])=>products.some(p=>p.id===id)&&Number.isInteger(quantity)&&quantity>0&&quantity<=99));
let favorites = stored('flora-favorites',[]);
if(!Array.isArray(favorites)) favorites=[];
favorites=favorites.filter(id=>products.some(p=>p.id===id));
let currentFilter='all', searchTerm='', expanded=false, toastTimer, previousFocus;
function save(){try{localStorage.setItem('flora-cart',JSON.stringify(cart));localStorage.setItem('flora-favorites',JSON.stringify(favorites));}catch{/* The shop remains usable if storage is unavailable. */}}
function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,3200);}
function renderProducts(){
  let list=products.filter(p=>(currentFilter==='all'||(currentFilter==='favorites'?favorites.includes(p.id):p.category===currentFilter))&&`${p.name} ${p.type} ${p.description}`.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(searchTerm.normalize('NFD').replace(/[\u0300-\u036f]/g,'')));
  const total=list.length;
  if(!expanded&&currentFilter==='all'&&!searchTerm)list=list.slice(0,4);
  $('#products').innerHTML=list.map((p,i)=>`<article class="product-card" style="animation-delay:${i*45}ms"><div class="product-image"><img src="${p.image}" alt="${p.name}" loading="lazy"><span class="product-tag ${p.warm?'warm':''}">${p.tag}</span><button class="product-favorite ${favorites.includes(p.id)?'selected':''}" data-favorite="${p.id}" aria-label="${favorites.includes(p.id)?'Retirer des':'Ajouter aux'} favoris : ${p.name}" aria-pressed="${favorites.includes(p.id)}"><svg><use href="#i-heart"/></svg></button></div><p class="product-category">${p.type}</p><div class="product-title-row"><h3>${p.name}</h3></div><p class="product-description">${p.description}</p><div class="product-bottom"><span class="product-price">${money(p.price)}${p.oldPrice?`<span class="old-price">${money(p.oldPrice)}</span>`:''}</span><button class="add-button" data-add="${p.id}" aria-label="Ajouter ${p.name} au panier">Ajouter <span>+</span></button></div></article>`).join('');
  $('#empty-state').hidden=total!==0;
  $('#show-more').hidden=!(currentFilter==='all'&&!searchTerm&&total>4);
  $('#show-more').innerHTML=expanded?'Voir l’essentiel <span>↑</span>':'Découvrir plus de plantes <span>↓</span>';
  document.querySelectorAll('.filter').forEach(button=>{const active=button.dataset.filter===currentFilter;button.classList.toggle('active',active);button.setAttribute('aria-pressed',active);});
  $('.favorites-toggle').setAttribute('aria-pressed',currentFilter==='favorites');
  $('.favorite-dot').hidden=favorites.length===0;
}
function filterBy(filter){currentFilter=filter;searchTerm='';$('#search').value='';expanded=false;renderProducts();}
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>filterBy(button.dataset.filter)));
document.querySelectorAll('[data-nav-filter]').forEach(link=>link.addEventListener('click',()=>filterBy(link.dataset.navFilter)));
$('#products').addEventListener('click',event=>{
  const add=event.target.closest('[data-add]');
  const favorite=event.target.closest('[data-favorite]');
  if(add){const id=add.dataset.add;if((cart[id]||0)>=99){toast('La quantité maximale est de 99 par plante.');return;}cart[id]=(cart[id]||0)+1;save();renderCart();toast(`${products.find(p=>p.id===id).name} ajouté au panier`);}
  if(favorite){const id=favorite.dataset.favorite;const removing=favorites.includes(id);favorites=removing?favorites.filter(value=>value!==id):[...favorites,id];save();renderProducts();const replacement=document.querySelector(`[data-favorite="${id}"]`);if(replacement)replacement.focus({preventScroll:true});toast(removing?'Plante retirée de vos favoris.':'Une nouvelle plante dans vos favoris.');}
});
$('#show-more').addEventListener('click',()=>{expanded=!expanded;renderProducts();if(!expanded)$('#collection').scrollIntoView({behavior:'smooth'});});
$('#view-all').addEventListener('click',()=>{filterBy('all');expanded=true;renderProducts();});
$('#reset-filters').addEventListener('click',()=>filterBy('all'));
$('.favorites-toggle').addEventListener('click',()=>{filterBy(currentFilter==='favorites'?'all':'favorites');$('#collection').scrollIntoView({behavior:'smooth'});});
function updateSearch(){searchTerm=$('#search').value.trim().toLocaleLowerCase('fr');currentFilter='all';expanded=true;renderProducts();}
$('#search-toggle').addEventListener('click',()=>{const panel=$('.search-panel');panel.hidden=!panel.hidden;$('#search-toggle').setAttribute('aria-expanded',!panel.hidden);if(!panel.hidden)$('#search').focus();});
$('#search').addEventListener('input',updateSearch);
function submitSearch(){updateSearch();$('#collection').scrollIntoView({behavior:'smooth'});}
$('#search').addEventListener('keydown',e=>{if(e.key==='Enter')submitSearch();});
$('#search-submit').addEventListener('click',submitSearch);
$('.menu-toggle').addEventListener('click',()=>{const nav=$('.mobile-nav');nav.hidden=!nav.hidden;$('.menu-toggle').setAttribute('aria-expanded',!nav.hidden);});
document.querySelectorAll('.mobile-nav a').forEach(link=>link.addEventListener('click',()=>{$('.mobile-nav').hidden=true;$('.menu-toggle').setAttribute('aria-expanded','false');}));
function cartTotal(){return products.reduce((sum,p)=>sum+p.price*(cart[p.id]||0),0);}
function renderCart(){
  const count=Object.values(cart).reduce((sum,n)=>sum+n,0);
  $('#cart-count').textContent=count;
  $('.cart-toggle').setAttribute('aria-label',`Ouvrir le panier, ${count} article${count>1?'s':''}`);
  $('#cart-items').innerHTML=count?products.filter(p=>cart[p.id]).map(p=>`<article class="cart-item"><img src="${p.image}" alt="${p.name}"><div><h3>${p.name}</h3><p>${money(p.price)}</p><div class="quantity"><button data-quantity="${p.id}" data-delta="-1" aria-label="Réduire la quantité de ${p.name}">−</button><span>${cart[p.id]}</span><button data-quantity="${p.id}" data-delta="1" aria-label="Augmenter la quantité de ${p.name}">+</button></div></div><button class="remove-item" data-remove="${p.id}" aria-label="Retirer ${p.name}">×</button></article>`).join(''):'<div class="empty-cart"><svg><use href="#i-bag"/></svg><p>Votre jardin n’attend que vous.<br>Ajoutez votre première plante.</p><button class="underlined-link" id="continue-shopping">Explorer la collection ↗</button></div>';
  $('#cart-summary').hidden=!count;
  $('#cart-total').textContent=money(cartTotal());
  $('#shipping-message').textContent=cartTotal()>=12000?'Votre livraison est offerte. Une belle attention de la maison.':`Encore ${money(12000-cartTotal())} pour une livraison offerte.`;
  $('#checkout-form-container').hidden=true;
  const success=$('.order-success');if(success)success.remove();
}
function openCart(){previousFocus=document.activeElement;$('#cart-drawer').hidden=false;$('#overlay').hidden=false;document.body.style.overflow='hidden';$('#close-cart').focus();}
function closeCart(){$('#cart-drawer').hidden=true;$('#overlay').hidden=true;document.body.style.overflow='';if(previousFocus)previousFocus.focus();}
$('.cart-toggle').addEventListener('click',openCart);
$('#close-cart').addEventListener('click',closeCart);
$('#overlay').addEventListener('click',closeCart);
$('#cart-items').addEventListener('click',event=>{
  const quantity=event.target.closest('[data-quantity]');
  const remove=event.target.closest('[data-remove]');
  if(quantity){const id=quantity.dataset.quantity;const delta=Number(quantity.dataset.delta);cart[id]=Math.min(99,cart[id]+delta);if(cart[id]<=0)delete cart[id];save();renderCart();const replacement=document.querySelector(`[data-quantity="${id}"][data-delta="${delta}"]`);(replacement||$('#close-cart')).focus();}
  if(remove){delete cart[remove.dataset.remove];save();renderCart();$('#close-cart').focus();}
  if(event.target.closest('#continue-shopping')){closeCart();$('#collection').scrollIntoView({behavior:'smooth'});}
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){if(!$('#cart-drawer').hidden)closeCart();$('.search-panel').hidden=true;$('#search-toggle').setAttribute('aria-expanded','false');$('.mobile-nav').hidden=true;$('.menu-toggle').setAttribute('aria-expanded','false');}
  if(e.key==='Tab'&&!$('#cart-drawer').hidden){const focusable=[...$('#cart-drawer').querySelectorAll('button,input,textarea,a[href]')].filter(el=>el.getClientRects().length&&!el.disabled);const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
});
$('#checkout').addEventListener('click',()=>{$('#checkout-form-container').hidden=false;$('#checkout-form-container').scrollIntoView({behavior:'smooth'});$('#checkout-form input').focus({preventScroll:true});});
$('#checkout-form').addEventListener('submit',event=>{
  event.preventDefault();
  const data=new FormData(event.target);
  const lines=products.filter(p=>cart[p.id]).map(p=>`${cart[p.id]} × ${p.name} — ${money(p.price*cart[p.id])}`);
  const summary=`MAISON FLORA — RÉCAPITULATIF DE DÉMONSTRATION\n\n${lines.join('\n')}\n\nSous-total : ${money(cartTotal())}\nLivraison : ${cartTotal()>=12000?'offerte':'frais à confirmer selon la wilaya'}\n\nNom : ${data.get('name')}\nTéléphone : ${data.get('phone')}\nAdresse : ${data.get('address')}\n\nAucune commande transmise. Boutique de démonstration. Prix indicatifs.`;
  const blob=new Blob([summary],{type:'text/plain;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');link.href=url;link.download='maison-flora-recapitulatif.txt';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  toast('Récapitulatif téléchargé. Aucune commande n’a été transmise.');
});
$('#newsletter-form').addEventListener('submit',event=>{event.preventDefault();$('#newsletter-status').textContent='Merci de votre intérêt ! Cette démo ne transmet ni ne conserve votre adresse e-mail.';$('#newsletter-status').style.color='var(--green)';$('#email').value='';toast('Merci ! Les lettres du jardin arrivent bientôt.');});
$('#delivery-info').addEventListener('click',()=>$('#info-dialog').showModal());
$('#close-info').addEventListener('click',()=>$('#info-dialog').close());
$('#info-dialog').addEventListener('click',e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close();}});
$('#year').textContent=new Date().getFullYear();
renderProducts();renderCart();
