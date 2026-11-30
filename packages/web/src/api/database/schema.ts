import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import type { Category } from '../../shared/catalogue';
import type { OrderStatus } from '../../shared/shop';
export * from './auth-schema';

export const shopProducts = sqliteTable('shop_products', {
  id:text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  name:text('name').notNull(),category:text('category').$type<Category>().notNull(),image:text('image').notNull(),price:integer('price').notNull(),color:text('color').notNull(),options:text('options',{mode:'json'}).$type<string[]>().notNull(),optionLabel:text('option_label'),description:text('description').notNull(),
  stock:integer('stock').notNull().default(0),published:integer('published',{mode:'boolean'}).notNull().default(false),fresh:integer('fresh',{mode:'boolean'}).notNull().default(false),best:integer('best',{mode:'boolean'}).notNull().default(false),demo:integer('demo',{mode:'boolean'}).notNull().default(false),
  createdAt:integer('created_at').notNull().$defaultFn(Date.now),
});
export const shopOrders = sqliteTable('shop_orders', {
  id:text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  tokenHash:text('token_hash').notNull().unique(),
  reference:text('reference').notNull().unique(),
  status:text('status').$type<OrderStatus>().notNull().default('received'),
  total:integer('total').notNull(),createdAt:integer('created_at').notNull().$defaultFn(Date.now),updatedAt:integer('updated_at').notNull().$defaultFn(Date.now),
}, t => [index('orders_by_created').on(t.createdAt)]);
export const shopOrderLines = sqliteTable('shop_order_lines', {
  id:text('id').primaryKey().$defaultFn(() => crypto.randomUUID()),
  orderId:text('order_id').references(() => shopOrders.id).notNull(),
  productId:text('product_id').references(() => shopProducts.id).notNull(),
  name:text('name').notNull(),option:text('option').notNull(),quantity:integer('quantity').notNull(),unitPrice:integer('unit_price').notNull(),
},t => [index('lines_by_order').on(t.orderId),index('lines_by_product').on(t.productId)]);
