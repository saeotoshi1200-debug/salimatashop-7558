import { ORPCError } from '@orpc/client';
import { ArrowRight, Check, ChevronRight, Clipboard, MapPin, MessageCircle, PackageCheck, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'wouter';
import { useTrack } from '../queries/shop';
import { mapUrl, shopAddress, shopDate, statusDetails, statusLabels, whatsapp } from '../../shared/shop';

const valid = (value:string) => /^[A-Za-z0-9_-]{32}$/.test(value);
const recentKey = 'salima-last-track';
export function trackingUrl(token:string) { return `/suivi#${token}`; }
export function rememberOrder(token:string) { try{localStorage.setItem(recentKey,token);} catch {/* the supplied link still works */} }
function getRecent() {try{return localStorage.getItem(recentKey) ?? '';}catch{return '';}}
const getToken = () => window.location.hash.slice(1);
export default function Tracking() {
  const [token,setToken] = useState(getToken);
  const [entry,setEntry] = useState('');
  const [invalid,setInvalid] = useState(false);
  const [copy,setCopy] = useState('');
  const query = useTrack(token);
  useEffect(()=>{const update=()=>{setToken(getToken());setCopy('');}; update(); const events = ['hashchange','popstate','pushState','replaceState']; events.forEach(event=>window.addEventListener(event,update));return()=>events.forEach(event=>window.removeEventListener(event,update));},[]);
  function go(value:string){const code = value.trim().split('#').pop() ?? '';if(!valid(code)){setInvalid(true);return;}setInvalid(false);setCopy('');window.location.hash=code;setToken(code);}
  const status = query.data?.status;
  const recent = getRecent();
  return <main className="shell subpage track-page">
    <div className="breadcrumb"><Link href="/">Accueil</Link><ChevronRight size={13}/> Suivi de commande</div>
    <div className="track-layout"><div><div className="eyebrow section-label"><PackageCheck size={16}/> SERVICE CLIENT</div><h1>Suivre ma<br/>commande</h1><p className="subcopy">Consultez le statut de votre demande à l’aide du lien reçu après l’enregistrement du panier.</p><a href={mapUrl} target="_blank" rel="noreferrer" className="text-with-icon"><MapPin size={17}/> {shopAddress}</a></div>
    <div className="track-card">
      {valid(token) && query.isPending && <p role="status">Recherche de votre commande…</p>}
      {valid(token) && query.isError && <div className="warning-text" role="alert">{query.error instanceof ORPCError && query.error.code === 'NOT_FOUND' ? 'Commande introuvable. Vérifiez votre lien de suivi.' : 'Le suivi est momentanément indisponible.'}</div>}
      {query.data && status && <div className="track-result"><div className={`status-badge status-${status}`}>{statusLabels[status]}</div><h2>{query.data.reference}</h2><p>{statusDetails[status]}</p><dl><div><dt>Enregistrée le</dt><dd>{shopDate(query.data.createdAt)}</dd></div><div><dt>Dernière mise à jour</dt><dd>{shopDate(query.data.updatedAt)}</dd></div></dl><a className="pill whatsapp" href={whatsapp(`Bonjour SALIMA SHOP, j’ai une question sur ma commande ${query.data.reference}.`)} target="_blank" rel="noreferrer"><MessageCircle size={19}/> Contacter la boutique</a><div className="track-tools"><button onClick={()=>query.refetch()} disabled={query.isFetching}><RefreshCw size={14}/> {query.isFetching ? 'Actualisation…' : 'Actualiser'}</button><button onClick={async()=>{try{await navigator.clipboard.writeText(new URL(trackingUrl(token),window.location.origin).href);setCopy('ok');}catch{setCopy('fail');}}}>{copy==='ok'?<><Check size={14}/> Lien copié</>:<><Clipboard size={14}/> Copier mon lien</>}</button></div>{copy==='fail' && <input readOnly aria-label="Lien de suivi" value={new URL(trackingUrl(token),window.location.origin).href}/>}</div>}
      <form className="track-form" onSubmit={e=>{e.preventDefault();go(entry);}}><label htmlFor="tracking-code">{query.data?'Consulter une autre commande':'Lien ou code de suivi'}</label><input id="tracking-code" value={entry} onChange={e=>{setEntry(e.target.value);setInvalid(false);}} placeholder="Collez votre lien de suivi" autoComplete="off" required/>{invalid && <p className="warning-text" role="alert">Ce lien ou ce code n’est pas valide.</p>}<button className="pill dark-pill">Voir le statut <ArrowRight size={17}/></button></form>
      {valid(recent) && recent!==token && <button className="copy-button" onClick={()=>go(recent)}>Retrouver ma dernière commande sur cet appareil</button>}
    </div></div>
  </main>;
}
