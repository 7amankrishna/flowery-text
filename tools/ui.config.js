import {defineConfig} from 'vite';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
export default defineConfig({
 build:{ssr:path.join(root,'src/main.js'),outDir:path.join(root,'.ui'),emptyOutDir:true,target:'node22',rollupOptions:{external:['@napi-rs/canvas','opentype.js','mp4-muxer','fflate']}},
});
