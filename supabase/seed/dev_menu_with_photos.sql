-- MYFU Café drink menu (from the owner's own menu list and photos).
-- Items WITHOUT a known price are created INACTIVE at 0.00. The owner sets the price in
-- Owner settings > Products, then turns the item on. No prices were invented.
insert into public.categories(name, sort_order) values ('Iced Coffee',1),('Sparkling',2),('Chocolate and Matcha',3) on conflict (name) do nothing;
insert into public.products(code,name,category_id,price,icon,image,active)
select v.code, v.name, c.id, v.price, '☕', v.img, v.price > 0
from (values
 ('MC02','Comfort Latte','Iced Coffee',0,'/img/products/comfort-latte.jpg'),
 ('MC03','Energy Kick Strong Espresso','Iced Coffee',0,'/img/products/energy-kick.jpg'),
 ('MC04','Mocha Mood','Iced Coffee',0,'/img/products/mocha-mood.jpg'),
 ('MC05','Vanilla Calm','Iced Coffee',0,'/img/products/vanilla-calm.jpg'),
 ('MC07','MYFU Signature Blend','Iced Coffee',0,'/img/products/signature-blend.jpg'),
 ('SP01','Sparkling Citrus','Sparkling',0,'/img/products/sparkling-citrus.jpg'),
 ('SP02','Strawberry Fizz','Sparkling',0,'/img/products/strawberry-fizz.jpg'),
 ('SP03','Blue Ocean Soda - M','Sparkling',79,'/img/products/blue-ocean-soda.jpg'),
 ('SP04','Blue Ocean Soda - L','Sparkling',99,'/img/products/blue-ocean-soda.jpg'),
 ('CM01','Choco Chill - M','Chocolate and Matcha',89,'/img/products/choco-chill.jpg'),
 ('CM02','Choco Chill - L','Chocolate and Matcha',109,'/img/products/choco-chill.jpg'),
 ('CM03','Matcha Calm - M','Chocolate and Matcha',99,'/img/products/matcha-calm.jpg'),
 ('CM04','Matcha Calm - L','Chocolate and Matcha',119,'/img/products/matcha-calm.jpg')
) as v(code,name,cat,price,img) join public.categories c on c.name = v.cat
on conflict (code) do nothing;
