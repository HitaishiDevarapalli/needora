'use client';

import { Flag, IdCard, Image as ImageIcon, RectangleHorizontal, Sticker, Ambulance, Beef, Book, Bus, Cross, Drumstick, Egg, Factory, Flower, Fuel, Gamepad2, Gavel, Gift, Glasses, Guitar, HardHat, Heart, Hospital, Key, MapPin, Newspaper, Pencil, Plane, Recycle, ShoppingBag, ShoppingBasket, Sprout, Star, Tent, Ticket, Tractor, Trees, Wallet, WandSparkles, Watch, AirVent, Apple, Armchair, Baby, Backpack, Bath, BatteryCharging, BedDouble, Bike, Bird, Blinds, Bone, BookOpen, BrickWall, BriefcaseMedical, Brush, Bug, Building2, Cable, Cake, CakeSlice, Calculator, Camera, Candy, Car, Carrot, Cat, Cctv, ChefHat, CircleDot, Coffee, Cog, Compass, Container, Cookie, CookingPot, Crown, Dog, DoorOpen, Droplets, Dumbbell, Eye, Fan, Fingerprint, Fish, Flame, Flower2, Footprints, Gem, GraduationCap, Grid2x2, Hammer, Hand, Headphones, HeartPulse, Hotel, House, IceCreamCone, KeyRound, Lamp, LandPlot, Landmark, Languages, Laptop, Leaf, Library, Mail, Microscope, Microwave, Milk, Monitor, Moon, Music, PaintRoller, Palette, PartyPopper, PencilRuler, PersonStanding, Pill, Pizza, PlugZap, Printer, ReceiptText, Refrigerator, Scale, School, Scissors, ShieldCheck, Shirt, ShoppingCart, Siren, Smartphone, Smile, Sofa, Soup, Sparkles, SprayCan, Stethoscope, Store, Sun, Swords, Syringe, ToggleRight, Truck, Tv, Umbrella, User, UserRound, Users, Utensils, Warehouse, WashingMachine, Waves, Wheat, Wrench, Zap, LayoutGrid, type LucideIcon } from 'lucide-react';
import type { Subcategory } from '@/lib/catalog/subcategories';
import styles from './SubcategoryRow.module.css';

const ICONS: Record<string, LucideIcon> = { Flag, IdCard, Image: ImageIcon, RectangleHorizontal, Sticker, Ambulance, Beef, Book, Bus, Cross, Drumstick, Egg, Factory, Flower, Fuel, Gamepad2, Gavel, Gift, Glasses, Guitar, HardHat, Heart, Hospital, Key, MapPin, Newspaper, Pencil, Plane, Recycle, ShoppingBag, ShoppingBasket, Sprout, Star, Tent, Ticket, Tractor, Trees, Wallet, WandSparkles, Watch, AirVent, Apple, Armchair, Baby, Backpack, Bath, BatteryCharging, BedDouble, Bike, Bird, Blinds, Bone, BookOpen, BrickWall, BriefcaseMedical, Brush, Bug, Building2, Cable, Cake, CakeSlice, Calculator, Camera, Candy, Car, Carrot, Cat, Cctv, ChefHat, CircleDot, Coffee, Cog, Compass, Container, Cookie, CookingPot, Crown, Dog, DoorOpen, Droplets, Dumbbell, Eye, Fan, Fingerprint, Fish, Flame, Flower2, Footprints, Gem, GraduationCap, Grid2x2, Hammer, Hand, Headphones, HeartPulse, Hotel, House, IceCreamCone, KeyRound, Lamp, LandPlot, Landmark, Languages, Laptop, Leaf, Library, Mail, Microscope, Microwave, Milk, Monitor, Moon, Music, PaintRoller, Palette, PartyPopper, PencilRuler, PersonStanding, Pill, Pizza, PlugZap, Printer, ReceiptText, Refrigerator, Scale, School, Scissors, ShieldCheck, Shirt, ShoppingCart, Siren, Smartphone, Smile, Sofa, Soup, Sparkles, SprayCan, Stethoscope, Store, Sun, Swords, Syringe, ToggleRight, Truck, Tv, Umbrella, User, UserRound, Users, Utensils, Warehouse, WashingMachine, Waves, Wheat, Wrench, Zap, Storefront: Store };

/** An admin picks "Storefront": "Store" is what the database holds when nobody chose. */
export const SUBCATEGORY_ICONS = Object.keys(ICONS).filter((name) => name !== 'Store').sort();
export const isIcon = (name: string) => name in ICONS;
export function SubcategoryIcon({ name, size }: { name: string; size?: number }) {
  const Icon = ICONS[name] || LayoutGrid;
  return <Icon size={size} aria-hidden="true" />;
}

/** Round pictures under a category name; one is always chosen. */
export default function SubcategoryRow({ items, value, onChange, imageOf }: { items: Subcategory[]; value: string; onChange: (slug: string) => void; imageOf?: (item: Subcategory) => string | undefined }) {
  return (
    <div className={styles.row} role="group" aria-label="Choose a type">
      {[null, ...items].map((item) => {
        const { slug, name, icon } = item || { slug: '', name: 'All', icon: '' };
        const image = item && imageOf?.(item);
        return (
          <button key={slug || 'all'} type="button" aria-pressed={value === slug} onClick={() => onChange(slug)}>
            <span>{image ? <img src={image} alt="" loading="lazy" /> : <SubcategoryIcon name={icon} />}</span>
            {name}
          </button>
        );
      })}
    </div>
  );
}
