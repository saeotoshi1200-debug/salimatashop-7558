import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { z } from 'zod';
import { products } from '../../shared/catalogue';
import { admin } from '../middleware/auth';
const bucket = process.env.S3_BUCKET!;
const productRoot = `https://${bucket}.t3.tigrisfiles.io/products/`;
const s3 = new S3Client({region:'auto',endpoint:process.env.S3_ENDPOINT,forcePathStyle:false,credentials:{accessKeyId:process.env.S3_ACCESS_KEY_ID!,secretAccessKey:process.env.S3_SECRET_ACCESS_KEY!}});
const mime = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp'} as const;
export const productImageSchema = z.string().max(350).refine(value => products.some(p=>p.image === value) || (value.startsWith(productRoot) && /^[0-9a-f-]{36}\.(jpg|png|webp)$/.test(value.slice(productRoot.length))), 'Ajoutez une photo valide.');
export const productPhotos = {
  presign: admin.input(z.object({type:z.enum(['image/jpeg','image/png','image/webp']),size:z.number().int().min(1).max(5*1024*1024)})).handler(async ({input}) => {
    const filename = `${crypto.randomUUID()}.${mime[input.type]}`;
    const url = await getSignedUrl(s3,new PutObjectCommand({Bucket:bucket,Key:`products/${filename}`,ContentType:input.type,ContentLength:input.size,ACL:'public-read'}),{expiresIn:300,signableHeaders:new Set(['content-type','content-length','x-amz-acl'])});
    return {url,publicUrl:`${productRoot}${filename}`};
  }),
};
