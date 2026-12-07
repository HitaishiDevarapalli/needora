import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerUnifiedSession } from '@/lib/auth/unifiedSession';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
export async function POST(request: Request) {
 const session=await getServerUnifiedSession();if(!session)return NextResponse.json({error:'Sign in before uploading.'},{status:401});
 const parsed=z.object({mimeType:z.enum(['image/jpeg','image/png','image/webp','video/mp4','video/webm']),size:z.number().int().min(1).max(50*1024*1024)}).safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({error:'Choose a supported image or video within the upload limit.'},{status:400});
 const video=parsed.data.mimeType.startsWith('video/');
 if(!video&&parsed.data.size>10*1024*1024)return NextResponse.json({error:'Images must be 10 MB or smaller.'},{status:400});
 const extensions:Record<string,string>={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4','video/webm':'webm'};
 const bucket=video?'reels-videos':'product-images';const storageKey=session.userId+'/'+randomUUID()+'.'+extensions[parsed.data.mimeType];
 const database=getSupabaseServiceClient();if(!database)return NextResponse.json({error:'Storage unavailable.'},{status:503});
 const result=await database.storage.from(bucket).createSignedUploadUrl(storageKey);
 if(result.error)return NextResponse.json({error:'Unable to authorize upload.'},{status:503});
 return NextResponse.json({bucket,storageKey,token:result.data.token,url:database.storage.from(bucket).getPublicUrl(storageKey).data.publicUrl});
}
