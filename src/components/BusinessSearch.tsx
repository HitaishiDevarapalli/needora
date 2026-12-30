import MarketplaceDirectory from '@/components/marketplace/MarketplaceDirectory';

export default function BusinessSearch({
  categoryName = 'all',
  subcategory,
  title,
  initialGoldBadgeOnly = false,
}: {
  categoryName?: string;
  subcategory?: string;
  title?: string;
  initialGoldBadgeOnly?: boolean;
}) {
  return (
    <MarketplaceDirectory
      categoryName={categoryName}
      subcategory={subcategory}
      title={title}
      initialGoldBadgeOnly={initialGoldBadgeOnly}
    />
  );
}
