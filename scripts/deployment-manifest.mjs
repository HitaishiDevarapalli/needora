import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
const roots=['src','public','prisma/schema.prisma','scripts/apply-supabase-migration.mjs','scripts/test-backend.mjs','supabase/migrations','package.json','package-lock.json','next.config.js','next-env.d.ts','tsconfig.json','tailwind.config.ts','postcss.config.js'];
const files=[];
function add(file){if(!fs.existsSync(file))return;const stat=fs.statSync(file);if(stat.isDirectory()){for(const name of fs.readdirSync(file))add(file+'/'+name);return;}const data=fs.readFileSync(file);if(/(?:sb_secret_|eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.)/.test(data.toString('utf8')))throw new Error('Credential-like value found in '+file);files.push({file,sha:createHash('sha1').update(data).digest('hex'),size:data.length});}
for(const root of roots)add(root);
fs.writeFileSync('.deployment-manifest.json',JSON.stringify(files));
console.log(JSON.stringify(files));
