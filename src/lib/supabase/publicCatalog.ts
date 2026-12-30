import { idRange } from '@/lib/urls';
import 'server-only';
import {z} from 'zod';
import {getSupabaseServiceClient} from './server';
import {publicAssetUrl} from './catalog';
import {LOCAL_PRODUCTS,LOCAL_PROVIDERS,LOCAL_RETAILERS,LOCAL_SERVICES} from '@/lib/catalog/localCatalog';
import {previewCatalogAllowed} from '@/lib/catalog/previewGate';

export type PublicListingKind='product'|'service'|'business'|'provider';
export function identifierColumn(value:string){
 if(z.string().uuid().safeParse(value).success)return 'id';
 return value.length<=180&&/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)?'slug':null;
}
/** Finds a listing by id, by slug, or by the id letters at the end of an older slug. */
export async function loadPublicListing(kind:PublicListingKind,identifier:string){
 const found=await findListing(kind,identifier);if(found)return found;
 const range=idRange(identifier);if(!range||!getSupabaseServiceClient())return null;
 const table=({product:'products',service:'services',business:'retailer_profiles',provider:'service_provider_profiles'} as const)[kind];
 const rows=await getSupabaseServiceClient()!.from(table).select('id').gte('id',range[0]).lte('id',range[1]).limit(2);
 if(rows.error)throw new Error('Unable to load this listing.');
 return rows.data?.length===1?findListing(kind,rows.data[0].id):null;
}
async function findListing(kind:PublicListingKind,identifier:string){
 const column=identifierColumn(identifier);if(!column)return null;
 const database=getSupabaseServiceClient();
 if(!database){
  if(!previewCatalogAllowed())throw new Error('The directory is temporarily unavailable.');
  if(kind==='product'){
   const row=LOCAL_PRODUCTS.find(item=>item[column]===identifier);if(!row)return null;
   const shop=LOCAL_RETAILERS.find(item=>item.id===row.retailer_id)||LOCAL_RETAILERS[0];
   return {id:row.id,slug:row.slug,name:row.product_name,description:row.description,category:row.category,price:Number(row.base_price),originalPrice:row.mrp,image:row.image_paths[0]||null,images:row.image_paths,availabilityStatus:'available',shopId:shop.id,shopSlug:shop.slug,shopName:shop.business_name,shopCity:shop.city,shopAddress:shop.address_line};
  }
  if(kind==='service'){
   const row=LOCAL_SERVICES.find(item=>item[column]===identifier);if(!row)return null;
   const provider=LOCAL_PROVIDERS.find(item=>item.id===row.provider_id)||LOCAL_PROVIDERS[0];
   return {...row,provider};
  }
  if(kind==='provider')return LOCAL_PROVIDERS.find(item=>item[column]===identifier)||null;
  return LOCAL_RETAILERS.find(item=>item[column]===identifier)||null;
 }
 if(kind==='product'){
  const result=await database.from('products').select('*, shop:retailer_profiles!inner(id,slug,business_name,city,address_line,latitude,longitude,is_active,kyc_status)').eq(column,identifier).eq('is_active',true).in('moderation_status',['approved','published']).eq('shop.is_active',true).eq('shop.kyc_status','approved').maybeSingle();
  if(result.error)throw new Error('Unable to load product.');if(!result.data)return null;const row=result.data;
  return {id:row.id,slug:row.slug,name:row.product_name,description:row.description,category:row.category,price:Number(row.base_price),originalPrice:row.mrp,image:publicAssetUrl('product-images',row.image_paths?.[0]),images:(row.image_paths||[]).map((path:string)=>publicAssetUrl('product-images',path)),availabilityStatus:row.is_available&&row.in_stock?'available':'out_of_stock',shopId:row.shop.id,shopSlug:row.shop.slug,shopName:row.shop.business_name,shopCity:row.shop.city,shopAddress:row.shop.address_line};
 }
 if(kind==='service'){
  const result=await database.from('services').select('*, provider:service_provider_profiles!inner(id,slug,provider_name,city,state,contact_phone,description,skills,working_hours,service_localities,profile_image_url,is_active,approval_status)').eq(column,identifier).eq('is_active',true).in('moderation_status',['approved','published']).eq('provider.is_active',true).eq('provider.approval_status','active').maybeSingle();
  if(result.error)throw new Error('Unable to load service.');return result.data&&{...result.data,image_url:publicAssetUrl('product-images',result.data.image_paths?.[0])};
 }
 const provider=kind==='provider';
 const result=await database.from(provider?'service_provider_profiles':'retailer_profiles').select(provider?'id,slug,provider_name,description,primary_category,skills,city,state,contact_phone,profile_image_url,working_hours,service_localities,operating_radius_km':'id,slug,business_name,description,primary_category,city,state,contact_phone,address_line,logo_url,cover_image_url').eq(column,identifier).eq('is_active',true).eq(provider?'approval_status':'kyc_status',provider?'active':'approved').maybeSingle();
 if(result.error)throw new Error('Unable to load this business.');return result.data;
}
