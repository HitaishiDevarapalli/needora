'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Compass, Heart, MapPin, MessagesSquare, Package, PanelsTopLeft, Play, Search, ShieldCheck, Sparkles, Store, UsersRound, Wrench, Zap } from 'lucide-react';
import Header from './Header';
import Footer from './Footer';
import PublishedAiStorefronts from './PublishedAiStorefronts';
import PublishedPromotions from './PublishedPromotions';
import PublishedReels from './PublishedReels';
import HomeDoraChat from './HomeDoraChat';
import { useCms } from '@/context/CmsContext';
import { getStoredCity, DEFAULT_CITY } from '@/lib/preferences';
import { useMarketplace } from './marketplace/useMarketplace';
import { Modal, openDora } from './ui/Controls';
import { ListingShelf } from './marketplace/ListingShelf';

const Builder = dynamic(()=>import('./AiStorefrontThreeSteps'));

const discover = [
  ['Local Shops','Explore neighbourhood stores','/shops','/images/pillar-shops.webp'],
  ['Products','Find everyday essentials','/products','/images/pillar-products.webp'],
  ['Services','Connect with local experts','/services','/images/pillar-services.webp'],
  ['Local Reels','Watch shops and services','/reels','/images/needora-neighbourhood-night.jpg'],
];

type HomePopularItem = {
  id: string;
  title: string;
  category: string;
  location: string;
  image: string;
  href: string;
  entityType: 'retailer' | 'product';
};

function Actions() {
  return <div className="home-actions">
    <Link href="/explore" className="nd-button nd-primary">Explore Nearby <ArrowRight size={18}/></Link>
    <Link href="/profile/become-merchant" className="nd-button nd-outline"><Store size={18}/> List Your Business</Link>
  </div>;
}

