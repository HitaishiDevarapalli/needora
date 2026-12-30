/** Things most local shops sell, so an owner can tick them instead of typing. The owner always fills in the price. */
export interface ReadyList { id: string; title: string; match: RegExp; groups: { title: string; items: string[] }[] }

export const READY_LISTS: ReadyList[] = [
  {
    id: 'kirana', title: 'Kirana and grocery', match: /grocer|supermarket|kirana|general/i,
    groups: [
      { title: 'Rice, atta and dal', items: ['Sona Masoori rice 1 kg', 'Basmati rice 1 kg', 'Idli rice 1 kg', 'Wheat atta 1 kg', 'Maida 1 kg', 'Bombay rava 500 g', 'Besan 500 g', 'Toor dal 1 kg', 'Moong dal 1 kg', 'Urad dal 1 kg', 'Chana dal 1 kg', 'Poha 500 g'] },
      { title: 'Oil, salt and spices', items: ['Sunflower oil 1 litre', 'Groundnut oil 1 litre', 'Ghee 500 ml', 'Salt 1 kg', 'Sugar 1 kg', 'Jaggery 1 kg', 'Chilli powder 100 g', 'Turmeric powder 100 g', 'Coriander powder 100 g', 'Garam masala packet', 'Mustard seeds 100 g', 'Cumin seeds 100 g', 'Tamarind 250 g'] },
      { title: 'Milk, tea and breakfast', items: ['Milk packet 500 ml', 'Curd packet 500 g', 'Eggs, tray of 30', 'Egg, single', 'Bread packet', 'Tea powder 250 g', 'Coffee powder 50 g', 'Butter 100 g', 'Corn flakes packet'] },
      { title: 'Biscuits, snacks and drinks', items: ['Chocolates and toffees', 'Biscuit packet', 'Chips packet', 'Namkeen packet', 'Noodles packet', 'Cake piece', 'Soft drink bottle 250 ml', 'Soft drink bottle 1 litre', 'Water bottle 1 litre', 'Fruit juice packet'] },
      { title: 'Soap and cleaning', items: ['Shampoo sachet', 'Bath soap', 'Detergent soap', 'Detergent powder 1 kg', 'Dish wash bar', 'Dish wash liquid', 'Toothpaste', 'Toothbrush', 'Hair oil bottle', 'Floor cleaner 500 ml', 'Toilet cleaner 500 ml', 'Mosquito coil', 'Agarbatti packet', 'Matchbox', 'Sanitary pads packet'] },
      { title: 'Vegetables', items: ['Onions 1 kg', 'Potatoes 1 kg', 'Tomatoes 1 kg', 'Green chillies 250 g', 'Garlic 250 g', 'Ginger 250 g', 'Lemons, each', 'Coconut, each'] },
    ],
  },
  {
    id: 'salon', title: 'Salon and beauty shop', match: /salo+n|beauty|cosmetic/i,
    groups: [
      { title: 'Hair', items: ['Shampoo bottle', 'Conditioner', 'Hair oil', 'Hair colour packet', 'Henna packet', 'Hair serum', 'Hair gel', 'Comb', 'Hair clips'] },
      { title: 'Face and skin', items: ['Face wash', 'Face cream', 'Sunscreen', 'Body lotion', 'Face pack', 'Kajal', 'Lipstick', 'Compact powder', 'Nail polish', 'Bindi packet', 'Perfume'] },
      { title: 'Shaving', items: ['Razor', 'Shaving cream', 'After shave lotion', 'Beard oil', 'Trimmer'] },
    ],
  },
  {
    id: 'electrical', title: 'Electrical and mobile shop', match: /electr|mobile|applian/i,
    groups: [
      { title: 'Electrical', items: ['LED bulb 9 W', 'LED tube light', 'Switch', 'Socket', 'Extension box', 'Wire, per metre', 'Insulation tape', 'Ceiling fan', 'Table fan', 'Iron box', 'Mixer grinder', 'Electric kettle', 'Batteries AA, pair'] },
      { title: 'Mobile', items: ['Charging cable', 'Mobile charger', 'Earphones', 'Bluetooth earbuds', 'Power bank', 'Tempered glass', 'Mobile back cover', 'Memory card 32 GB', 'Pen drive 32 GB'] },
    ],
  },
  {
    id: 'stationery', title: 'Stationery and fancy shop', match: /station|book|fancy|gift|toy/i,
    groups: [
      { title: 'Stationery', items: ['Pen', 'Pencil', 'Eraser', 'Sharpener', 'Scale', 'Notebook 100 pages', 'Notebook 200 pages', 'Geometry box', 'Colour pencils', 'Sketch pens', 'Glue stick', 'Chart paper', 'A4 paper bundle', 'File folder', 'Xerox, per page'] },
      { title: 'Fancy and gifts', items: ['Bangles set', 'Earrings', 'Hair band', 'Key chain', 'Greeting card', 'Gift wrap sheet', 'Balloon packet', 'Birthday candles', 'Soft toy', 'Toy car'] },
    ],
  },
  {
    id: 'clothes', title: 'Clothes and footwear', match: /cloth|fashion|footwear|textile/i,
    groups: [
      { title: 'Clothes', items: ['Cotton saree', 'Silk saree', 'Kurti', 'Leggings', 'Dupatta', 'Nightwear', 'Men’s shirt', 'Men’s T-shirt', 'Men’s trousers', 'Jeans', 'Lungi', 'Towel', 'Handkerchief', 'Children’s frock', 'Children’s T-shirt', 'School uniform set', 'Socks, pair'] },
      { title: 'Footwear', items: ['Rubber slippers', 'Sandals', 'Sports shoes', 'Formal shoes', 'School shoes'] },
    ],
  },
  {
    id: 'food', title: 'Tiffin centre and restaurant', match: /restaurant|dining|food|tiffin|baker/i,
    groups: [
      { title: 'Tiffins', items: ['Idli plate', 'Vada plate', 'Plain dosa', 'Masala dosa', 'Onion dosa', 'Pesarattu', 'Upma', 'Poori plate', 'Mysore bajji'] },
      { title: 'Meals', items: ['Veg meals', 'Curd rice', 'Lemon rice', 'Veg fried rice', 'Veg biryani', 'Egg biryani', 'Chicken biryani', 'Chicken curry', 'Chapati, each', 'Parotta, each'] },
      { title: 'Drinks', items: ['Tea', 'Coffee', 'Buttermilk', 'Lassi', 'Lemon soda', 'Fresh juice'] },
    ],
  },
];
