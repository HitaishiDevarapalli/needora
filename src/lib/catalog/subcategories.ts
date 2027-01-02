/**
 * What people look for inside each category. A listing is under a subcategory when its own name,
 * description, category or skills use one of the words, so shops need not choose one.
 */
export interface Subcategory { slug: string; name: string; icon: string; words: RegExp }
interface Family { slugs: string[]; subs: Subcategory[] }

const sub = (name: string, icon: string, words: string): Subcategory => ({
  slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), name, icon, words: new RegExp(`\\b(?:${words})`, 'i'),
});

/** The slugs in one family are different names for the same category. */
const FAMILIES: Family[] = [
  { slugs: ['beauty-spa', 'beauty-salon', 'beauty-services', 'saloon', 'salon', 'beauty-parlour', 'beauty-parlor'], subs: [
    sub('Salons', 'Scissors', 'sal(o)?on|haircut|hair cut|barber'), sub('Bridal Makeup', 'Gem', 'bridal|bride|wedding makeup'),
    sub('Massage Centres', 'Waves', 'massage|spa\\b|ayurved'), sub('Beauty Parlours', 'Flower2', 'parlou?r|facial|beauty|wax|threading'),
    sub('Hair Stylists', 'Sparkles', 'hair'), sub('Makeup Artists', 'Brush', 'make ?up'), sub('Nail Art', 'Hand', 'nail|manicure|pedicure'),
    sub('Mehendi', 'Leaf', 'mehe?ndi|henna'), sub('Unisex Salons', 'Users', 'unisex'),
  ] },
  { slugs: ['home-services', 'home-repairs'], subs: [
    sub('Electricians', 'Zap', 'electric|wiring|fan install'), sub('Plumbers', 'Droplets', 'plumb|tap\\b|pipe|leak'),
    sub('AC Repair', 'AirVent', 'ac\\b|air ?condition|hvac'), sub('Cleaning', 'SprayCan', 'clean'), sub('Carpenters', 'Hammer', 'carpent|wood ?work|furniture repair'),
    sub('Painters', 'PaintRoller', 'paint(?!ing class)'), sub('Pest Control', 'Bug', 'pest|termite|cockroach'), sub('Appliance Repair', 'WashingMachine', 'appliance|washing machine|fridge|refrigerator|microwave|ro (?:service|purifier)'),
  ] },
  { slugs: ['ac-repair', 'ac-services', 'appliance-repair'], subs: [
    sub('AC Repair', 'AirVent', 'ac\\b|air ?condition|hvac'), sub('Fridge Repair', 'Refrigerator', 'fridge|refrigerator'), sub('Washing Machine', 'WashingMachine', 'washing'),
    sub('TV Repair', 'Tv', 'tv\\b|television'), sub('Microwave Repair', 'Microwave', 'microwave|oven'), sub('Water Purifier', 'Droplets', 'ro\\b|purifier|water filter'), sub('Geyser Repair', 'Bath', 'geyser|water heater'),
  ] },
  { slugs: ['electricians'], subs: [
    sub('Wiring', 'Cable', 'wiring|rewir'), sub('Fans and Lights', 'Fan', 'fan|light'), sub('Switches', 'ToggleRight', 'switch|socket|mcb|fuse'), sub('Inverters', 'BatteryCharging', 'inverter|ups\\b|battery'), sub('Emergency', 'Siren', 'emergency|24'),
  ] },
  { slugs: ['plumbers'], subs: [
    sub('Taps and Mixers', 'Droplets', 'tap\\b|taps|mixer|faucet'), sub('Leaks', 'Waves', 'leak|seepage'), sub('Bathroom', 'Bath', 'bath|toilet|flush'), sub('Water Tank', 'Container', 'tank|motor|pump'), sub('Drain Cleaning', 'Wrench', 'drain|block|clog'),
  ] },
  { slugs: ['cleaning'], subs: [
    sub('Full Home', 'House', 'home clean|deep clean|full home|house clean'), sub('Kitchen', 'CookingPot', 'kitchen|chimney'), sub('Bathroom', 'Bath', 'bath|toilet'), sub('Sofa and Carpet', 'Sofa', 'sofa|carpet|mattress'), sub('Office', 'Building2', 'office'), sub('Water Tank', 'Droplets', 'tank'),
  ] },
  { slugs: ['restaurants'], subs: [
    sub('Biryani', 'CookingPot', 'biryani|pulao|mandi'), sub('Tiffins', 'Soup', 'tiffin|idli|dosa|breakfast'), sub('Meals and Thali', 'Utensils', 'thali|meals|mess\\b'), sub('Bakeries', 'CakeSlice', 'bak(?:e|ing)|cake|pastr'),
    sub('Sweets', 'Candy', 'sweet|mithai'), sub('Coffee and Tea', 'Coffee', 'caf[eé]|coffee|tea\\b|chai'), sub('Fast Food', 'Pizza', 'fast food|pizza|burger|noodle|chinese'), sub('Ice Cream', 'IceCreamCone', 'ice ?cream|dessert|juice'), sub('Catering', 'ChefHat', 'cater'),
  ] },
  { slugs: ['grocery', 'groceries', 'grocery-stores', 'grocery-products', 'daily-needs', 'kirana', 'kirana-stores', 'kirana-store'], subs: [
    sub('Vegetables', 'Carrot', 'vegetable|onion|tomato|leafy'), sub('Fruits', 'Apple', 'fruit|mango|banana|apple'), sub('Rice and Dal', 'Wheat', 'rice|dal\\b|atta|flour|millet|pulse|grain'), sub('Milk and Eggs', 'Milk', 'milk|curd|paneer|egg|ghee|dairy'),
    sub('Meat and Fish', 'Fish', 'meat|chicken|mutton|fish|prawn'), sub('Spices and Oil', 'Leaf', 'spice|masala|oil\\b|chilli|turmeric'), sub('Snacks', 'Cookie', 'snack|biscuit|chips|namkeen'), sub('Kirana Stores', 'ShoppingCart', 'super ?market|mart\\b|kirana'),
  ] },
  { slugs: ['pharmacy', 'pharmacies', 'healthcare-products'], subs: [
    sub('Medicines', 'Pill', 'medicine|tablet|syrup|pharmac|medical'), sub('Vitamins', 'Leaf', 'vitamin|supplement|protein|immunity'), sub('Baby Care', 'Baby', 'baby|diaper'), sub('First Aid', 'BriefcaseMedical', 'first aid|bandage|antiseptic'),
    sub('Devices', 'HeartPulse', 'bp\\b|glucose|thermometer|oximeter|monitor'), sub('Personal Care', 'Bath', 'personal care|soap|sanit|hygiene|skin'),
  ] },
  { slugs: ['hospitals', 'hospital', 'healthcare-services'], subs: [
    sub('Doctors', 'Stethoscope', 'doctor|physician|general medicine|clinic'), sub('Dentists', 'Smile', 'dent'), sub('Children', 'Baby', 'child|paediatr|pediatr'), sub('Women', 'HeartPulse', 'gyn|matern|pregnan'),
    sub('Eye Care', 'Eye', 'eye|optic|ophthal'), sub('Skin', 'Sparkles', 'skin|dermat'), sub('Bones and Joints', 'Bone', 'ortho|bone|physio'), sub('Lab Tests', 'Microscope', 'lab\\b|diagnos|blood test|scan'),
  ] },
  { slugs: ['dentists'], subs: [
    sub('Check-up', 'Stethoscope', 'check|consult'), sub('Braces', 'Smile', 'brace|orthodon|align'), sub('Root Canal', 'Syringe', 'root canal|filling'), sub('Implants', 'Bone', 'implant|crown|denture'), sub('Whitening', 'Sparkles', 'whiten|clean|scaling'),
  ] },
  { slugs: ['electronics', 'home-appliances'], subs: [
    sub('TVs', 'Tv', 'tv\\b|television'), sub('ACs', 'AirVent', 'ac\\b|air ?condition'), sub('Fridges', 'Refrigerator', 'fridge|refrigerator'), sub('Washing Machines', 'WashingMachine', 'washing'),
    sub('Mobiles', 'Smartphone', 'mobile|phone|galaxy'), sub('Laptops', 'Laptop', 'laptop|computer|macbook'), sub('Audio', 'Headphones', 'audio|speaker|headphone|earbud|soundbar'), sub('Kitchen', 'Microwave', 'mixer|grinder|microwave|oven|kettle|induction'),
  ] },
  { slugs: ['mobile-phones'], subs: [
    sub('Smartphones', 'Smartphone', 'phone|galaxy|5g|mobile'), sub('Chargers', 'PlugZap', 'charger|cable|power ?bank'), sub('Covers', 'ShieldCheck', 'cover|case\\b|screen guard|tempered'), sub('Earphones', 'Headphones', 'ear|headphone|headset'), sub('Repair', 'Wrench', 'repair|screen replace|service'),
  ] },
  { slugs: ['fashion', 'clothes'], subs: [
    sub('Sarees', 'Gem', 'sare+|saree|sari|silk|handloom'), sub('Women', 'Flower2', 'women|ladies|kurti|dress|lehenga'), sub('Men', 'Shirt', 'men\\b|mens|shirt|kurta|trouser|jean'), sub('Kids', 'Baby', 'kid|child|baby|boys|girls'),
    sub('Footwear', 'Footprints', 'footwear|shoe|sandal|slipper'), sub('Jewellery', 'Crown', 'jewel|gold|necklace|bangle|earring'), sub('Bags', 'Backpack', 'bag|purse|wallet'), sub('Tailors', 'Scissors', 'tailor|stitch|alter|boutique|blouse'),
  ] },
  { slugs: ['footwear'], subs: [
    sub('Men', 'Footprints', 'men\\b|mens'), sub('Women', 'Flower2', 'women|ladies|heel'), sub('Kids', 'Baby', 'kid|school|child'), sub('Sports', 'Dumbbell', 'sport|running|sneaker'), sub('Sandals', 'Sun', 'sandal|slipper|flip'),
  ] },
  { slugs: ['home-decor'], subs: [
    sub('Sofas', 'Sofa', 'sofa|couch|recliner'), sub('Beds', 'BedDouble', 'bed\\b|cot\\b|mattress|wardrobe'), sub('Tables', 'Armchair', 'table|chair|desk|dining'), sub('Lights', 'Lamp', 'lamp|light|chandelier'),
    sub('Curtains', 'Blinds', 'curtain|blind|bedsheet|cushion|furnishing'), sub('Kitchens', 'CookingPot', 'kitchen'), sub('Interiors', 'PencilRuler', 'interior|design'), sub('Decor', 'Palette', 'decor|brass|vase|wall art|handicraft'),
  ] },
  { slugs: ['real-estate'], subs: [
    sub('Flats', 'Building2', 'flat|apartment|bhk'), sub('Houses', 'House', 'house|villa|independent'), sub('Plots', 'LandPlot', 'plot|land|layout'), sub('Rentals', 'KeyRound', 'rent|lease'), sub('Shops and Offices', 'Store', 'commercial|office space|shop for|co-?working'), sub('Agents', 'Users', 'agent|broker|advisor|consult'),
  ] },
  { slugs: ['hotels', 'pg-hostels'], subs: [
    sub('Hotels', 'Hotel', 'hotel|rooms?\\b|suite'), sub('Lodges', 'BedDouble', 'lodge'), sub('PG for Men', 'User', 'men\\b|boys|gents'), sub('PG for Women', 'UserRound', 'women|girls|ladies'), sub('Hostels', 'Building2', 'hostel'), sub('Function Halls', 'PartyPopper', 'function|hall|banquet|convention'),
  ] },
  { slugs: ['contractors', 'construction'], subs: [
    sub('Builders', 'BrickWall', 'build|civil|construct|mason'), sub('Interiors', 'PencilRuler', 'interior'), sub('Electrical', 'Zap', 'electric'), sub('Plumbing', 'Droplets', 'plumb'), sub('Waterproofing', 'Umbrella', 'waterproof|damp'), sub('Tiles and Marble', 'Grid2x2', 'tile|marble|granite|floor'), sub('Welding', 'Flame', 'weld|fabricat|grill|gate'),
  ] },
  { slugs: ['painters-waterproofing', 'carpentry-woodwork', 'pest-control'], subs: [
    sub('Painting', 'PaintRoller', 'paint'), sub('Waterproofing', 'Umbrella', 'waterproof|damp|leak'), sub('Furniture', 'Armchair', 'furniture|wardrobe|cupboard'), sub('Doors and Locks', 'DoorOpen', 'door|lock|hinge'), sub('Pest Control', 'Bug', 'pest|termite|mosquito|cockroach'),
  ] },
  { slugs: ['packers-movers'], subs: [
    sub('House Shifting', 'House', 'house|home|household'), sub('Office Shifting', 'Building2', 'office'), sub('Vehicle Transport', 'Car', 'vehicle|car\\b|bike'), sub('Mini Trucks', 'Truck', 'truck|tempo|goods'), sub('Storage', 'Warehouse', 'storage|warehouse'),
  ] },
  { slugs: ['wedding-planning', 'event-organisers'], subs: [
    sub('Decoration', 'Flower2', 'decor|flower|stage|balloon'), sub('Photography', 'Camera', 'photo|video|camera'), sub('Catering', 'ChefHat', 'cater|food'), sub('Function Halls', 'Hotel', 'hall|venue|banquet'), sub('Music and DJ', 'Music', 'dj\\b|music|band|sound'),
    sub('Birthday', 'Cake', 'birthday|party'), sub('Bridal Makeup', 'Gem', 'bridal|makeup'), sub('Invitations', 'Mail', 'invit|card'),
  ] },
  { slugs: ['flexi-printing', 'flex-printing', 'flexi', 'printing'], subs: [
    sub('Flexi Banners', 'Flag', 'flex|banner'), sub('Boards', 'RectangleHorizontal', 'board|signage|hoarding|glow'), sub('Posters', 'Image', 'poster|pamphlet|leaflet|flyer|brochure'), sub('Visiting Cards', 'IdCard', 'visiting|business card|id card'),
    sub('Wedding Cards', 'Mail', 'wedding|invitation'), sub('Stickers', 'Sticker', 'sticker|label|vinyl'), sub('T-Shirts and Mugs', 'Shirt', 't-?shirt|mug|gift'), sub('Xerox and Prints', 'Printer', 'xerox|photocop|print'),
  ] },
  { slugs: ['education', 'driving-schools'], subs: [
    sub('Tuition', 'BookOpen', 'tuition|tutor|home class'), sub('Coaching', 'GraduationCap', 'coach|neet|jee|eamcet|exam'), sub('Schools', 'School', 'school|college|play ?school'), sub('Computer', 'Monitor', 'computer|coding|software|tally'),
    sub('Languages', 'Languages', 'english|spoken|language|hindi'), sub('Music and Dance', 'Music', 'music|dance|guitar|singing'), sub('Driving', 'Car', 'driving|driver'), sub('Books', 'Library', 'book|stationer'),
  ] },
  { slugs: ['loans', 'professional-services'], subs: [
    sub('Accountants', 'Calculator', 'account|audit|book ?keep'), sub('Tax and GST', 'ReceiptText', 'tax|gst|itr'), sub('Loans', 'Landmark', 'loan|finance|credit'), sub('Insurance', 'ShieldCheck', 'insur|lic\\b'), sub('Lawyers', 'Scale', 'law|advocate|legal|notary'),
    sub('Designers', 'PencilRuler', 'design|architect'), sub('Printing', 'Printer', 'print|xerox|photocop'), sub('Websites', 'Monitor', 'web|software|digital|marketing'),
  ] },
  { slugs: ['automotive', 'auto-mechanics'], subs: [
    sub('Car Service', 'Car', 'car\\b|cars'), sub('Bike Service', 'Bike', 'bike|scooter|two.?wheel'), sub('Tyres', 'CircleDot', 'tyre|tire|puncture|wheel'), sub('Batteries', 'BatteryCharging', 'batter'), sub('Car Wash', 'SprayCan', 'wash|detail|polish'), sub('Spare Parts', 'Cog', 'spare|parts|accessor'), sub('Towing', 'Truck', 'tow|breakdown|roadside'),
  ] },
  { slugs: ['pet-shops'], subs: [
    sub('Dogs', 'Dog', 'dog|puppy'), sub('Cats', 'Cat', 'cat\\b|cats|kitten'), sub('Fish', 'Fish', 'fish|aquarium'), sub('Birds', 'Bird', 'bird|parrot'), sub('Pet Food', 'Bone', 'food|treat'), sub('Grooming', 'Scissors', 'groom|bath'), sub('Vets', 'Stethoscope', 'vet'),
  ] },
  { slugs: ['gym'], subs: [
    sub('Gyms', 'Dumbbell', 'gym|strength|weight'), sub('Yoga', 'PersonStanding', 'yoga|meditat|pilates'), sub('Zumba', 'Music', 'zumba|aerobic|dance'), sub('Personal Trainers', 'User', 'trainer|personal train'), sub('Swimming', 'Waves', 'swim'), sub('Martial Arts', 'Swords', 'karate|martial|boxing|taekwondo'),
  ] },
  { slugs: ['beauty-stores', 'beauty-products'], subs: [
    sub('Skin Care', 'Sparkles', 'skin|cream|serum|face wash|sunscreen'), sub('Makeup', 'Brush', 'make ?up|lipstick|kajal|foundation'), sub('Hair Care', 'Scissors', 'hair|shampoo|oil\\b'), sub('Perfumes', 'SprayCan', 'perfume|fragrance|attar|deo'), sub('Nails', 'Hand', 'nail'), sub('Bath', 'Bath', 'soap|bath|body wash'),
  ] },
  { slugs: ['astrology'], subs: [
    sub('Horoscope', 'Moon', 'horoscope|jathak|kundli|birth chart'), sub('Vastu', 'Compass', 'vas(?:t|th)u'), sub('Numerology', 'Calculator', 'numerolog'), sub('Palm Reading', 'Hand', 'palm'), sub('Pooja', 'Flame', 'poo?ja|pandit|homam'), sub('Gemstones', 'Gem', 'gem|stone|rudraksh'),
  ] },
  { slugs: ['solar-inverter-services', 'cctv-security'], subs: [
    sub('Solar Panels', 'Sun', 'solar'), sub('Inverters', 'BatteryCharging', 'inverter|ups\\b'), sub('Batteries', 'Zap', 'batter'), sub('CCTV', 'Cctv', 'cctv|camera'), sub('Door Locks', 'Fingerprint', 'lock|biometric|access'), sub('Alarms', 'Siren', 'alarm|security'),
  ] },
];

