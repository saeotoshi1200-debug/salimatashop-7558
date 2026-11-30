import { and, desc, eq, sql } from 'drizzle-orm';
import { ORPCError } from '@orpc/server';
import { z } from 'zod';
import { base } from '../__core/app';
import { admin } from '../middleware/auth';
import { db } from '../database';
import { shopProducts } from '../database/schema';
import { categories } from '../../shared/catalogue';
import { productImageSchema } from '../lib/storage';

const fields = {
  id:shopProducts.id, name:shopProducts.name, category:shopProducts.category, image:shopProducts.image, price:shopProducts.price, color:shopProducts.color, options:shopProducts.options, optionLabel:shopProducts.optionLabel, description:shopProducts.description, fresh:shopProducts.fresh, best:shopProducts.best, demo:shopProducts.demo,
  available:sql<boolean>`${shopProducts.stock} > 0`.mapWith(Boolean),
};
export const catalogue = {list:base.handler(() => db.select(fields).from(shopProducts).where(eq(shopProducts.published,true)).orderBy(shopProducts.createdAt))};

const editor = z.object({
  id:z.string().max(90).optional(), name:z.string().trim().min(1).max(90), category:z.enum(categories.map(([key])=>key)),
  image:productImageSchema, price:z.number().int().min(1).max(100_000_000), color:z.string().trim().max(80),
  options:z.array(z.string().trim().min(1).max(60)).min(1).max(12).refine(v=>v.length===new Set(v).size),
  optionLabel:z.string().trim().max(50).nullable(), description:z.string().trim().min(1).max(2000),
  stock:z.number().int().min(0).max(1_000_000), expectedStock:z.number().int().min(0).optional(), published:z.boolean(), fresh:z.boolean(), best:z.boolean(),
});
export const inventory = {
  list:admin.handler(() => db.select().from(shopProducts).orderBy(desc(shopProducts.createdAt))),
  save:admin.input(editor).handler(async ({input}) => {
    const {id,name,category,image,price,color,options,optionLabel,description,stock,expectedStock,published,fresh,best} = input;
    const row = {name,category,image,price,color,options,optionLabel,description,stock,published,fresh,best};
    if (id) {
      if (expectedStock === undefined) throw new ORPCError('BAD_REQUEST');
      const [updated] = await db.update(shopProducts).set({...row,demo:false}).where(and(eq(shopProducts.id,id),eq(shopProducts.stock,expectedStock))).returning({id:shopProducts.id});
      if (!updated) throw new ORPCError('CONFLICT',{message:'Le stock a changé entre-temps. Rouvrez l’article avant de l’enregistrer.'});
      return updated;
    }
    const [created] = await db.insert(shopProducts).values(row).returning({id:shopProducts.id});
    return created;
  }),
  publish:admin.input(z.object({id:z.string().max(90),published:z.boolean()})).handler(async ({input}) => {
    const [changed] = await db.update(shopProducts).set({published:input.published}).where(eq(shopProducts.id,input.id)).returning({id:shopProducts.id});
    if (!changed) throw new ORPCError('NOT_FOUND');
    return changed;
  }),
};
