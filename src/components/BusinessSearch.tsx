import MarketplaceDirectory from '@/components/marketplace/MarketplaceDirectory';

export default function BusinessSearch({
  categoryName = 'all',
  title,
  initialGoldBadgeOnly = false,
}: {
  categoryName?: string;
  title?: string;
  initialGoldBadgeOnly?: boolean;
}) {
  return (
    <MarketplaceDirectory
      categoryName={categoryName}
      title={title}
      initialGoldBadgeOnly={initialGoldBadgeOnly}
    />
  );
}
