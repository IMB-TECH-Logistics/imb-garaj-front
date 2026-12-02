import { WAREHOUSE_PRODUCTS } from "@/constants/api-endpoints"
import { useGet } from "@/hooks/useGet"
import type { WhProduct } from "./types"
import type { ListResponse } from '@/types/others'

export const useCatalog = () =>
    useGet<ListResponse<WhProduct>>(WAREHOUSE_PRODUCTS, {
        params: { page_size: 10000 },
    })
