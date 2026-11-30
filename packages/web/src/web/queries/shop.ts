import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { orpc } from '../lib/api';
import type { OrderStatus } from '../../shared/shop';

export const useCatalogue = () => useQuery(orpc.catalogue.list.queryOptions({staleTime:15_000}));
export const useTrack = (token:string) => useQuery(orpc.orders.track.queryOptions({input:{token},enabled:/^[A-Za-z0-9_-]{32}$/.test(token),retry:false,refetchOnWindowFocus:true}));
export const useCreateOrder = (onSuccess:(order:{token:string})=>void) => useMutation(orpc.orders.create.mutationOptions({onSuccess}));
export const useInventory = () => useQuery(orpc.inventory.list.queryOptions({retry:false}));
export const useSummary = () => useQuery(orpc.orderDesk.summary.queryOptions({retry:false}));
export const useOrders = (input:{page:number;status?:OrderStatus;reference?:string},enabled:boolean) => useQuery(orpc.orderDesk.list.queryOptions({input,enabled,retry:false}));
export const useProductPhoto = () => useMutation(orpc.productPhotos.presign.mutationOptions());
export function useInventoryActions() {
  const cache = useQueryClient();
  const refresh = () => Promise.all([cache.invalidateQueries({queryKey:orpc.catalogue.key()}),cache.invalidateQueries({queryKey:orpc.inventory.key()})]);
  return {save:useMutation(orpc.inventory.save.mutationOptions({onSuccess:refresh})), publish:useMutation(orpc.inventory.publish.mutationOptions({onSuccess:refresh}))};
}
export function useOrderUpdate(){
  const cache = useQueryClient();
  return useMutation(orpc.orderDesk.update.mutationOptions({onSuccess:() => Promise.all([cache.invalidateQueries({queryKey:orpc.orderDesk.key()}),cache.invalidateQueries({queryKey:orpc.inventory.key()}),cache.invalidateQueries({queryKey:orpc.catalogue.key()})])}));
}
