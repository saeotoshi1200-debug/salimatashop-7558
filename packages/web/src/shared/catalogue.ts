export const categories = [
  ['vetements','Vêtements'], ['pagnes','Pagnes'], ['dentelles','Dentelles'], ['bazin','Bazin'],
  ['bijoux','Chaînes'], ['montres','Montres'], ['rideaux','Rideaux'], ['draps','Draps'],
] as const;
export type Category = typeof categories[number][0];
export type Product = { id: string; name: string; category: Category; image: string; price: number; color: string; options: string[]; optionLabel?: string | null; description: string; fresh?: boolean; best?: boolean; demo?: boolean; available?: boolean };
export const products: Product[] = [
  {id:'pagne-soleil',name:'Pagne Wax Soleil',category:'pagnes',image:'wax',price:12000,color:'Orange et brun',options:['Coupon 6 yards'],description:'Un wax aux motifs géométriques et aux tons chauds. À transformer en jupe, en robe ou à porter noué à la taille.',fresh:true},
  {id:'bazin-emeraude',name:'Bazin Riche Émeraude',category:'bazin',image:'bazin',price:25000,color:'Vert émeraude',options:['Coupon 5 mètres'],description:'Un bazin vert profond au motif ton sur ton. Son fini légèrement brillant met en valeur les coupes et les broderies de vos tenues de fête.',fresh:true},
  {id:'dentelle-ivoire',name:'Dentelle Fleur d’Ivoire',category:'dentelles',image:'dentelle',price:18000,color:'Ivoire',options:['Coupon 3 mètres'],description:'Une dentelle ivoire à motifs floraux pour les tenues de cérémonie. Ses bords ouvragés font aussi de jolies finitions de manches.',fresh:true},
  {id:'robe-naya',name:'Robe Naya',category:'vetements',image:'robe',price:35000,color:'Vert profond',options:['S','M','L','XL'],optionLabel:'Taille',description:'Une robe de cérémonie aux volumes sculptés et au buste brodé. Le vert profond du tissu contraste avec les détails dorés.',best:true},
  {id:'chaine-luna',name:'Chaîne Luna',category:'bijoux',image:'collier',price:8500,color:'Doré',options:['Taille unique'],description:'Une chaîne dorée fine à porter seule ou à superposer à vos bijoux préférés.',best:true},
  {id:'montre-ambre',name:'Montre Ambre',category:'montres',image:'montre',price:15000,color:'Doré rosé',options:['Taille unique'],description:'Un cadran ovale et un bracelet maillé couleur or rosé. Une montre discrète à porter au quotidien ou avec une tenue de fête.',best:true},
  {id:'rideaux-sable',name:'Rideaux Sable',category:'rideaux',image:'rideaux',price:22000,color:'Beige sable',options:['140 × 240 cm','140 × 260 cm'],optionLabel:'Dimensions',description:'Deux panneaux beige sable au tombé souple. Leur texture apporte de la chaleur à la pièce et filtre doucement la lumière.',best:true},
  {id:'draps-nuage',name:'Parure de draps Nuage',category:'draps',image:'draps',price:26000,color:'Beige et crème',options:['140 × 190 cm','160 × 200 cm'],optionLabel:'Dimensions du lit',description:'Une parure de draps dans des tons beige et crème, facile à associer aux autres textiles de la chambre.'},
  {id:'boubou-solaire',name:'Boubou Solaire',category:'vetements',image:'boubou',price:39000,color:'Jaune safran',options:['S / M','L / XL'],optionLabel:'Taille',description:'Une coupe ample et une teinte safran lumineuse. À porter avec des accessoires dorés pour les grandes occasions.'},
];
export const money = (amount: number) => `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`;
export const image = (p: Pick<Product, 'image'>) => p.image.startsWith("https://") ? p.image : `/images/${p.image}.webp`;
export const productUrl = (p: Product) => `/produit/${p.id}`;
export const catalogUrl = (category?: string) => category ? `/catalogue?collection=${category}` : '/catalogue';
export function categoryName(category: string) { return categories.find(([id]) => id === category)?.[1] ?? ''; }
export const fold = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const matches = (p: Product, q: string) => fold(q).split(/\s+/).every(term => fold(`${p.name} ${categoryName(p.category)} ${p.color} ${p.description}`).includes(term));
