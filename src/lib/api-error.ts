import type { AxiosError } from "axios"

/** Error shape of the shared mutation hooks (usePost/usePut/usePatch/useDelete). DRF error bodies carry `detail`. */
export type ApiError = AxiosError<{ detail?: string; code?: string }>

/** Loose error shape for `catch`/`onError` values typed `unknown` (axios-like). */
export type ErrorLike = { response?: { data?: unknown; status?: number }; message?: string }
export const errorStatus = (e: unknown): number | undefined => (e as ErrorLike | undefined)?.response?.status
