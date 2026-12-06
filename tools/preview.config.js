import {defineConfig} from 'vite';
import path from 'node:path';
const root=path.resolve(import.meta.dirname,'..');
export default defineConfig({
 build:{ssr:path.join(root,'tools/preview.js'),outDir:path.join(root,'.preview'),emptyOutDir:true,target:'node22',rollupOptions:{external:['@napi-rs/canvas','opentype.js','node:fs','node:path']}},
 resolve:{alias:[{find:/.*src\/fonts\.js$/,replacement:path.join(root,'tools/fonts-node.js')}]},
});
