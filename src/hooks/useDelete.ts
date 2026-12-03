import axiosInstance from "@/services/axios-instance"
import { useTenantRequest, withWriteTenant } from "@/lib/tenant-scope"
import { useMutation, UseMutationOptions } from "@tanstack/react-query"
import { AxiosRequestConfig } from "axios"
import type { ApiError } from "@/lib/api-error"

export const deleteRequest = (url: string, config?: AxiosRequestConfig) =>
    axiosInstance.delete(`/${url}/`, config).then((res) => res.data)

export const useDelete = (
    options?: Partial<UseMutationOptions<unknown, ApiError, string>>,
    config?: AxiosRequestConfig,
) => {
    const { scope } = useTenantRequest("")
    return useMutation<unknown, ApiError, string>({
        mutationFn: (url) =>
            deleteRequest(url, withWriteTenant(url, scope, config)),
        ...(options || {}),
    })
}
