import axiosInstance from "@/services/axios-instance"
import { useTenantRequest, withWriteTenant } from "@/lib/tenant-scope"
import {
    MutateOptions,
    useMutation,
    UseMutationOptions,
} from "@tanstack/react-query"
import { AxiosRequestConfig } from "axios"
import type { ApiError } from "@/lib/api-error"

export const patchRequest = <T>(
    url: string,
    payload: T,
    config?: AxiosRequestConfig,
) =>
    axiosInstance
        .patch(`/${url}/`, payload, {
            ...config,
            ...(!(payload instanceof FormData) && {
                headers: {
                    "Content-Type": "application/json",
                    ...config?.headers,
                },
            }),
        })
        .then((res) => res.data)

export const putRequest = <T>(
    url: string,
    payload: T,
    config?: AxiosRequestConfig,
) => axiosInstance.put(`/${url}/`, payload, config).then((res) => res.data)

export const usePatch = <P = unknown, D = unknown>(
    options?: Partial<UseMutationOptions<D, ApiError, { url: string; payload: P }>>,
    config?: AxiosRequestConfig,
) => {
    const { scope } = useTenantRequest("")
    const mutation = useMutation<D, ApiError, { url: string; payload: P }>({
        mutationFn: ({ url, payload }) =>
            patchRequest(url, payload, withWriteTenant(url, scope, config)),
        ...(options || {}),
    })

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
        mutation.mutate({ url, payload }, mutateOptions)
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
    ) => mutation.mutateAsync({ url, payload }, mutateOptions)

    return { ...mutation, mutate, mutateAsync }
}
