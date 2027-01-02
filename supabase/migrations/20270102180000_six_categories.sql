-- Needora offers six categories. The others are switched off, not deleted, so the admin can bring one back.
UPDATE public.categories SET name = 'Electronics', icon_name = 'Tv', display_order = 5 WHERE slug = 'electronics';
UPDATE public.categories SET name = 'Restaurants', icon_name = 'Utensils', display_order = 1 WHERE slug = 'restaurants';
UPDATE public.categories SET name = 'Hospitals', slug = 'hospitals', icon_name = 'Stethoscope', category_type = 'service', display_order = 2
  WHERE slug = 'hospital' AND NOT EXISTS (SELECT 1 FROM public.categories WHERE slug = 'hospitals');
UPDATE public.categories SET name = 'Beauty Parlour', slug = 'beauty-parlour', icon_name = 'Scissors', display_order = 6
  WHERE slug = 'beauty-salon' AND NOT EXISTS (SELECT 1 FROM public.categories WHERE slug = 'beauty-parlour');
INSERT INTO public.categories (slug, name, category_type, icon_name, display_order, is_active) VALUES
  ('restaurants', 'Restaurants', 'shop', 'Utensils', 1, true), ('hospitals', 'Hospitals', 'service', 'Stethoscope', 2, true),
  ('flexi-printing', 'Flexi Printing', 'shop', 'Printer', 3, true), ('education', 'Education', 'service', 'GraduationCap', 4, true),
  ('electronics', 'Electronics', 'shop', 'Tv', 5, true), ('beauty-parlour', 'Beauty Parlour', 'service', 'Scissors', 6, true)
ON CONFLICT (slug) DO UPDATE SET is_active = true;
UPDATE public.categories SET is_active = false
  WHERE slug NOT IN ('restaurants', 'hospitals', 'flexi-printing', 'education', 'electronics', 'beauty-parlour') AND is_active;