const slugOf = (name: string) => name.trim().toLowerCase().replace(/&/g, ' ').replace(/\band\b/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Names used in the database that differ from the slug. */
const NAMES: Record<string, string> = {
  'electronics-appliances': 'electronics', 'pharmacy-wellness': 'pharmacy', 'grocery-supermarkets': 'grocery', 'restaurants-dining': 'restaurants', 'fashion-footwear': 'fashion',
  'home-decor-furniture': 'home-decor', 'ac-appliance-repair': 'ac-repair', 'home-cleaning': 'cleaning', 'automotive-service': 'automotive', 'health-clinics': 'hospitals', 'event-wedding': 'wedding-planning',
  'finance-advisory': 'loans', 'cctv-security-systems': 'cctv-security', 'car-bike-mechanics': 'auto-mechanics', 'gym-fitness': 'gym',
};
const familyOf = (category: string) => {
  const slug = slugOf(category);
  return slug ? FAMILIES.find((family) => family.slugs.includes(NAMES[slug] || slug)) : undefined;
};

/** An admin's version of one subcategory. `words` are extra search words, separated by commas. */
export interface SavedSubcategory { slug: string; name: string; icon: string; words: string; active: boolean }
/** Keyed by categoryKey. A category that is not here uses the built-in list. */
export type SavedSubcategories = Record<string, SavedSubcategory[]>;

/** Categories in one family share one list. */
export const categoryKey = (category: string) => familyOf(category)?.slugs[0] || slugOf(category);
export const subcategorySlug = slugOf;
export const isBuiltIn = (category: string, slug: string) => Boolean(familyOf(category)?.subs.some((row) => row.slug === slug));

/** The whole list for the admin, hidden ones included. */
export const savedListOf = (category: string, saved: SavedSubcategories): SavedSubcategory[] =>
  saved[categoryKey(category)] || (familyOf(category)?.subs || []).map(({ slug, name, icon }) => ({ slug, name, icon, words: '', active: true }));

const escaped = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export function subcategoriesOf(category: string, saved: SavedSubcategories = {}): Subcategory[] {
  const builtIn = familyOf(category)?.subs || [];
  const list = saved[categoryKey(category)];
  if (!list) return builtIn;
  return list.filter((row) => row.active).map((row) => {
    const original = builtIn.find((item) => item.slug === row.slug);
    // "Sherwanis" also finds "sherwani".
    const words = [...row.words.split(','), ...(original ? [] : [row.name.replace(/s$/i, '')])].map((word) => word.trim()).filter(Boolean).map(escaped);
    return { slug: row.slug, name: row.name, icon: row.icon, words: new RegExp([original?.words.source, words.length ? `\\b(?:${words.join('|')})` : ''].filter(Boolean).join('|'), 'i') };
  });
}

/** "Beauty & Salon" and "Beauty & Spa" are one category to a customer, and an electrician is a home service. */
export function sameCategory(chosen: string, listed: string) {
  const family = familyOf(chosen);
  if (!family || !listed) return false;
  return family === familyOf(listed) || (family.slugs.includes('home-services') && !familyOf(listed)?.slugs.includes('electronics') && family.subs.some((row) => row.words.test(listed)));
}

/** Icons of the subcategories whose words match a name, then those of its category. */
export function iconsFor(name: string, category = ''): string[] {
  // "Pet food" is closer to the pet list than to restaurants, and "Bike showroom" to the bike.
  const said = slugOf(name).split('-');
  const near = (family: Family, icon: string) => Number(said.includes(icon.toLowerCase().replace(/\d/g, ''))) * 2 + Number(family.slugs.some((slug) => said.includes(slug.split('-')[0])));
  const matches = name ? FAMILIES.flatMap((family) => family.subs.filter((row) => row.words.test(name)).map((row) => ({ icon: row.icon, near: near(family, row.icon) }))).sort((x, y) => y.near - x.near) : [];
  const siblings = familyOf(category || name)?.subs || [];
  return [...new Set([...matches, ...siblings].map((row) => row.icon))];
}
