import { ORPCError } from '@orpc/client';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, Globe2, MapPin, Menu, MessageCircle, Minus, Plus, Search, ShoppingBag, X } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, Route, Switch, useLocation, useSearch } from 'wouter';
import { categories, categoryName, catalogUrl, image, matches, money, productUrl, type Product } from '../lib/catalogue';

import { useCatalogue, useCreateOrder } from '../queries/shop';
import { shopAddress, shopPhone, mapUrl, whatsapp } from '../../shared/shop';
import Tracking, { trackingUrl, rememberOrder } from './tracking';
import Admin from './admin';

const Products = createContext<Product[]>([]);
const contact = 'Bonjour SALIMA SHOP ! Je voudrais des renseignements sur vos articles.';
type Line = { id: string; option: string; qty: number };
type Panel = 'cart' | 'search' | 'menu' | null;
function Star({className = ''}: {className?: string}) { return <svg className={className} width="19" height="19" viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M32 2l4.9 20.2L54 10 42 27.1 62 32l-20 4.9L54 54 36.9 42 32 62l-4.9-20L10 54l12-17.1L2 32l20-4.9L10 10l17.1 12.2z"/></svg>; }
const brand = <><Star/><span>SALIMA<span className="brand-second"> SHOP</span></span></>;

export default function Index() {
  const [location, navigate] = useLocation();
  const store = useCatalogue();
  const products = store.data ?? [];
  const fresh = products.filter(p => p.fresh);
  const search = useSearch();
  const [panel, setPanel] = useState<Panel>(null);
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState<Line[]>(() => {
    try { const stored: Line[] = JSON.parse(localStorage.getItem('salima-cart-v1') ?? '[]'); return stored.filter(line => typeof line.id === 'string' && typeof line.option === 'string' && Number.isInteger(line.qty) && line.qty > 0); } catch { return []; }
  });
  const orderRequest = useCreateOrder(order => {rememberOrder(order.token);setCart([]);});
  useEffect(() => { try {localStorage.setItem('salima-cart-v1', JSON.stringify(cart));} catch {/* preview storage can be blocked */} },[cart]);
  useEffect(() => { setPanel(null); window.scrollTo(0, 0); }, [location, search]);
  const count = cart.reduce((sum, l) => sum + l.qty, 0);
  function add(p: Product, option: string, qty: number) {
    setCart(prev => prev.some(l => l.id === p.id && l.option === option) ? prev.map(l => l.id === p.id && l.option === option ? {...l, qty:l.qty+qty} : l) : [...prev, {id:p.id, option, qty}]);
    orderRequest.reset();
    setPanel('cart');
  }
  function change(line: Line, delta: number) { setCart(prev => prev.map(l => l.id === line.id && l.option === line.option ? {...l, qty:l.qty + delta} : l).filter(l => l.qty > 0)); }
  function submitSearch() { setPanel(null); navigate(query.trim() ? `/catalogue?q=${encodeURIComponent(query.trim())}` : '/catalogue'); }
  return <Products.Provider value={products}>
    <div className="announcement"><Star/> MODE, TISSUS & MAISON <Star/></div>
    <header className="header">
      <div className="shell header-inner">
        <Link href="/" className="brand" aria-label="SALIMA SHOP, accueil">{brand}</Link>
        <nav className="main-nav" aria-label="Navigation principale">
          <Link className={location === '/' ? 'current' : ''} href="/">Accueil</Link>
          <Link className={location === '/catalogue' && !search ? 'current' : ''} href="/catalogue">La boutique</Link>
          <Link href={catalogUrl('tissus')}>Tissus</Link>
          <Link href={catalogUrl('accessoires')}>Accessoires</Link>
          <Link href={catalogUrl('maison')}>Maison</Link>
          <Link href="/suivi">Suivi</Link>
        </nav>
        <div className="actions">
          <span className="language"><Globe2 size={15}/> FR</span>
          <button className="icon-button" aria-label="Rechercher" onClick={() => setPanel('search')}><Search size={20}/></button>
          <button className="icon-button cart-icon" aria-label={`Panier, ${count} article${count === 1 ? '' : 's'}`} onClick={() => {orderRequest.reset();setPanel('cart');}}><ShoppingBag size={20}/><span>{count}</span></button>
          <button className="icon-button mobile-menu" aria-label="Ouvrir le menu" onClick={() => setPanel('menu')}><Menu size={22}/></button>
        </div>
      </div>
    </header>
    <Switch>
      <Route path="/admin" component={Admin}/>
      <Route path="/suivi" component={Tracking}/>
      <Route path="/">{<Home loading={store.isPending} failed={store.isError}/>}</Route>
      <Route path="/catalogue">{store.isPending ? <StoreNotice/> : store.isError ? <StoreNotice failed/> : <Catalogue/>}</Route>
      <Route path="/produit/:id">{({id}) => { const p = products.find(p => p.id === id); return p ? <ProductPage key={p.id} p={p} add={add}/> : store.isPending ? <StoreNotice/> : store.isError ? <StoreNotice failed/> : <NotFound/>; }}</Route>
      <Route><NotFound/></Route>
    </Switch>
    <Footer/>
    {panel && <Drawer key={panel} title={panel === 'cart' ? `Votre panier (${count})` : panel === 'search' ? 'Rechercher' : 'Menu'} close={() => {if(panel!=='cart'||!orderRequest.isPending)setPanel(null);}} locked={panel==='cart'&&orderRequest.isPending}>
      {panel === 'cart' && <Cart lines={cart} change={change} create={orderRequest} close={() => setPanel(null)}/>}
      {panel === 'search' && <div className="drawer-content">
        <form className="search-form" onSubmit={e => {e.preventDefault();submitSearch();}}><Search size={20}/><input data-autofocus value={query} onChange={e => setQuery(e.target.value)} aria-label="Chercher un article" placeholder="Un pagne, une montre…"/><button className="icon-button" aria-label="Lancer la recherche"><ArrowRight size={20}/></button></form>
        <p className="eyebrow drawer-label">{query.trim() ? 'Résultats' : 'À découvrir'}</p>
        {(query.trim() ? products.filter(p => matches(p,query)) : fresh).slice(0,5).map(p => <Link key={p.id} href={productUrl(p)} onClick={() => setPanel(null)} className="drawer-product"><img src={image(p)} alt=""/><span><strong>{p.name}</strong><small>{money(p.price)}</small></span><ChevronRight size={16}/></Link>)}
        {query.trim() && !products.some(p => matches(p,query)) && <p>Aucun article ne correspond à votre recherche.</p>}
      </div>}
      {panel === 'menu' && <nav className="drawer-content menu-links" aria-label="Catégories">{[['','Toute la boutique'],...categories].map(([id,label]) => <Link key={id} href={catalogUrl(id)} onClick={() => setPanel(null)}>{label}<ArrowUpRight size={17}/></Link>)}<Link href="/suivi" onClick={() => setPanel(null)}>Suivre une commande<ArrowUpRight size={17}/></Link></nav>}
    </Drawer>}
  </Products.Provider>;
}

const slides = [
  {image:'/images/editorial.webp',tag:'LA SÉLECTION SALIMA', title:<>L’élégance<br/>au quotidien.</>, description:'Des tissus de caractère, des bijoux qui brillent et de belles pièces pour la maison.', href:'/catalogue',cta:'Explorer la boutique',featured:'boubou-solaire'},
  {image:'/images/wax.webp',tag:'L’UNIVERS TISSUS',title:<>Des motifs<br/>qui se remarquent.</>,description:'Pagnes wax, bazins et dentelles pour imaginer votre prochaine tenue.',href:catalogUrl('tissus'),cta:'Découvrir les tissus',featured:'pagne-soleil'},
  {image:'/images/rideaux.webp',tag:'L’UNIVERS MAISON',title:<>Une maison<br/>plus douce.</>,description:'Des rideaux et du linge de lit dans des tons faciles à vivre.',href:catalogUrl('maison'),cta:'Découvrir la maison',featured:'rideaux-sable'},
];
function Home({loading,failed}:{loading:boolean;failed:boolean}) {
  const products = useContext(Products);
  const fresh = products.filter(p => p.fresh);
  const best = products.filter(p => p.best);
  const [active,setActive] = useState(0);
  const s = slides[active];
  const featured = products.find(p => p.id === s.featured);
  return <main>
    <section className="masthead" aria-label="La mode en couleurs">
      <div className="shell mast-inner"><div className="mast-kicker"><span>ÉDITION 01</span><span>LA BOUTIQUE • MODE & MAISON</span></div><h1>LA MODE EN <em>COULEURS</em></h1></div>
    </section>
    <div className="ribbon" aria-hidden="true"><div>{Array.from({length:7},(_,i) => <span key={i}><Star/>{['L’ÉLÉGANCE AU QUOTIDIEN','DES TISSUS DE CARACTÈRE','MODE & MAISON'][i%3]}</span>)}</div></div>
    <section className={`hero hero-${active}`} aria-label="Sélection du moment">
      <img className="hero-img" src={s.image} alt="" fetchPriority="high" key={s.image}/>
      <div className="hero-shade"/>
      <div className="shell hero-inner">
        <div className="hero-copy" key={s.tag}><div className="hero-tag"><span/>{s.tag}</div><h2>{s.title}</h2><p>{s.description}</p><Link href={s.href} className="pill hero-cta">{s.cta}<ArrowUpRight size={17}/></Link></div>
        {featured && <Link href={productUrl(featured)} className="hero-feature"><img src={image(featured)} alt=""/><span><small>À DÉCOUVRIR</small><strong>{featured.name}</strong></span><ArrowUpRight className="feature-arrow" size={17}/></Link>}
        <div className="slide-control" aria-label="Diapositives">{slides.map((slide,i) => <button key={slide.tag} className={active === i ? 'active' : ''} aria-label={slide.tag} aria-pressed={active === i} onClick={() => setActive(i)}><i/></button>)}</div>
      </div>
    </section>
    <nav className="category-bar" aria-label="Catégories"><div className="shell category-inner"><span className="category-lead"><Star/> LES UNIVERS</span>{categories.map(([id,name]) => <Link key={id} href={catalogUrl(id)}>{name}</Link>)}</div></nav>
    <div className="shell home-sections">
      {loading || failed ? <StoreNotice failed={failed} inline/> : null}
      {fresh.length > 0 && <section className="merch-section"><SectionHead number="01" label="LES DERNIÈRES PIÈCES" title="Nouveautés" href={catalogUrl('nouveautes')}/><div className="arrivals">{fresh.map(p => <Link href={productUrl(p)} key={p.id} className="arrival"><img src={image(p)} alt="" loading="lazy"/><div><small>{categoryName(p.category)}</small><strong>{p.name}</strong><b>{money(p.price)}</b></div><span className="arrival-arrow"><ArrowUpRight size={17}/></span></Link>)}</div></section>}
      {best.length > 0 && <section className="merch-section best-section"><SectionHead number="02" label="LES FAVORIS DE LA BOUTIQUE" title="Meilleures ventes" href={catalogUrl('favoris')}/><div className="product-grid">{best.map(p => <ProductCard key={p.id} p={p}/>)}</div></section>}
      <section className="house-strip"><div><div className="eyebrow"><Star/> L’UNIVERS MAISON</div><h2>Du beau pour chez vous.</h2><Link className="pill dark-pill" href={catalogUrl('maison')}>Explorer la maison <ArrowUpRight size={17}/></Link></div><img src="/images/draps.webp" alt="Parure de draps beige et crème" loading="lazy"/></section>
    </div>
  </main>;
}
function SectionHead({number,label,title,href}: {number:string;label:string;title:string;href:string}) { return <div className="section-head"><div><div className="eyebrow section-label"><span>{number} /</span> {label}</div><h2>{title}</h2></div><Link href={href} className="pill outline-pill">Tout voir <ArrowUpRight size={16}/></Link></div>; }
function ProductCard({p}: {p:Product}) { return <Link className="product-card" href={productUrl(p)}>
  <div className="card-photo"><img src={image(p)} alt="" loading="lazy"/>{p.best && <span className="card-tag">BEST-SELLER</span>}{p.fresh && <span className="card-tag">NOUVEAUTÉ</span>}<span className="card-arrow"><ArrowUpRight size={19}/></span></div>
  <div className="card-info"><small>{categoryName(p.category)}</small><h3>{p.name}</h3><b>{money(p.price)}</b></div>
</Link>; }
const groups: Record<string, {label: string; test: (p:Product) => boolean}> = {
  tissus:{label:'Tissus',test:p=>['pagnes','dentelles','bazin'].includes(p.category)},accessoires:{label:'Accessoires',test:p=>['bijoux','montres'].includes(p.category)},maison:{label:'Maison',test:p=>['rideaux','draps'].includes(p.category)},nouveautes:{label:'Nouveautés',test:p=>!!p.fresh},favoris:{label:'Meilleures ventes',test:p=>!!p.best},
};
function Catalogue() {
  const products = useContext(Products);
  const search = useSearch();
  const [,navigate] = useLocation();
  const params = new URLSearchParams(search);
  const collection = params.get('collection') ?? '';
  const q = params.get('q') ?? '';
  const [sort,setSort] = useState('featured');
  const list = products.filter(p => (!collection || (groups[collection] ? groups[collection].test(p) : p.category === collection)) && (!q || matches(p,q)));
  if(sort !== 'featured') list.sort((a,b)=>sort === 'price-up' ? a.price-b.price : b.price-a.price);
  function filter(id: string) { const url = new URLSearchParams(search); if(id) url.set('collection',id); else url.delete('collection'); navigate(`/catalogue${url.size ? `?${url}` : ''}`); }
  return <main className="shell subpage catalogue">
    <div className="breadcrumb"><Link href="/">Accueil</Link><ChevronRight size={13}/> La boutique</div>
    <div className="eyebrow section-label"><Star/> LE CATALOGUE</div><h1>{q ? 'Résultats de recherche' : groups[collection]?.label ?? (categoryName(collection) || 'La boutique')}</h1>
    <p className="subcopy">{q ? `Recherche : « ${q} »` : 'Mode femme, tissus, accessoires et linge de maison.'}</p>
    <div className="filter-row">{[['','Tout'],...categories].map(([id,name]) => <button key={id} className={`filter ${collection === id ? 'selected' : ''}`} aria-pressed={collection === id} onClick={() => filter(id)}>{name}</button>)}</div>
    <div className="results-row"><span>{list.length} article{list.length === 1 ? '' : 's'}</span><label>Trier par <select value={sort} onChange={e => setSort(e.target.value)}><option value="featured">Sélection</option><option value="price-up">Prix croissant</option><option value="price-down">Prix décroissant</option></select></label></div>
    {list.length ? <div className="product-grid">{list.map(p => <ProductCard key={p.id} p={p}/>)}</div> : <div className="empty-state"><p>Aucun article ne correspond à cette sélection.</p><Link href="/catalogue" className="pill outline-pill">Voir tout le catalogue <ArrowRight size={17}/></Link></div>}
  </main>;
}
function ProductPage({p,add}: {p:Product;add:(p:Product,option:string,qty:number)=>void}) {
  const products = useContext(Products);
  const [option,setOption] = useState(p.options.length === 1 ? p.options[0] : '');
  const [qty,setQty] = useState(1);
  const [error,setError] = useState(false);
  const related = products.filter(next => next.id !== p.id).sort((a,b) => Number(b.category === p.category)-Number(a.category === p.category)).slice(0,4);
  return <main className="shell subpage product-page">
    <div className="breadcrumb"><Link href="/">Accueil</Link><ChevronRight size={13}/><Link href="/catalogue">La boutique</Link><ChevronRight size={13}/><Link href={catalogUrl(p.category)}>{categoryName(p.category)}</Link></div>
    <div className="product-layout"><div className="detail-photo"><img src={image(p)} alt={p.name}/></div><div className="product-description">
      <div className="eyebrow section-label"><Star/> {categoryName(p.category)}</div><h1>{p.name}</h1><div className="detail-price">{money(p.price)}</div><p>{p.description}</p>
      <div className="color"><strong>Couleur :</strong> {p.color}</div>
      <div className="variants" role="group" aria-label={p.optionLabel ?? 'Format'}><strong>{p.optionLabel ?? 'Format'}</strong><div>{p.options.map(value => <button key={value} className={`filter ${option === value ? 'selected' : ''}`} aria-pressed={option === value} onClick={() => {setOption(value);setError(false);}}>{value}</button>)}</div></div>
      {error && <p className="field-error" role="alert">Choisissez une option avant d’ajouter l’article.</p>}
      {p.available ? <div className="purchase"><Qty value={qty} up={() => setQty(qty+1)} down={() => setQty(Math.max(1,qty-1))} atMin={qty === 1}/><button className="pill dark-pill" onClick={() => option ? add(p,option,qty) : setError(true)}><ShoppingBag size={18}/> Ajouter au panier</button></div> : <p className="stock-notice">Rupture de stock</p>}
      <div className="detail-note"><MessageCircle size={18}/> Enregistrez votre commande puis contactez la boutique sur WhatsApp.</div>{p.demo && <p className="demo-note">Article de démonstration · Prix indicatif</p>}
    </div></div>
    <section className="related"><SectionHead number="+" label="À DÉCOUVRIR AUSSI" title="Vous aimerez aussi" href="/catalogue"/><div className="product-grid">{related.map(p => <ProductCard key={p.id} p={p}/>)}</div></section>
  </main>;
}
function Qty({value,up,down,atMin,disabled}: {value:number;up:()=>void;down:()=>void;atMin?:boolean;disabled?:boolean}) { return <div className="qty"><button aria-label="Diminuer la quantité" disabled={atMin||disabled} onClick={down}><Minus size={15}/></button><span>{value}</span><button aria-label="Augmenter la quantité" disabled={disabled} onClick={up}><Plus size={15}/></button></div>; }
function Drawer({title,close,children,locked}: {title:string;close:()=>void;children:ReactNode;locked?:boolean}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dlg = ref.current!;
    dlg.showModal();
    const focus = dlg.querySelector<HTMLElement>('[data-autofocus]');
    focus?.focus();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { dlg.close();document.body.style.overflow = old; };
  },[]);
  return <dialog className="drawer" ref={ref} onCancel={e => {e.preventDefault();close();}} onClick={e => {if(e.target === e.currentTarget) close();}} aria-labelledby="drawer-heading"><div className="drawer-inner"><div className="drawer-head"><h2 id="drawer-heading">{title}</h2><button className="icon-button" aria-label="Fermer" disabled={locked} onClick={close}><X size={22}/></button></div>{children}</div></dialog>;
}
function Cart({lines,change,create,close}: {lines:Line[];change:(line:Line,delta:number)=>void;create:ReturnType<typeof useCreateOrder>;close:()=>void}) {
  const products = useContext(Products);
  const [copyState,setCopyState] = useState<'idle'|'copied'|'failed'>('idle');
  const items = lines.map(line => ({line, product:products.find(p=>p.id===line.id)}));
  const total = items.reduce((sum,{line,product}) => sum + line.qty*(product?.price ?? 0),0);
  const unavailable = items.some(({line,product})=>!product?.available || !product.options.includes(line.option));
  const saved = create.data;
  function save() { create.mutate({lines}); }
  if (saved) {
    const url = trackingUrl(saved.token);
    const message = [`Bonjour SALIMA SHOP ! Ma demande de commande : ${saved.reference}`,'',...saved.lines.map(line=>`• ${line.quantity} × ${line.name} (${line.option}) — ${money(line.unitPrice*line.quantity)}`),'',`Sous-total : ${money(saved.total)}`,'Pouvez-vous confirmer la disponibilité et le retrait ou la livraison ?'].join('\n');
    return <div className="drawer-content cart-saved"><div className="success-mark"><Check size={24}/></div><h3>Demande enregistrée</h3><p>Référence <strong>{saved.reference}</strong>. La boutique doit encore confirmer votre commande.</p><a className="pill whatsapp" href={whatsapp(message)} target="_blank" rel="noreferrer"><MessageCircle size={19}/> Envoyer à SALIMA SHOP sur WhatsApp</a><Link className="pill outline-pill" href={url} onClick={close}>Voir le suivi <ArrowUpRight size={16}/></Link><button className="copy-button" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(url,window.location.origin).href);setCopyState('copied');}catch{setCopyState('failed');}}}>{copyState==='copied' ? 'Lien de suivi copié' : 'Copier le lien de suivi'}</button>{copyState==='failed' && <input readOnly aria-label="Lien de suivi" value={new URL(url,window.location.origin).href}/>}</div>;
  }
  if(!items.length) return <div className="empty-state drawer-empty"><ShoppingBag size={39} strokeWidth={1.35}/><h3>Votre panier est vide</h3><p>Les articles ajoutés s’afficheront ici.</p><Link href="/catalogue" onClick={close} className="pill dark-pill">Découvrir la boutique <ArrowRight size={17}/></Link></div>;
  return <><div className="drawer-content cart-list">{items.map(({line,product}) => <article key={`${line.id}-${line.option}`} className="cart-line">{product ? <Link href={productUrl(product)} onClick={close}><img src={image(product)} alt=""/></Link> : <div className="cart-missing"><ShoppingBag size={20}/></div>}<div className="line-info">{product ? <Link href={productUrl(product)} onClick={close}><strong>{product.name}</strong></Link> : <strong>Article indisponible</strong>}<small>{line.option}</small>{product && <b>{money(product.price*line.qty)}</b>}{(!product?.available || !product.options.includes(line.option)) && <small className="warning-text">À retirer du panier</small>}<Qty value={line.qty} disabled={create.isPending} down={() => change(line,-1)} up={() => change(line,1)}/></div><button className="icon-button" aria-label={`Retirer ${product?.name ?? 'l’article'} (${line.option})`} disabled={create.isPending} onClick={() => change(line,-line.qty)}><X size={17}/></button></article>)}</div>
  <div className="cart-bottom"><div className="subtotal"><strong>Sous-total</strong><strong>{money(total)}</strong></div><p>Enregistrez votre demande pour obtenir un lien de suivi. Aucun paiement n’est prélevé.</p>{create.isError && <p className="warning-text" role="alert">{create.error instanceof ORPCError && (create.error.code === 'CONFLICT' || create.error.code === 'TOO_MANY_REQUESTS') ? create.error.message : 'Impossible d’enregistrer la demande. Vérifiez les articles et réessayez.'}</p>}<button className="pill dark-pill order-submit" disabled={create.isPending || unavailable} onClick={save}><ShoppingBag size={18}/> {create.isPending ? 'Enregistrement…' : 'Enregistrer ma demande'}</button></div></>;
}
function StoreNotice({failed,inline}:{failed?:boolean;inline?:boolean}) { const Tag=inline?'div':'main';return <Tag className={`${inline?'':'shell subpage '}empty-state`} role={failed?'alert':'status'}>{failed?'Le catalogue est momentanément indisponible. Réessayez dans un instant.':'Chargement du catalogue…'}</Tag>; }
function Footer() { return <footer className="footer"><div className="shell footer-inner"><div><Link href="/" className="brand" aria-label="SALIMA SHOP, accueil">{brand}</Link><p>Mode femme, tissus et linge de maison.</p><div className="footer-contact"><a href={mapUrl} target="_blank" rel="noreferrer"><MapPin size={16}/> {shopAddress}</a><a href={whatsapp(contact)} target="_blank" rel="noreferrer"><MessageCircle size={16}/> {shopPhone}</a></div></div><div className="footer-nav"><Link href="/catalogue">La boutique</Link><Link href="/suivi">Suivre une commande</Link><Link href="/admin">Espace gestion</Link></div><button className="backtop" onClick={() => window.scrollTo({top:0,behavior:'smooth'})}>Haut de page <ArrowDown size={16}/></button></div><div className="shell footer-bottom"><span>© {new Date().getFullYear()} SALIMA SHOP</span><span>{shopAddress} · Prix en FCFA</span></div></footer>; }
function NotFound() { return <main className="shell subpage empty-state"><h1>Page introuvable</h1><Link className="pill dark-pill" href="/"><ArrowLeft size={17}/> Retour à l’accueil</Link></main>; }
