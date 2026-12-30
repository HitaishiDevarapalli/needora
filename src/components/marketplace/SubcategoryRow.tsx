'use client';

import { AirVent, Apple, Armchair, Baby, Backpack, Bath, BatteryCharging, BedDouble, Bike, Bird, Blinds, Bone, BookOpen, BrickWall, BriefcaseMedical, Brush, Bug, Building2, Cable, Cake, CakeSlice, Calculator, Camera, Candy, Car, Carrot, Cat, Cctv, ChefHat, CircleDot, Coffee, Cog, Compass, Container, Cookie, CookingPot, Crown, Dog, DoorOpen, Droplets, Dumbbell, Eye, Fan, Fingerprint, Fish, Flame, Flower2, Footprints, Gem, GraduationCap, Grid2x2, Hammer, Hand, Headphones, HeartPulse, Hotel, House, IceCreamCone, KeyRound, Lamp, LandPlot, Landmark, Languages, Laptop, Leaf, Library, Mail, Microscope, Microwave, Milk, Monitor, Moon, Music, PaintRoller, Palette, PartyPopper, PencilRuler, PersonStanding, Pill, Pizza, PlugZap, Printer, ReceiptText, Refrigerator, Scale, School, Scissors, ShieldCheck, Shirt, ShoppingCart, Siren, Smartphone, Smile, Sofa, Soup, Sparkles, SprayCan, Stethoscope, Store, Sun, Swords, Syringe, ToggleRight, Truck, Tv, Umbrella, User, UserRound, Users, Utensils, Warehouse, WashingMachine, Waves, Wheat, Wrench, Zap, LayoutGrid, type LucideIcon } from 'lucide-react';
import type { Subcategory } from '@/lib/catalog/subcategories';
import styles from './SubcategoryRow.module.css';

const ICONS: Record<string, LucideIcon> = { AirVent, Apple, Armchair, Baby, Backpack, Bath, BatteryCharging, BedDouble, Bike, Bird, Blinds, Bone, BookOpen, BrickWall, BriefcaseMedical, Brush, Bug, Building2, Cable, Cake, CakeSlice, Calculator, Camera, Candy, Car, Carrot, Cat, Cctv, ChefHat, CircleDot, Coffee, Cog, Compass, Container, Cookie, CookingPot, Crown, Dog, DoorOpen, Droplets, Dumbbell, Eye, Fan, Fingerprint, Fish, Flame, Flower2, Footprints, Gem, GraduationCap, Grid2x2, Hammer, Hand, Headphones, HeartPulse, Hotel, House, IceCreamCone, KeyRound, Lamp, LandPlot, Landmark, Languages, Laptop, Leaf, Library, Mail, Microscope, Microwave, Milk, Monitor, Moon, Music, PaintRoller, Palette, PartyPopper, PencilRuler, PersonStanding, Pill, Pizza, PlugZap, Printer, ReceiptText, Refrigerator, Scale, School, Scissors, ShieldCheck, Shirt, ShoppingCart, Siren, Smartphone, Smile, Sofa, Soup, Sparkles, SprayCan, Stethoscope, Store, Sun, Swords, Syringe, ToggleRight, Truck, Tv, Umbrella, User, UserRound, Users, Utensils, Warehouse, WashingMachine, Waves, Wheat, Wrench, Zap };

/** Round pictures under a category name; one is always chosen. */
export default function SubcategoryRow({ items, value, onChange }: { items: Subcategory[]; value: string; onChange: (slug: string) => void }) {
  return (
    <div className={styles.row} role="group" aria-label="Choose a type">
      {[{ slug: '', name: 'All', icon: '' }, ...items].map(({ slug, name, icon }) => {
        const Icon = ICONS[icon] || LayoutGrid;
        return (
          <button key={slug || 'all'} type="button" aria-pressed={value === slug} onClick={() => onChange(slug)}>
            <span><Icon aria-hidden="true" /></span>
            {name}
          </button>
        );
      })}
    </div>
  );
}
