import { createHash, randomBytes } from 'node:crypto';
import { and, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { ORPCError } from '@orpc/server';
import { z } from 'zod';
import { base } from '../__core/app';
import { admin } from '../middleware/auth';
import { db } from '../database';
import { shopOrderLines, shopOrders, shopProducts } from '../database/schema';
import { statuses, statusNext } from '../../shared/shop';
const hash = (token:string) => createHash('sha256').update(token).digest('hex');
const live = ['confirmed','preparing','ready','completed'] as const;
let throttle = {count:0, until:0};
function limitCreation() {
  const now = Date.now();
  if (now > throttle.until) throttle = {count:0, until:now+60_000};
  if (++throttle.count > 45) throw new ORPCError('TOO_MANY_REQUESTS',{message:'Trop de demandes. Réessayez dans une minute.'});
}
const refCode = () => `SS-${randomBytes(6).toString('hex').toUpperCase()}`;
export const orders = {
  create: base.input(z.object({lines:z.array(z.object({id:z.string().min(1).max(90),option:z.string().min(1).max(60),qty:z.number().int().min(1).max(99)})).min(1).max(35)})).handler(async ({input}) => {
    limitCreation();
    const distinct = [...new Set(input.lines.map(line=>line.id))];
    const available = await db.select().from(shopProducts).where(and(eq(shopProducts.published,true),inArray(shopProducts.id,distinct)));
    const grouped = new Map<string,number>();
    const keys = new Set<string>();
    const lines = input.lines.map(line=>{
      const product = available.find(p=>p.id===line.id);
      const key = JSON.stringify([line.id,line.option]);
      if (keys.has(key)) throw new ORPCError('BAD_REQUEST',{message:'Le panier contient un doublon.'});
      keys.add(key);
      if (!product || !product.options.includes(line.option)) throw new ORPCError('CONFLICT',{message:'Un article ou une option n’est plus disponible. Mettez votre panier à jour.'});
      const quantity = (grouped.get(line.id) ?? 0) + line.qty;
      if (quantity > product.stock) throw new ORPCError('CONFLICT',{message:`Stock insuffisant pour « ${product.name} ». Réduisez la quantité dans le panier.`});
      grouped.set(line.id,quantity);
      return {productId:line.id,name:product.name,option:line.option,quantity:line.qty,unitPrice:product.price};
    });
    const id = crypto.randomUUID();
    const token = randomBytes(24).toString('base64url');
    const reference = refCode();
    const total = lines.reduce((acc,line)=>acc+line.unitPrice*line.quantity,0);
    await db.batch([db.insert(shopOrders).values({id,tokenHash:hash(token),reference,total}),db.insert(shopOrderLines).values(lines.map(line=>({...line,orderId:id})))]);
    return {token,reference,total,lines};
  }),
  track:base.input(z.object({token:z.string().regex(/^[A-Za-z0-9_-]{32}$/)})).handler(async ({input}) => {
    const [order] = await db.select({reference:shopOrders.reference,status:shopOrders.status,createdAt:shopOrders.createdAt,updatedAt:shopOrders.updatedAt}).from(shopOrders).where(eq(shopOrders.tokenHash,hash(input.token)));
    if (!order) throw new ORPCError('NOT_FOUND');
    return order;
  }),
};
export const orderDesk = {
  list:admin.input(z.object({page:z.number().int().min(0).max(100_000).default(0), status:z.enum(statuses).optional(),reference:z.string().trim().max(24).optional()})).handler(async ({input}) => {
    const pageSize = 20;
    const data = await db.select({id:shopOrders.id,reference:shopOrders.reference,status:shopOrders.status,total:shopOrders.total,createdAt:shopOrders.createdAt}).from(shopOrders).where(and(input.status ? eq(shopOrders.status,input.status):undefined,input.reference ? eq(shopOrders.reference,input.reference.toUpperCase()):undefined)).orderBy(desc(shopOrders.createdAt)).limit(pageSize+1).offset(pageSize*input.page);
    const current = data.slice(0,pageSize);
    const lines = current.length ? await db.select({orderId:shopOrderLines.orderId,name:shopOrderLines.name,option:shopOrderLines.option,quantity:shopOrderLines.quantity,unitPrice:shopOrderLines.unitPrice}).from(shopOrderLines).where(inArray(shopOrderLines.orderId,current.map(o=>o.id))) : [];
    return {rows:current.map(o=>({...o,lines:lines.filter(line=>line.orderId===o.id)})),more:data.length>pageSize};
  }),
  summary:admin.handler(async () => {
    const [orders] = await db.select({pending:sql<number>`sum(case when ${shopOrders.status} = 'received' then 1 else 0 end)`.mapWith(Number),total:sql<number>`count(*)`.mapWith(Number)}).from(shopOrders);
    const sold = sql<number>`sum(${shopOrderLines.quantity})`.mapWith(Number);
    const ranked = await db.select({id:shopProducts.id,name:shopProducts.name,image:shopProducts.image,sold}).from(shopOrderLines).innerJoin(shopOrders,eq(shopOrders.id,shopOrderLines.orderId)).innerJoin(shopProducts,eq(shopProducts.id,shopOrderLines.productId)).where(inArray(shopOrders.status,[...live])).groupBy(shopProducts.id,shopProducts.name,shopProducts.image).orderBy(desc(sold)).limit(8);
    return {pending:orders?.pending ?? 0,total:orders?.total ?? 0,ranked};
  }),
  update:admin.input(z.object({id:z.uuid(),status:z.enum(statuses)})).handler(async ({input}) => db.transaction(async tx => {
    const [order] = await tx.select({status:shopOrders.status}).from(shopOrders).where(eq(shopOrders.id,input.id));
    if (!order) throw new ORPCError('NOT_FOUND');
    if (!statusNext[order.status].includes(input.status)) throw new ORPCError('CONFLICT',{message:'Ce changement de statut n’est plus possible. Actualisez la liste.'});
    const reserve = order.status==='received' && input.status==='confirmed';
    const restock = order.status!=='received' && input.status==='cancelled';
    if (reserve || restock) {
      const quantities = await tx.select({id:shopOrderLines.productId,qty:sql<number>`sum(${shopOrderLines.quantity})`.mapWith(Number)}).from(shopOrderLines).where(eq(shopOrderLines.orderId,input.id)).groupBy(shopOrderLines.productId);
      for (const {id,qty} of quantities) {
        const [updated] = await tx.update(shopProducts).set({stock:reserve ? sql`${shopProducts.stock} - ${qty}` : sql`${shopProducts.stock} + ${qty}`}).where(and(eq(shopProducts.id,id),reserve ? gte(shopProducts.stock,qty) : undefined)).returning({id:shopProducts.id});
        if (!updated) throw new ORPCError('CONFLICT',{message:'Stock insuffisant. La commande n’a pas été confirmée.'});
      }
    }
    const [updated] = await tx.update(shopOrders).set({status:input.status,updatedAt:Date.now()}).where(and(eq(shopOrders.id,input.id),eq(shopOrders.status,order.status))).returning({status:shopOrders.status});
    if (!updated) throw new ORPCError('CONFLICT');
    return updated;
  })),
};
