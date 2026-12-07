import {NextResponse} from 'next/server';
import {getServerUnifiedSession} from '@/lib/auth/unifiedSession';
import {getSupabaseServiceClient} from '@/lib/supabase/server';
import {getServerAdminSession} from '@/lib/admin/session';
import {canAccessModule} from '@/lib/admin/rbac';
export async function GET(request:Request){
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in required.'},{status:401});
 const path=new URL(request.url).searchParams.get('path')||'';
 if(!path||path.includes('..')||path.startsWith('/')||/^https?:/i.test(path))return NextResponse.json({error:'Private document unavailable.'},{status:404});
 const admin=await getServerAdminSession();
 if(!path.startsWith(session.userId+'/')&&!(admin&&canAccessModule(admin.role,'kyc')))return NextResponse.json({error:'Document access denied.'},{status:403});
 const db=getSupabaseServiceClient();if(!db)return NextResponse.json({error:'Unavailable.'},{status:503});
 const result=await db.storage.from('verification-docs').createSignedUrl(path,60);
 if(result.error)return NextResponse.json({error:'Document unavailable.'},{status:404});
 return NextResponse.redirect(result.data.signedUrl,{headers:{'Cache-Control':'private, no-store'}});
}
