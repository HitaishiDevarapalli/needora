import MarketplaceDirectory from '@/components/marketplace/MarketplaceDirectory';
export default function BusinessSearch({categoryName='all',title}:{categoryName?:string;title?:string}){return <MarketplaceDirectory categoryName={categoryName} title={title}/>;}
