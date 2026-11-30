import { ORPCError } from '@orpc/client';
import { ArrowDownRight, ArrowLeft, ArrowRight, ChevronRight, CircleAlert, ClipboardList, LayoutDashboard, LockKeyhole, LogOut, Package, Plus, Search, TrendingUp, UploadCloud } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { authClient, saveEmailToken } from '../lib/auth';
import { categories, categoryName, image, money, type Category } from '../lib/catalogue';
import { useInventory, useInventoryActions, useOrders, useOrderUpdate, useProductPhoto, useSummary } from '../queries/shop';
import { shopDate, statuses, statusLabels, statusNext, type OrderStatus } from '../../shared/shop';

type Tab = 'overview' | 'inventory' | 'orders' | 'security';
type Entry = NonNullable<ReturnType<typeof useInventory>['data']>[number];
const linkHome = <Link href="/" className="text-with-icon"><ArrowLeft size={16}/> Retour à la boutique</Link>;
export default function Admin() {
  const session = authClient.useSession();
  const cache = useQueryClient();
  if (session.isPending) return <main className="shell subpage empty-state" role="status">Vérification de la connexion…</main>;
  if (!session.data) return <Login/>;
  if (session.data.user.role!=='admin') return <main className="shell subpage empty-state"><LockKeyhole size={32}/><h1>Accès réservé</h1><p>Ce compte n’a pas accès à la gestion de SALIMA SHOP.</p><button className="pill outline-pill" onClick={()=>authClient.signOut()}>Se déconnecter</button>{linkHome}</main>;
  return <Dashboard name={session.data.user.name} signOut={async()=>{await authClient.signOut(); cache.clear();}}/>;
}
function Login(){
  const [email,setEmail] = useState('');
  const [password,setPassword] = useState('');
  const [pending,setPending] = useState<'email'|'google'|null>(null);
  const [error,setError] = useState('');
  async function signIn(e:FormEvent){e.preventDefault();setPending('email');setError('');try{const result=await authClient.signIn.email({email:email.trim(),password},{onSuccess:({response})=>saveEmailToken(response.headers.get('set-auth-token'))});if(result.error)setError('Connexion impossible. Vérifiez l’adresse et le mot de passe, puis réessayez.');}catch{setError('Connexion momentanément indisponible.');}finally{setPending(null);}}
  async function google(){setPending('google');setError('');try{const result=await authClient.managedAuth.signIn({provider:'google'});if(result.error && result.error.code!=='POPUP_CLOSED')setError('Connexion Google indisponible pour ce compte. Essayez par e-mail.');}catch{setError('Connexion Google momentanément indisponible.');}finally{setPending(null);}}
  return <main className="shell subpage admin-login"><div className="breadcrumb">{linkHome}</div><div className="track-layout"><div><div className="eyebrow section-label"><LockKeyhole size={16}/> ACCÈS PRIVÉ</div><h1>Espace<br/>gestion</h1><p className="subcopy">Gérez vos articles, votre stock et les commandes de SALIMA SHOP.</p></div><div className="track-card"><h2>Connexion administrateur</h2><p>Réservée à la gérante de la boutique.</p><form className="track-form" onSubmit={signIn}><label htmlFor="admin-email">Adresse e-mail</label><input id="admin-email" type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/><label htmlFor="admin-pass">Mot de passe</label><input id="admin-pass" type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/>{error && <p role="alert" className="warning-text">{error}</p>}<button className="pill dark-pill" disabled={!!pending}>{pending==='email'?'Connexion…':'Se connecter'} <ArrowRight size={17}/></button></form><button className="pill outline-pill login-google" disabled={!!pending} onClick={google}>{pending==='google'?'Connexion Google…':'Continuer avec Google'}</button></div></div></main>;
}
function Dashboard({name,signOut}:{name:string;signOut:()=>Promise<void>}) {
  const [tab,setTab] = useState<Tab>('overview');
  const [editor,setEditor] = useState<Entry | 'new' | null>(null);
  const [filter,setFilter] = useState('');
  const [stockFilter,setStockFilter] = useState('any');
  const [flash,setFlash] = useState('');
  const [loggingOut,setLoggingOut] = useState(false);
  const inventory = useInventory();
  const summary = useSummary();
  const {publish} = useInventoryActions();
  const all = inventory.data ?? [];
  const low = all.filter(p=>p.stock>0 && p.stock<=5).length;
  const out = all.filter(p=>p.stock===0).length;
  const filtered = all.filter(p=>p.name.toLocaleLowerCase('fr').includes(filter.trim().toLocaleLowerCase('fr')) && (stockFilter==='any' || stockFilter==='low' && p.stock<=5 || stockFilter==='drafts' && !p.published || stockFilter==='published' && p.published));
  const tabs = [{id:'overview',label:'Vue d’ensemble',icon:LayoutDashboard},{id:'inventory',label:'Articles et stock',icon:Package},{id:'orders',label:'Commandes',icon:ClipboardList},{id:'security',label:'Sécurité',icon:LockKeyhole}] as const;
  function switchTo(next:Tab){setTab(next);setEditor(null);setFlash('');publish.reset();}
  return <main className="shell subpage admin-desk">
    <div className="breadcrumb"><Link href="/">Accueil</Link><ChevronRight size={13}/> Espace gestion</div>
    <div className="admin-top"><div><div className="eyebrow section-label"><LayoutDashboard size={16}/> ADMINISTRATION</div><h1>Votre boutique</h1><p className="subcopy">Connectée : {name}</p></div><button className="pill outline-pill" disabled={loggingOut} onClick={async()=>{setLoggingOut(true);try{await signOut();}finally{setLoggingOut(false);}}}><LogOut size={16}/> Se déconnecter</button></div>
    <nav className="admin-tabs" aria-label="Sections de gestion">{tabs.map(({id,label,icon:Icon})=><button className={tab===id?'selected':''} aria-current={tab===id?'page':undefined} key={id} onClick={()=>switchTo(id)}><Icon size={17}/>{label}</button>)}</nav>
    {tab==='overview' && <>
      <div className="admin-metrics"><button onClick={()=>{switchTo('inventory');setStockFilter('published');}}><span>Articles publiés</span><strong>{inventory.data ? all.filter(p=>p.published).length:'—'}</strong><ArrowDownRight size={17}/></button><button onClick={()=>{switchTo('inventory');setStockFilter('low');}}><span>Alertes de stock</span><strong>{inventory.data ? low+out:'—'}</strong><small>{inventory.data ? `${out} en rupture · ${low} avec 5 unités ou moins`:''}</small><ArrowDownRight size={17}/></button><button onClick={()=>switchTo('orders')}><span>Demandes à confirmer</span><strong>{summary.data?.pending ?? '—'}</strong><ArrowDownRight size={17}/></button></div>
      {(summary.isError || inventory.isError) && <p role="alert" className="warning-text">Les données de gestion n’ont pas pu être chargées.</p>}
      <section className="admin-box"><div className="admin-box-head"><div><div className="eyebrow section-label"><TrendingUp size={16}/> CLASSEMENT</div><h2>Articles les plus commandés</h2><p>Quantités des commandes confirmées, hors annulations.</p></div></div>{summary.isPending ? <p role="status">Chargement…</p> : summary.data?.ranked.length ? <ol className="rank-list">{summary.data.ranked.map((p,i)=><li key={p.id}><span>{String(i+1).padStart(2,'0')}</span><img alt="" src={image(p)}/><strong>{p.name}</strong><span>{p.sold} unité{p.sold>1?'s':''}</span></li>)}</ol>:!summary.isError && <p>Aucune commande confirmée pour le moment.</p>}</section>
    </>}
    {tab==='inventory' && (editor ? <Editor entry={editor==='new'?null:editor} close={()=>setEditor(null)} done={(message)=>{setEditor(null);setFlash(message);}}/> : <section className="admin-box"><div className="admin-box-head"><div><h2>Articles et stock</h2><p>Les brouillons ne sont pas visibles sur la boutique.</p></div><button className="pill dark-pill" onClick={()=>{setEditor('new');setFlash('');}}><Plus size={17}/> Ajouter un article</button></div>
      <div className="admin-filters"><label className="admin-search"><Search size={18}/><input aria-label="Rechercher dans le stock" placeholder="Rechercher un article" value={filter} onChange={e=>setFilter(e.target.value)}/></label><select aria-label="Filtrer le stock" value={stockFilter} onChange={e=>setStockFilter(e.target.value)}><option value="any">Tous les articles</option><option value="published">Publiés</option><option value="drafts">Brouillons</option><option value="low">Stocks faibles et ruptures</option></select></div>
      {flash && <p className="flash-note" role="status">{flash}</p>}{publish.isError && <p role="alert" className="warning-text">Le changement de visibilité a échoué. Réessayez.</p>}
      {inventory.isPending ? <p role="status">Chargement du stock…</p>:inventory.isError ? <p role="alert" className="warning-text">Impossible de charger le stock.</p>:!filtered.length ? <p>Aucun article ne correspond.</p> : <div className="inventory-wrap"><table className="inventory-table"><thead><tr><th>Article</th><th>Prix</th><th>Stock</th><th>Visibilité</th><th>Actions</th></tr></thead><tbody>{filtered.map(p=><tr key={p.id}><td><div className="inventory-name"><img alt="" src={image(p)}/><span><strong>{p.name}</strong><small>{categoryName(p.category)}{p.demo?' · Exemple':''}</small></span></div></td><td>{money(p.price)}</td><td><span className={`status-badge ${p.stock===0?'status-cancelled':p.stock<=5?'status-received':'status-confirmed'}`}>{p.stock}</span></td><td>{p.published?'Publié':'Brouillon'}</td><td><div className="inventory-actions"><button onClick={()=>{setEditor(p);setFlash('');}}>Modifier</button><button disabled={publish.isPending} onClick={()=>{setFlash('');publish.mutate({id:p.id,published:!p.published},{onSuccess:()=>setFlash(p.published?'Article remis en brouillon.':'Article publié sur la boutique.')});}}>{p.published?'Dépublier':'Publier'}</button></div></td></tr>)}</tbody></table></div>}
    </section>)}
    {tab==='orders' && <OrderDesk/>}
    {tab==='security' && <AccountSecurity/>}
  </main>;
}

