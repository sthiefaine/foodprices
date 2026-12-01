import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const result=await build({
  absWorkingDir:root,entryPoints:['preview/src/entry.tsx'],bundle:true,write:false,outdir:'output/preview/build',minify:true,
  platform:'browser',format:'iife',target:['es2022'],jsx:'automatic',tsconfig:'tsconfig.base.json',
  define:{'process.env.NODE_ENV':'"production"'},
  plugins:[{name:'preview-next-navigation',setup(api){
    api.onResolve({filter:/home-comparisons-loader$/},()=>({path:path.join(root,'preview/src/home-comparisons-loader.tsx')}));
    api.onResolve({filter:/recent-prices$/},()=>({path:path.join(root,'preview/src/recent-prices.tsx')}));
    api.onResolve({filter:/^next\/link$/},()=>({path:path.join(root,'preview/src/link.tsx')}));
    api.onResolve({filter:/^next\/navigation$/},()=>({path:path.join(root,'preview/src/navigation.tsx')}));
  }}]
});
// Only the offline preview embeds this reference; the production site serves a normal JPEG URL.
const referencePhoto=await readFile(path.join(root,'apps/web/public/reference/lays-source-2026-11-30.jpg'));
const js=(result.outputFiles.find(f=>f.path.endsWith('.js'))?.text??'').replaceAll('/reference/lays-source-2026-11-30.jpg',`data:image/jpeg;base64,${referencePhoto.toString('base64')}`);
const css=result.outputFiles.find(f=>f.path.endsWith('.css'))?.text??'';
const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>foodprices · Aperçu de démonstration</title><style>${css.replaceAll('</style','<\\/style')}</style></head><body><div id="root"></div><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`;
await mkdir(path.join(root,'output/preview'),{recursive:true});
await writeFile(path.join(root,'output/preview/foodprices.html'),html);
console.log(`Aperçu autonome : ${path.join(root,'output/preview/foodprices.html')} (${Buffer.byteLength(html)} octets).`);
