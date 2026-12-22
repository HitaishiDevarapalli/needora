'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { ArrowRight, ArrowUpRight, MapPin, Store, Sparkles, Mic, Search, ShieldCheck, MessagesSquare, Compass, Play, Package, PanelsTopLeft } from 'lucide-react';
import Header from './Header';
import Footer from './Footer';
import PublishedAiStorefronts from './PublishedAiStorefronts';
import PublishedPromotions from './PublishedPromotions';
import PublishedReels from './PublishedReels';
import { useCms } from '@/context/CmsContext';
import { getStoredCity, DEFAULT_CITY } from '@/lib/preferences';
import { useMarketplace } from './marketplace/useMarketplace';
import { Button, Modal, openDora } from './ui/Controls';
import { ListingShelf } from './marketplace/ListingShelf';

const Builder = dynamic(()=>import('./AiStorefrontThreeSteps'));

const discover = [
  ['Local Shops','Explore neighbourhood stores','/shops'],
  ['Products','Find everyday essentials','/products'],
  ['Services','Connect with local experts','/services'],
  ['Local Reels','Watch shops and services','/reels'],
];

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
  const [query,setQuery]=useState('');
  const [heroQuery,setHeroQuery]=useState('');
  useEffect(()=>{
    const update=()=>setCity(getStoredCity());
    update();
    window.addEventListener('needora_city_change',update);
    return ()=>window.removeEventListener('needora_city_change',update);
  },[]);
  const enabled=(key:string)=>cms.sections.find(s=>s.key===key)?.enabled!==false;

  return <div className="premium-site">
    <Header/>
    <main className="home">
      <section className="home-hero">
        <div className="premium-container">
          <div className="home-copy">
            <button className="home-ai" onClick={()=>openDora()}><Sparkles size={16}/> AI-powered local discovery <ArrowUpRight size={15}/></button>
            <h1>Everything Local.<br/><span>All in One Place.</span></h1>
            <p>Discover nearby shops, products and trusted services with Needora. One platform connecting local businesses and customers.</p>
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
                placeholder="Search shops, products or services"
              />
              <button type="submit" aria-label="Search nearby"><ArrowRight size={19}/></button>
            </form>
            <Actions/>
          </div>
          <img className="home-art" src="/images/needora-neighbourhood-night.jpg" fetchPriority="high" width="602" height="320" alt="A lively neighbourhood at night, with shops, a pharmacy, homes and glowing local streets"/>
        </div>
      </section>
      {enabled('explore_categories') && <section className="home-discover premium-container">
        <div className="nd-heading"><h2>Local Discovery</h2><Link href="/categories">View all categories <ArrowRight size={17}/></Link></div>
        <div className="discover-grid">{discover.map(([title,detail,href],index)=>
          <Link href={href} key={href}>
            <span aria-hidden className={'discovery-art art-'+index}/>
            <div><h3>{title}</h3><p>{detail}</p></div><ArrowUpRight size={18}/>
          </Link>)}</div>
      </section>}
      <section className="home-assistant">
        <div className="premium-container">
          <div><h2><Sparkles/> Ask Dora AI</h2><p>Search in English, తెలుగు or हिंदी by text or voice.</p></div>
          <form onSubmit={e=>{e.preventDefault();openDora(query)}}>
            <Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search with Dora AI" placeholder="What are you looking for nearby?"/>
            <button type="button" aria-label="Open Dora voice input" onClick={()=>window.dispatchEvent(new CustomEvent('needora_open_dora',{detail:{voice:true}}))}><Mic size={20}/></button>
            <Button type="submit" aria-label="Open question in Dora"><ArrowRight size={19}/></Button>
          </form>
        </div>
      </section>
      <section className="home-dora" aria-labelledby="home-dora-title">
        <div className="premium-container home-dora-grid">
          <div className="home-dora-copy">
            <span className="eyebrow">MEET DORA AI</span>
            <h2 id="home-dora-title">From a question to the right local choice.</h2>
            <p>Dora helps you search in English, తెలుగు or हिंदी, then opens the live Needora listings that match your request.</p>
            <button type="button" className="nd-button" onClick={()=>openDora()}><Sparkles size={17}/> Ask Dora now <ArrowRight size={17}/></button>
          </div>
          <div className="home-dora-journey" aria-label="How Dora guides local discovery">
            <article>
              <span>01</span>
              <div><h3>Ask naturally</h3><p>Type or speak what you need.</p></div>
            </article>
            <article>
              <span>02</span>
              <div><h3>Find nearby</h3><p>Use your chosen neighbourhood.</p></div>
            </article>
            <article>
              <span>03</span>
              <div><h3>Compare live listings</h3><p>Open real shops, products or services.</p></div>
            </article>
          </div>
        </div>
      </section>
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
        <PublishedReels/>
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
