import {notFound,permanentRedirect} from 'next/navigation';
import {loadPublicListing} from '@/lib/supabase/publicCatalog';
import ProductDetails from '@/components/ProductDetails';
export const dynamic='force-dynamic';
export default async function Page({params}:{params:Promise<{id:string}>}){const{id}=await params;const product=await loadPublicListing('product',id);if(!product)notFound();if(product.slug&&id!==product.slug)permanentRedirect('/products/'+product.slug);return <ProductDetails initialProduct={product}/>;}
