import axiosInstance from "@/services/axios-instance"
import { useTenantRequest, withWriteTenant } from "@/lib/tenant-scope"
import {
    MutateOptions,
    useMutation,
    UseMutationOptions,
} from "@tanstack/react-query"
import { AxiosRequestConfig } from "axios"
import type { ApiError } from "@/lib/api-error"
import { useRef } from "react"
import {
    isIdempotentUrl,
    newIdempotencyKey,
    withIdempotencyKey,
} from "@/lib/idempotency"

/**
 * S-E3-02: bir xil so'rov (yo'l + tana) javobi kelmasidan qayta yuborilmaydi.
 * Tugma `loading`/`disabled` bo'lishi keyingi renderdan boshlab ishlaydi —
 * bir zumda ikki marta bosish (yoki Enter + bosish) shu oraliqqa tushadi.
 */
const submitKey = (url: string, payload: unknown): string => {
    if (payload instanceof FormData) {
        const parts: string[] = []
        payload.forEach((v, k) =>
            parts.push(`${k}=${v instanceof File ? `${v.name}:${v.size}` : v}`),
        )
        return `${url}|${parts.join("&")}`
    }
    try {
        return `${url}|${JSON.stringify(payload)}`
    } catch {
        return `${url}|${String(payload)}`
    }
}

export const postRequest = <T>(
    url: string,
    payload: T,
    config: AxiosRequestConfig = {},
) =>
    axiosInstance
        .post(`/${url}/`, payload, {
            ...config,
            ...(!(payload instanceof FormData) && {
                headers: {
                    "Content-Type": "application/json",
                    ...config.headers,
                },
            }),
        })
        .then((res) => res.data)

export const usePost = <P = unknown, D = unknown>(
    options?: Partial<UseMutationOptions<D, ApiError, { url: string; payload: P }>>,
    config?: AxiosRequestConfig,
) => {
    const { scope } = useTenantRequest("")
    const inFlight = useRef(new Map<string, Promise<D>>())
    // Idempotency-Key: bitta forma yuborishi = bitta kalit. Xato/uzilishdan keyingi qayta urinish
    // (bir xil yo'l + tana) o'sha kalit bilan ketadi; muvaffaqiyatdan keyin kalit unutiladi.
    const idemKeys = useRef(new Map<string, string>())
    const mutation = useMutation<D, ApiError, { url: string; payload: P }>({
        mutationFn: ({ url, payload }) => {
            const base = withWriteTenant(url, scope, config)
            if (!isIdempotentUrl(url)) return postRequest(url, payload, base)
            const sk = submitKey(url, payload)
            let key = idemKeys.current.get(sk)
            if (!key) {
                key = newIdempotencyKey()
                idemKeys.current.set(sk, key)
            }
            return postRequest(url, payload, withIdempotencyKey(base, key)).then(
                (data) => {
                    idemKeys.current.delete(sk)
                    return data
                },
            )
        },
        ...(options || {}),
    })
    const release = (key: string) => () => {
        inFlight.current.delete(key)
    }

    const mutate = (
        url: string,
        payload: P,
        mutateOptions?: MutateOptions<
            D,
            ApiError,
            { url: string; payload: P },
            unknown
        >,
    ) => {
        const key = submitKey(url, payload)
        if (inFlight.current.has(key)) return
        const promise = mutation.mutateAsync({ url, payload }, mutateOptions)
        inFlight.current.set(key, promise)
        promise.then(release(key), release(key))
    }

    const mutateAsync = (
        url: string,
        payload: P,
        mutateOptions?: MutateOptions<
            D,
            ApiError,
            { url: string; payload: P },
            unknown
        >,
    ) => {
        const key = submitKey(url, payload)
        const running = inFlight.current.get(key)
        if (running) return running
        const promise = mutation.mutateAsync({ url, payload }, mutateOptions)
        inFlight.current.set(key, promise)
        promise.then(release(key), release(key))
        return promise
    }

    return { ...mutation, mutate, mutateAsync }
}
