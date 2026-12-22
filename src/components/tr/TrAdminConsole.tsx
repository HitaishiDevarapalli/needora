"use client";
import {useCallback,useEffect,useState} from 'react';
import Link from 'next/link';
import AuthForm from '@/components/auth/AuthForm';
import AdminRecords from '@/components/admin/AdminRecords';
import PremiumAdminOverview from '@/components/admin/PremiumAdminOverview';
import CampaignReview from '@/components/admin/CampaignReview';
import AdminShell from '@/components/admin/AdminShell';
import OverviewAndUsersModules from '@/components/admin/modules/OverviewAndUsersModules';
import MarketplaceAndContentModules from '@/components/admin/modules/MarketplaceAndContentModules';
import OperationsAndSecurityModules from '@/components/admin/modules/OperationsAndSecurityModules';
import VisualCmsStudio from '@/components/tr/VisualCmsStudio';
import {canAccessModule,type AdminModuleId,type AdminRoleKey} from '@/lib/admin/rbac';
import type {AdminModuleSlug} from '@/lib/adminModules';
const modules:Record<string,AdminModuleId>={dashboard:'overview',users:'customers',customers:'customers',merchants:'retailers','service-partners':'providers','merchant-verification':'retailer-applications',categories:'product-categories',subcategories:'product-categories','product-moderation':'products',inventory:'products',orders:'orders',bookings:'bookings','reel-moderation':'reels-all','video-moderation':'reels-all','events-management':'events','offers-management':'offers',reviews:'reviews',notifications:'notifications',payments:'payments',subscriptions:'subscriptions',analytics:'overview','reports-complaints':'reports',roles:'roles',settings:'settings','kyc-review':'kyc','business-listings':'shops','service-moderation':'services',enquiries:'enquiries','support-tickets':'support-tickets','offline-sales':'offline-sales','audit-logs':'logs',profile:'profile'};
type Admin={userId:string;name:string;email:string;role:AdminRoleKey};
export default function TrAdminConsole({activeSlug='dashboard'}:{activeSlug?:AdminModuleSlug}){
 const[module,setModule]=useState<AdminModuleId>(modules[activeSlug]||'overview');const[admin,setAdmin]=useState<Admin|null>(null);const[authChecking,setAuthChecking]=useState(true);const[data,setData]=useState<any>(null);const[loading,setLoading]=useState(true);const[error,setError]=useState('');const[notice,setNotice]=useState('');const[search,setSearch]=useState('');
 const managed=['product-categories','shop-categories','service-categories','offers','banners','services','reviews','bookings','payments','subscriptions'].includes(module);
 const[cmsMode,setCmsMode]=useState<string|null>(['cms','homepage-builder','banners','logos','theme','seo'].includes(activeSlug)?activeSlug:null);
 useEffect(()=>{fetch('/api/admin/auth',{cache:'no-store'}).then(async response=>{const body=await response.json();if(!response.ok)throw new Error(body.error||'Unable to verify admin session.');if(!body.authenticated&&body.mfaRequired&&body.redirectTo){window.location.assign(body.redirectTo);return;}setAdmin(body.authenticated?body.session:null);}).catch(error=>setError(error.message)).finally(()=>{setAuthChecking(false);setLoading(false);});},[]);
 const load=useCallback(async(silent=false)=>{if(!admin)return;if(!silent)setLoading(true);try{const response=await fetch('/api/admin/dashboard?module='+module,{cache:'no-store'});const body=await response.json();if(!response.ok)throw new Error(body.error||'Unable to load admin records.');setData(body);setError('');}catch(error){setError(error instanceof Error?error.message:'Unable to load admin records.');}finally{if(!silent)setLoading(false);}},[admin,module]);
 useEffect(()=>{void load(false);},[load]);
 const action=async(action:string,targetId:string|undefined,payload:Record<string,unknown>,confirmation?:{title:string;description:string;destructive?:boolean})=>{
   if(confirmation&&!window.confirm(confirmation.title+'\n'+confirmation.description))return;
   setError('');setNotice('');
   try{const response=await fetch('/api/admin/actions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,targetId,payload})});const body=await response.json();if(!response.ok)throw new Error(body.error||'Unable to save change.');setNotice(body.message||'Saved.');await load(true);}catch(error){setError(error instanceof Error?error.message:'Unable to save change.');}
 };
 const logout=async()=>{const response=await fetch('/api/admin/auth',{method:'DELETE'});if(response.ok){setAdmin(null);setData(null);}else setError('Unable to sign out.');};
  if(authChecking)return <div style={{minHeight:'100vh',background:'#FFFFFF',color:'#584632',display:'grid',placeItems:'center',fontFamily:'var(--font-jakarta),sans-serif',fontSize:'14px',fontWeight:600}}>Opening Needora Admin Workspace…</div>;
  if(!admin)return <AuthForm adminOnly onAuthenticated={session=>{setAdmin(session);setError('');}}/>;
  return <AdminShell activeModule={module} onSelectModule={id=>{setCmsMode(null);setModule(id);}} globalSearch={search} onGlobalSearchChange={setSearch} adminSession={admin} pendingApprovals={data?.kpis?.pendingApprovals||0} openReports={data?.reports?.filter((row:any)=>row.status==='open').length||0} unreadNotifications={data?.notifications?.filter((row:any)=>!row.isRead).length||0} dbConnected={Boolean(data?.dbConnected)} onLogout={()=>void logout()}>

   {error&&<p role="alert" className="sticky top-3 z-40 mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800 shadow-sm">{error}</p>}{notice&&<p role="status" className="sticky top-3 z-40 mb-5 rounded-xl border border-[#C8792C]/45 bg-[#faf4e6] p-4 text-sm font-semibold text-[#584632] shadow-sm">{notice}</p>}
  {cmsMode&&['super_admin','admin','content_manager'].includes(admin.role)?<>{cmsMode==='banners'&&<><AdminRecords resource="banners"/><CampaignReview/></>}<VisualCmsStudio mode={cmsMode as 'cms'|'homepage-builder'|'banners'|'logos'|'theme'|'seo'}/></>:canAccessModule(admin.role,module)?managed?<AdminRecords key={module} resource={module.endsWith('-categories')?'categories':module as 'offers'|'banners'|'services'|'reviews'|'bookings'|'payments'|'subscriptions'} type={module.split('-')[0]}/>:<>{module==='overview'?<PremiumAdminOverview data={data} loading={loading} name={admin.name} role={admin.role} onSelectModule={setModule}/>:<OverviewAndUsersModules activeModule={module} data={data} loading={loading} onSelectModule={id=>{setCmsMode(null);setModule(id);}} onRunAction={action}/>}<MarketplaceAndContentModules activeModule={module} data={data} loading={loading} onSelectModule={id=>{setCmsMode(null);setModule(id);}} onRunAction={action}/><OperationsAndSecurityModules activeModule={module} data={data} loading={loading} adminSession={admin} onRunAction={action}/></>:<p>Access to this module is restricted.</p>}
 </AdminShell>;
}
