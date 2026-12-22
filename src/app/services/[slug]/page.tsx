import {notFound,permanentRedirect} from 'next/navigation';
import Header from '@/components/Header';import Footer from '@/components/Footer';import AppointmentForm from '@/components/AppointmentForm';
import {loadPublicListing} from '@/lib/supabase/publicCatalog';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{slug:string}>}){const{slug}=await params;const service=await loadPublicListing('service',slug);if(!service)notFound();if(service.slug&&slug!==service.slug)permanentRedirect('/services/'+service.slug);return <div className="premium-site min-h-screen text-[#0B1830] flex flex-col"><Header/><main className="flex-1 px-4 py-10"><AppointmentForm serviceId={service.id} initialService={service} initialProvider={service.provider}/></main><Footer/></div>;}
