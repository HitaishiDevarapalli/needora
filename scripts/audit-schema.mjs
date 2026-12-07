import env from '@next/env';import fs from 'node:fs';import {PrismaClient} from '@prisma/client';
env.loadEnvConfig(process.cwd());const db=new PrismaClient();fs.mkdirSync('.audit',{recursive:true});
try{const [columns,tables,policies,constraints,buckets]=await Promise.all([
 db.$queryRawUnsafe(`SELECT table_name,column_name,data_type,is_nullable,column_default FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name,ordinal_position`),
 db.$queryRawUnsafe(`SELECT c.relname AS name,c.relrowsecurity AS rls,c.relacl::text AS grants FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind='r' ORDER BY c.relname`),
 db.$queryRawUnsafe(`SELECT tablename,policyname,roles::text,cmd,qual,with_check FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname`),
 db.$queryRawUnsafe(`SELECT c.relname AS table_name,con.conname,pg_get_constraintdef(con.oid) AS definition FROM pg_constraint con JOIN pg_class c ON c.oid=con.conrelid JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' ORDER BY c.relname,con.conname`),
 db.$queryRawUnsafe(`SELECT id,public,file_size_limit,allowed_mime_types FROM storage.buckets ORDER BY id`)]);
fs.writeFileSync('.audit/database-schema.json',JSON.stringify({columns,tables,policies,constraints,buckets},(_,v)=>typeof v==='bigint'?Number(v):v,2));
console.log(JSON.stringify({tables:tables.length,columns:columns.length,policies:policies.length,tablesWithoutRls:tables.filter(x=>!x.rls).map(x=>x.name),buckets,environment:Object.fromEntries(['GROQ_API_KEY','RAZORPAY_KEY_ID','RAZORPAY_KEY_SECRET','RAZORPAY_WEBHOOK_SECRET','NEXT_PUBLIC_GOOGLE_MAPS_API_KEY'].map(k=>[k,Boolean(process.env[k])]))},(_,v)=>typeof v==='bigint'?Number(v):v));
}finally{await db.$disconnect();}
