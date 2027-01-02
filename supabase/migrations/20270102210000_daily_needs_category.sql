-- Kirana stores, vegetables, fruits and milk, as the first category.
INSERT INTO public.categories (slug, name, category_type, icon_name, display_order, is_active)
VALUES ('daily-needs', 'Daily Needs', 'shop', 'ShoppingBasket', 0, true)
ON CONFLICT (slug) DO UPDATE SET is_active = true;