function AccountSecurity() {
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [saved,setSaved] = useState(false);
  async function change(e:FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const currentPassword = String(data.get('current') ?? '');
    const newPassword = String(data.get('new') ?? '');
    setSaved(false);setError('');
    if (newPassword.length < 12 || newPassword.length > 128) {setError('Le nouveau mot de passe doit contenir entre 12 et 128 caractères.');return;}
    if (newPassword === currentPassword) {setError('Choisissez un mot de passe différent de l’actuel.');return;}
    if (newPassword !== data.get('confirm')) {setError('Les deux nouveaux mots de passe ne correspondent pas.');return;}
    setBusy(true);
    try {
      const result = await authClient.changePassword({currentPassword,newPassword,revokeOtherSessions:true}, {onSuccess:({response})=>{const token=response.headers.get('set-auth-token');if(token)saveEmailToken(token);}});
      if (result.error) {
        setError(result.error.code==='INVALID_PASSWORD' ? 'Le mot de passe actuel est incorrect.' : result.error.status===429 ? 'Trop de tentatives. Réessayez dans une minute.' : 'Le changement a échoué. Réessayez ou reconnectez-vous.');
        return;
      }
      form.reset();setSaved(true);
    } catch {setError('Impossible de joindre le service. Réessayez.');}
    finally {setBusy(false);}
  }
  return <section className="admin-box"><div className="eyebrow section-label"><LockKeyhole size={16}/> COMPTE</div><h2>Changer le mot de passe</h2><p>Après le changement, les autres appareils seront déconnectés.</p>
    <form className="track-form account-password" onSubmit={change} onInput={()=>{setError('');setSaved(false);}}>
      <label htmlFor="password-current">Mot de passe actuel</label><input id="password-current" name="current" type="password" autoComplete="current-password" required disabled={busy}/>
      <label htmlFor="password-new">Nouveau mot de passe</label><input id="password-new" name="new" type="password" autoComplete="new-password" minLength={12} maxLength={128} aria-describedby="password-rule" required disabled={busy}/>
      <p id="password-rule">De 12 à 128 caractères. Une phrase de passe de quatre mots convient.</p>
      <label htmlFor="password-confirm">Confirmer le nouveau mot de passe</label><input id="password-confirm" name="confirm" type="password" autoComplete="new-password" maxLength={128} required disabled={busy}/>
      {error && <p className="warning-text" role="alert">{error}</p>}{saved && <p className="flash-note" role="status">Mot de passe modifié. Les autres sessions ont été fermées.</p>}
      <button className="pill dark-pill" disabled={busy}>{busy?'Enregistrement…':'Changer le mot de passe'} <ArrowRight size={17}/></button>
    </form>
  </section>;
}

