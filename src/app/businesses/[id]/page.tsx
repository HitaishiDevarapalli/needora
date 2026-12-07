import {notFound,permanentRedirect} from 'next/navigation';
import {loadPublicListing} from '@/lib/supabase/publicCatalog';
import BusinessDetails from '@/components/BusinessDetails';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{id:string}>}){const{id}=await params;const business=await loadPublicListing('business',id);if(!business)notFound();if(business.slug&&id!==business.slug)permanentRedirect('/businesses/'+business.slug);return <BusinessDetails businessId={business.id}/>;}
