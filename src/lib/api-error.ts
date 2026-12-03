import type { AxiosError } from "axios"

/** Error shape of the shared mutation hooks (usePost/usePut/usePatch/useDelete). DRF error bodies carry `detail`. */
export type ApiError = AxiosError<{ detail?: string; code?: string }>