function Editor({entry,close,done}:{entry:Entry|null;close:()=>void;done:(message:string)=>void}){
  const [name,setName] = useState(entry?.name ?? '');
  const [category,setCategory] = useState<Category>(entry?.category ?? 'vetements');
  const [description,setDescription] = useState(entry?.description ?? '');
  const [price,setPrice] = useState(entry ? String(entry.price):'');
  const [stock,setStock] = useState(String(entry?.stock ?? 0));
  const [color,setColor] = useState(entry?.color ?? '');
  const [optionLabel,setOptionLabel] = useState(entry?.optionLabel ?? '');
  const [options,setOptions] = useState(entry?.options.join(', ') ?? '');
  const [fresh,setFresh] = useState(entry?.fresh ?? false);
  const [best,setBest] = useState(entry?.best ?? false);
  const [photo,setPhoto] = useState<File|null>(null);
  const [preview,setPreview] = useState<string>(entry?image(entry):'');
  const [error,setError] = useState('');
  const [busy,setBusy] = useState(false);
  const {save} = useInventoryActions();
  const presign = useProductPhoto();
  async function submit(published:boolean){
    setError('');setBusy(true);
    try{
      let imageRef = entry?.image ?? '';
      if(photo){const target=await presign.mutateAsync({type:photo.type as 'image/jpeg'|'image/png'|'image/webp',size:photo.size});const uploaded=await fetch(target.url,{method:'PUT',body:photo,headers:{'Content-Type':photo.type,'x-amz-acl':'public-read'}});if(!uploaded.ok)throw new Error('Envoi de la photo impossible. Réessayez.');imageRef=target.publicUrl;}
      if (!imageRef) throw new Error('Ajoutez une photo pour enregistrer cet article.');
      const choices=[...new Set(options.split(',').map(value=>value.trim()).filter(Boolean))];
      await save.mutateAsync({id:entry?.id,name,category,image:imageRef,price:Number(price),description,stock:Number(stock),expectedStock:entry?.stock,color,options:choices.length?choices:['Taille unique'],optionLabel:optionLabel.trim()||null,fresh,best,published});
      done(published?'Article publié sur la boutique.':'Article enregistré en brouillon.');
    }catch(e){const problem=e as {message?:string;code?:string};setError(e instanceof ORPCError && e.code==='CONFLICT' ? e.message : problem.code==='BAD_REQUEST' || problem.code==='INPUT_VALIDATION_FAILED' ? 'Vérifiez les champs, la description et les variantes.' : problem.code ? 'Impossible d’enregistrer l’article. Réessayez.' : problem.message??'Une erreur est survenue.');}finally{setBusy(false);}
  }
  return <section className="admin-box"><button className="text-with-icon" onClick={close}><ArrowLeft size={16}/> Retour aux articles</button><div className="admin-box-head"><div><h2>{entry?'Modifier l’article':'Ajouter un article'}</h2><p>Renseignez le prix, les variantes et le nombre d’unités disponibles.</p></div></div>
    <form className="editor-form" onSubmit={e=>{e.preventDefault();const button=(e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement|null;void submit(button?.value==='publish');}}><div className="editor-photo">{preview?<img src={preview} alt="Aperçu de l’article"/>:<div><UploadCloud size={38}/><span>Photo de l’article</span></div>}<label htmlFor="article-photo">{preview?'Changer la photo':'Choisir une photo'}</label><input id="article-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(!['image/jpeg','image/png','image/webp'].includes(f.type) || f.size>5*1024*1024){setError('Choisissez une photo JPG, PNG ou WebP de 5 Mo maximum.');e.target.value='';return;}setError('');if(preview.startsWith('blob:'))URL.revokeObjectURL(preview);setPhoto(f);setPreview(URL.createObjectURL(f));}}/><small>JPG, PNG ou WebP · 5 Mo maximum</small></div>
    <div className="editor-fields"><label>Nom de l’article<input value={name} required maxLength={90} onChange={e=>setName(e.target.value)}/></label><label>Catégorie<select value={category} onChange={e=>setCategory(e.target.value as Category)}>{categories.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Prix (FCFA)<input type="number" min={1} max={100000000} value={price} required onChange={e=>setPrice(e.target.value)}/></label><label>Stock disponible<input type="number" min={0} max={1000000} value={stock} required onChange={e=>setStock(e.target.value)}/></label><label>Couleur<input value={color} maxLength={80} onChange={e=>setColor(e.target.value)}/></label><label>Nom de la variante<input value={optionLabel} placeholder="Taille, format…" maxLength={50} onChange={e=>setOptionLabel(e.target.value)}/></label><label className="full-field">Options séparées par des virgules<input value={options} placeholder="Ex. : S, M, L" maxLength={700} onChange={e=>setOptions(e.target.value)}/></label><label className="full-field">Description<textarea value={description} required maxLength={2000} onChange={e=>setDescription(e.target.value)}/></label><div className="full-field editor-toggles"><label><input type="checkbox" checked={fresh} onChange={e=>setFresh(e.target.checked)}/> Afficher dans Nouveautés</label><label><input type="checkbox" checked={best} onChange={e=>setBest(e.target.checked)}/> Afficher dans Meilleures ventes</label></div></div>
    {error && <p className="warning-text full-field" role="alert">{error}</p>}<div className="editor-buttons full-field"><button type="submit" value="draft" className="pill outline-pill" disabled={busy}>{busy?'Enregistrement…':'Enregistrer en brouillon'}</button><button type="submit" value="publish" className="pill dark-pill" disabled={busy}>{busy?'Enregistrement…':'Enregistrer et publier'} <ArrowRight size={17}/></button></div></form>
  </section>;
}
function OrderDesk(){
  const [page,setPage] = useState(0);
  const [status,setStatus] = useState<OrderStatus|undefined>();
  const [reference,setReference] = useState('');
  const [entry,setEntry] = useState('');
  const data = useOrders({page,status,reference:reference||undefined},true);
  return <section className="admin-box"><div className="admin-box-head"><div><h2>Commandes</h2><p>Le stock est déduit à la confirmation. Annuler une commande confirmée remet les unités en stock.</p></div></div>
    <div className="admin-filters"><form className="admin-search" onSubmit={e=>{e.preventDefault();setPage(0);setReference(entry.trim());}}><input value={entry} maxLength={24} onChange={e=>setEntry(e.target.value)} aria-label="Référence de commande" placeholder="Référence SS-…"/><button aria-label="Rechercher la référence"><Search size={17}/></button></form><select aria-label="Filtrer les commandes" value={status??''} onChange={e=>{setPage(0);setStatus(e.target.value as OrderStatus || undefined);}}><option value="">Tous les statuts</option>{statuses.map(next=><option key={next} value={next}>{statusLabels[next]}</option>)}</select>{reference&&<button className="pill outline-pill" onClick={()=>{setReference('');setEntry('');setPage(0);}}>Effacer la recherche</button>}</div>
    {data.isPending ? <p role="status">Chargement des commandes…</p> : data.isError ? <p className="warning-text" role="alert">Impossible de charger les commandes.</p> : data.data.rows.length ? <div className="managed-orders">{data.data.rows.map(order=><AdminOrder key={order.id} order={order}/>)}</div>:<p>Aucune commande trouvée.</p>}
    {(page>0 || data.data?.more) && <div className="editor-buttons"><button disabled={page===0 || data.isFetching} className="pill outline-pill" onClick={()=>setPage(page-1)}>Précédent</button><button disabled={!data.data?.more || data.isFetching} className="pill outline-pill" onClick={()=>setPage(page+1)}>Suivant <ArrowRight size={16}/></button></div>}
  </section>;
}
type Order = NonNullable<ReturnType<typeof useOrders>['data']>['rows'][number];
function AdminOrder({order}:{order:Order}){
  const update = useOrderUpdate();
  const [newStatus,setNew] = useState<OrderStatus|''>('');
  const allowed = statusNext[order.status];
  const status = allowed.includes(newStatus as OrderStatus) ? newStatus : '';
  return <article className="admin-order"><div className="admin-order-top"><div><strong>{order.reference}</strong><small>{shopDate(order.createdAt)}</small></div><span className={`status-badge status-${order.status}`}>{statusLabels[order.status]}</span></div><ul>{order.lines.map((line,i)=><li key={i}>{line.quantity} × {line.name} · {line.option}<span>{money(line.quantity*line.unitPrice)}</span></li>)}</ul><div className="admin-order-bottom"><strong>{money(order.total)}</strong>{allowed.length>0&&<form onSubmit={e=>{e.preventDefault();if(status)update.mutate({id:order.id,status},{onSuccess:()=>setNew('')});}}><select aria-label={`Nouveau statut ${order.reference}`} value={status} onChange={e=>setNew(e.target.value as OrderStatus)}><option value="">Changer le statut</option>{allowed.map(next=><option key={next} value={next}>{statusLabels[next]}</option>)}</select><button className="pill dark-pill" disabled={!status || update.isPending}>{update.isPending?'Mise à jour…':'Appliquer'}</button></form>}</div>{update.isError&&<p className="warning-text text-with-icon" role="alert"><CircleAlert size={16}/>{update.error instanceof ORPCError && update.error.code==='CONFLICT'?update.error.message:'Le statut n’a pas pu être mis à jour.'}</p>}</article>;
}
