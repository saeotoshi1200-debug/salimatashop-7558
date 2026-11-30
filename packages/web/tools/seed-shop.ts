import { db } from '../src/api/database';
import { shopProducts } from '../src/api/database/schema';
import { products } from '../src/shared/catalogue';
await db.insert(shopProducts).values(products.map((p,i) => ({...p, stock:12, published:true, demo:true, createdAt:i}))).onConflictDoNothing();
console.log('Catalogue initial prêt.');