export default function PremiumHome(){
  const market=useMarketplace();
  const {cms}=useCms();
  const [city,setCity]=useState(DEFAULT_CITY);
  const [builder,setBuilder]=useState(false);
  const [heroQuery,setHeroQuery]=useState('');
  const [savedNearby,setSavedNearby]=useState<Record<string,boolean>>({});
  const [saveError,setSaveError]=useState('');
  const popularListRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const update=()=>setCity(getStoredCity());
    update();
    window.addEventListener('needora_city_change',update);
    return ()=>window.removeEventListener('needora_city_change',update);
  },[]);
  const enabled=(key:string)=>cms.sections.find(s=>s.key===key)?.enabled!==false;
  const area=city.split(',')[0].trim().toLowerCase();
  const isNearby=(...values:unknown[])=>values.some(value=>String(value||'').toLowerCase().includes(area));
  const fallbackImages=[
    '/images/catalog/fashion-ethnic-wardrobe.jpg',
    '/images/catalog/dining-artisan-coffee.jpg',
    '/images/catalog/homedecor-living-sofa.jpg',
    '/images/catalog/service-beauty-salon.jpg',
    '/images/catalog/grocery-fresh-produce.webp',
  ];
  const popularItems:HomePopularItem[]=[
    ...market.data.shops.filter(item=>isNearby(item.city,item.address)).map(item=>({
      id:String(item.id),title:String(item.name||'Local shop'),category:String(item.category||'Local shop'),
      location:String(item.city||city.split(',')[0]),image:String(item.coverImage||''),href:'/businesses/'+(item.slug||item.id),entityType:'retailer' as const,
    })),
    ...market.data.products.filter(item=>isNearby(item.shopCity,item.shopAddress)).map(item=>({
      id:String(item.id),title:String(item.name||'Local product'),category:String(item.category||'Local product'),
      location:String(item.shopCity||city.split(',')[0]),image:String(item.image||''),href:'/products/'+(item.slug||item.id),entityType:'product' as const,
    })),
  ].slice(0,5);

  const savePopularItem=async(item:HomePopularItem)=>{
    const value=!savedNearby[item.id];
    setSaveError('');
    try{
      const response=await fetch('/api/account/saved',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'save',entityType:item.entityType,entityId:item.id,value})});
      const data=await response.json();
      if(response.status===401){window.location.assign('/login?next='+encodeURIComponent(item.href));return;}
      if(!response.ok)throw new Error(data.error||'Unable to update your saved items.');
      setSavedNearby(previous=>({...previous,[item.id]:value}));
    }catch(error){setSaveError(error instanceof Error?error.message:'Unable to update your saved items.');}
  };
  const scrollPopular=(direction:'left'|'right')=>popularListRef.current?.scrollBy({left:direction==='left'?-280:280,behavior:'smooth'});

  return <div className="premium-site">
    <Header/>
    <main className="home">
      <section className="home-hero home-hero-editorial">
        <div className="home-hero-photo" role="img" aria-label="A shopper exploring local fashion and neighbourhood boutiques"/>
        <div className="home-hero-content premium-container">
          <div className="home-copy">
            <button className="home-ai" onClick={()=>openDora()}><Sparkles size={16}/> AI-powered local discovery <ArrowUpRight size={15}/></button>
            <h1>Explore Local.<br/><em>Live Local.</em></h1>
            <p>Discover shops, products and services — all in one place.</p>
            <form
              className="home-search"
              role="search"
              onSubmit={(event)=>{
                event.preventDefault();
                const value=heroQuery.trim();
                window.location.assign(value ? `/search?q=${encodeURIComponent(value)}` : '/search');
              }}
            >
              <Search size={20}/>
              <label className="sr-only" htmlFor="home-nearby-search">Search nearby</label>
              <input
                id="home-nearby-search"
                value={heroQuery}
                onChange={(event)=>setHeroQuery(event.target.value)}
                placeholder="Search for shops, products or services..."
              />
              <button type="submit" aria-label="Search nearby"><ArrowRight size={19}/></button>
            </form>
            <nav className="home-category-links" aria-label="Explore local categories">
              <Link href="/shops"><Store size={16}/> Shops</Link>
              <Link href="/products"><Package size={16}/> Products</Link>
              <Link href="/services"><Wrench size={16}/> Services</Link>
              <Link href="/reels"><Play size={15}/> Reels</Link>
            </nav>
          </div>
          <div className="home-hero-script" aria-hidden="true">Shop Local<br/>Shop Smart <span>♡</span></div>
        </div>
      </section>
      <section className="home-popular" aria-labelledby="home-popular-title">
        <div className="premium-container">
          <div className="home-popular-heading">
            <div><span className="home-popular-kicker">LOCAL FINDS, CLOSE TO YOU</span><h2 id="home-popular-title">Popular Nearby</h2><p>Top shops and services around you.</p></div>
            <div className="home-popular-controls">
              <Link href="/explore">View all <ArrowRight size={16}/></Link>
              <button type="button" onClick={()=>scrollPopular('left')} aria-label="Scroll nearby listings left"><ChevronLeft size={18}/></button>
              <button type="button" onClick={()=>scrollPopular('right')} aria-label="Scroll nearby listings right"><ChevronRight size={18}/></button>
            </div>
          </div>
          {saveError&&<p role="alert" className="home-popular-error">{saveError}</p>}
          {popularItems.length?(
            <div className="home-popular-list" ref={popularListRef}>
              {popularItems.map((item,index)=>{
                const fallbackImage=fallbackImages[index%fallbackImages.length];
                return <article className="home-popular-card" key={`${item.entityType}-${item.id}`}>
                  <div className="home-popular-card-photo">
                    <Link href={item.href} aria-label={`View ${item.title}`}><img src={item.image||fallbackImage} alt="" loading="lazy" onError={event=>{if(!event.currentTarget.dataset.fallback){event.currentTarget.dataset.fallback='true';event.currentTarget.src=fallbackImage;}}}/></Link>
                    <button type="button" aria-label={savedNearby[item.id]?`Remove ${item.title} from saved items`:`Save ${item.title}`} aria-pressed={Boolean(savedNearby[item.id])} onClick={()=>void savePopularItem(item)}><Heart size={16} fill={savedNearby[item.id]?'currentColor':'none'}/></button>
                  </div>
                  <div className="home-popular-card-details">
                    <Link className="home-popular-card-title" href={item.href}>{item.title}</Link>
                    <div className="home-popular-card-meta"><span>{item.category}</span><span><MapPin size={13}/>{item.location}</span></div>
                  </div>
                </article>;
              })}
            </div>
          ):market.loading?(
            <p className="home-popular-empty">Finding local favourites…</p>
          ):(
            <p className="home-popular-empty">No published listings found nearby yet. <Link href="/explore">Explore all local listings</Link></p>
          )}
          <div className="home-trust-strip">
            <div><ShieldCheck/><span><strong>Verified Businesses</strong><small>You can trust</small></span></div>
            <div><UsersRound/><span><strong>Local Customer Reach</strong><small>Grow your business</small></span></div>
            <div><Zap/><span><strong>Quick &amp; Easy Setup</strong><small>Start in minutes</small></span></div>
            <div><Heart/><span><strong>Support Local</strong><small>Strengthen community</small></span></div>
          </div>
        </div>
      </section>
      {enabled('explore_categories') && <section className="home-discover premium-container">
        <div className="nd-heading"><h2>Local Discovery</h2><Link href="/categories">View all categories <ArrowRight size={17}/></Link></div>
        <div className="discover-grid">{discover.map(([title,detail,href,image])=>
          <Link href={href} key={href}>
            <Image src={image} alt="" width={900} height={900} className="discovery-art"/>
            <div><h3>{title}</h3><p>{detail}</p></div><ArrowUpRight size={18}/>
          </Link>)}</div>
      </section>}
      <HomeDoraChat/>
      <section className="home-info premium-container">
        <div className="nd-heading"><h2>Your digital storefront in three steps</h2><button onClick={()=>setBuilder(true)}>Build your storefront <ArrowRight size={17}/></button></div>
        <div className="home-steps">{[
          [Store,'Business information','Introduce your business and share your address and contact details.'],
          [Package,'Products and services','Add photos, descriptions, categories and prices.'],
          [PanelsTopLeft,'Preview and publish','Review how your storefront looks before sharing it.']
        ].map(([Icon,title,text],i)=><article key={i}><Icon/><h3>{i+1}. {String(title)}</h3><p>{String(text)}</p></article>)}</div>
      </section>
      <section className="home-shelf" id="published-storefronts">
        <div className="premium-container"><ListingShelf market={market} kind="shops" title="Local Retailers" city={city}/></div>
        <PublishedAiStorefronts/>
      </section>
      <section className="home-shelf soft"><div className="premium-container"><ListingShelf market={market} kind="products" title="Product Discovery" city={city}/></div><PublishedPromotions/></section>
      <section className="home-shelf premium-container">
        <div className="nd-heading"><h2>Local Reels</h2><Link href="/reels">View all reels <ArrowRight size={16}/></Link></div>
        <PublishedReels products={market.data.products}/>
        <div className="home-actions"><Link className="nd-button nd-soft" href="/reels?type=product"><Play size={16}/>Product reels</Link><Link className="nd-button nd-soft" href="/reels?type=service"><Play size={16}/>Service reels</Link></div>
      </section>
      <section className="home-info soft"><div className="premium-container">
        <div className="nd-heading"><h2>How Needora Works</h2><Link href="/how-it-works">Learn more <ArrowRight size={16}/></Link></div>
        <div className="home-steps">
          <article><MapPin/><h3>Choose your area</h3><p>Set your neighbourhood to start looking nearby.</p></article>
          <article><Compass/><h3>Explore listings</h3><p>Compare products, shops and service providers, or ask Dora for help.</p></article>
          <article><MessagesSquare/><h3>Contact a business</h3><p>Send an enquiry, place an order or book a service visit.</p></article>
        </div>
      </div></section>
      <section className="home-info premium-container">
        <h2>Why Needora</h2>
        <div className="home-steps">
          <article><ShieldCheck/><h3>Verified partners</h3><p>Look for verification on business listings before you get in touch.</p></article>
          <article><Sparkles/><h3>Search in your language</h3><p>Tell Dora what you need, where you need it and how much you want to spend.</p></article>
          <article><Store/><h3>Local businesses in one place</h3><p>Save your favourite merchants and return to them from your profile.</p></article>
        </div>
      </section>
      {enabled('become_partner')&&<section className="home-final soft"><div className="premium-container"><h2>Discover your neighbourhood</h2><Actions/></div></section>}
    </main>
    <Footer/>
    {builder&&<Modal label="Storefront builder" className="nd-builder" onClose={()=>setBuilder(false)}><Builder/></Modal>}
  </div>;
}
