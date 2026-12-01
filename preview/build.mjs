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
    api.onResolve({filter:/recent-prices$/},()=>({path:path.join(root,'preview/src/recent-prices.tsx')}));
    api.onResolve({filter:/^next\/link$/},()=>({path:path.join(root,'preview/src/link.tsx')}));
    api.onResolve({filter:/^next\/navigation$/},()=>({path:path.join(root,'preview/src/navigation.tsx')}));
  }}]
});
const js=result.outputFiles.find(f=>f.path.endsWith('.js'))?.text??'';
const css=result.outputFiles.find(f=>f.path.endsWith('.css'))?.text??'';
const html=`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>foodprices · Aperçu de démonstration</title><style>${css.replaceAll('</style','<\\/style')}</style></head><body><div id="root"></div><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`;
await mkdir(path.join(root,'output/preview'),{recursive:true});
await writeFile(path.join(root,'output/preview/foodprices.html'),html);
console.log(`Aperçu autonome : ${path.join(root,'output/preview/foodprices.html')} (${Buffer.byteLength(html)} octets).`);
