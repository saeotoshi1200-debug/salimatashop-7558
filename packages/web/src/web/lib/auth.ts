import { createAuthClient } from 'better-auth/react';
import { inferAdditionalFields } from 'better-auth/client/plugins';
import { managedAuthClient } from '@runablehq/managed-auth/client';
import type { auth } from '../../api/auth';

const key = 'salima.email-session';
export const emailToken = () => {try{return sessionStorage.getItem(key) ?? '';}catch{return '';}};
export function saveEmailToken(token:string|null){try{if(token)sessionStorage.setItem(key,token);else sessionStorage.removeItem(key);}catch{/* cookie sessions still work outside an iframe */}}
export const authClient = createAuthClient({
  baseURL: window.location.origin,
  basePath:'/api/auth',
  fetchOptions:{auth:{type:'Bearer',token:emailToken},onSuccess:({request})=>{if(request.url.toString().endsWith('/sign-out'))saveEmailToken(null);}},
  plugins:[inferAdditionalFields<typeof auth>(),managedAuthClient({applicationId:import.meta.env.VITE_APPLICATION_ID,issuer:import.meta.env.VITE_RUNABLE_AUTH_ISSUER})],
});
