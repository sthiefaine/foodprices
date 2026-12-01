import { useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppShell } from '../../apps/web/src/components/app-shell';
import { NavigationContext } from './navigation';
import Overview from '../../apps/web/src/app/page';
import Catalogue from '../../apps/web/src/app/produits/page';
import ProductPage from '../../apps/web/src/app/produits/[slug]/page';
import ComparePage from '../../apps/web/src/app/comparer/page';
import CommoditiesPage from '../../apps/web/src/app/matieres-premieres/page';
import CommodityPage from '../../apps/web/src/app/matieres-premieres/[id]/page';
import ChangesPage from '../../apps/web/src/app/changements/page';
import MethodPage from '../../apps/web/src/app/methode/page';
import SavedProductsPage from '../../apps/web/src/app/mes-produits/page';
import '../../apps/web/src/app/globals.css';

function getRoute() {
  const url=new URL(window.location.hash.slice(1)||'/?ville=montpellier','https://preview.foodprices.invalid');
  return {pathname:url.pathname,search:url.search};
}
async function renderRoute(pathname: string,search: string): Promise<ReactNode> {
  const query: Record<string,string|string[]>={};
  for(const [key,value] of new URLSearchParams(search)){const previous=query[key];query[key]=previous===undefined?value:Array.isArray(previous)?[...previous,value]:[previous,value];}
  const props={searchParams:Promise.resolve(query)};
  if(pathname==='/')return Overview(props);
  if(pathname==='/produits')return Catalogue(props);
  if(pathname.startsWith('/produits/'))return ProductPage({params:Promise.resolve({slug:decodeURIComponent(pathname.slice('/produits/'.length))})});
  if(pathname==='/comparer')return ComparePage();
  if(pathname==='/matieres-premieres')return CommoditiesPage(props);
  if(pathname.startsWith('/matieres-premieres/'))return CommodityPage({params:Promise.resolve({id:decodeURIComponent(pathname.slice('/matieres-premieres/'.length))}),...props});
  if(pathname==='/changements')return ChangesPage(props);
  if(pathname==='/methode')return MethodPage(props);
  if(pathname==='/mes-produits')return SavedProductsPage(props);
  if(pathname==='/admin')return <section className="panel"><p className="page-eyebrow">Aperçu autonome</p><h1>Administration disponible dans la version Next.js.</h1><p>Cet aperçu fonctionne sans serveur. Les collectes et les mutations sont désactivées ; les données affichées sont synthétiques.</p><p>Le projet inclut l’administration de démonstration, les API et les fichiers de déploiement Coolify.</p></section>;
  return <section className="panel empty-state"><h1>Cette page nécessite la version serveur.</h1><a className="button button-primary" href="#/">Revenir à l’observatoire</a></section>;
}
function PreviewApp(){
  useEffect(() => {
    // Native section anchors must not be interpreted as routes by this hash-based preview.
    const click = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      const href = anchor?.getAttribute('href');
      if (!href || href.startsWith('#/')) return;
      const target = document.getElementById(href.slice(1));
      if (target) { event.preventDefault(); target.scrollIntoView({ block: 'start' }); }
    };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, []);
  const [route,setRoute]=useState(getRoute);
  const [content,setContent]=useState<{node:ReactNode;route:string}>({node:<div className="panel">Chargement…</div>,route:''});
  useEffect(()=>{const handle=()=>{setRoute(getRoute());window.scrollTo(0,0);};window.addEventListener('hashchange',handle);return()=>window.removeEventListener('hashchange',handle);},[]);
  useEffect(()=>{let cancelled=false;const location=route.pathname+route.search;renderRoute(route.pathname,route.search).then(value=>{if(!cancelled)setContent({node:value,route:location});}).catch(()=>{if(!cancelled)setContent({node:<section className="panel empty-state"><h1>Référence introuvable</h1><a href="#/produits">Retrouver le catalogue</a></section>,route:location});});return()=>{cancelled=true;};},[route.pathname,route.search]);
  useEffect(()=>{const submit=(event:Event)=>{const form=event.target;if(!(form instanceof HTMLFormElement)||form.method.toLowerCase()!=='get')return;const action=form.getAttribute('action')||route.pathname;if(!action.startsWith('/'))return;event.preventDefault();const data=new FormData(form);const query=new URLSearchParams();for(const[key,value]of data)if(typeof value==='string'&&value)query.append(key,value);window.location.hash=`${action}?${query}`;};document.addEventListener('submit',submit);return()=>document.removeEventListener('submit',submit);},[route.pathname]);
  return <NavigationContext.Provider value={{...route,push(url){window.location.hash=url;}}}><AppShell><div data-preview-route={content.route} key={content.route}>{content.node}</div></AppShell></NavigationContext.Provider>;
}
createRoot(document.getElementById('root')!).render(<PreviewApp/>);
