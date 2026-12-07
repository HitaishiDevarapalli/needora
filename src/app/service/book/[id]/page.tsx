import {notFound,permanentRedirect} from 'next/navigation';import {loadPublicListing} from '@/lib/supabase/publicCatalog';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{id:string}>}){const{id}=await params;const service=await loadPublicListing('service',id);if(!service)notFound();permanentRedirect('/services/'+service.slug);}
