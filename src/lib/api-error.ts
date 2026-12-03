import type { AxiosError } from "axios"

/** Error shape of the shared mutation hooks (usePost/usePut/usePatch/useDelete). DRF error bodies carry `detail`. */
export type ApiError = AxiosError<{ detail?: string | undefined; code?: string | undefined }>

/** Loose error shape for `catch`/`onError` values typed `unknown` (axios-like). */
export type ErrorLike = { response?: { data?: unknown; status?: number | undefined } | undefined; message?: string | undefined }
export const errorStatus = (e: unknown): number | undefined => (e as ErrorLike | undefined)?.response?.status
