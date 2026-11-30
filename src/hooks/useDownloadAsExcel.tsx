import { useNavigate, useSearch } from "@tanstack/react-router"
import { AxiosError } from "axios"
import { useState } from "react"
import { toast } from "sonner"
import i18n from "@/i18n/i18n"
import { useModal } from "./useModal"
import axiosInstance from "@/services/axios-instance"
import { useTenantRequest, withReadTenant } from "@/lib/tenant-scope"

const normalizeUrl = (url?: string) => `/${(url ?? "").replace(/^\/+|\/+$/g, "")}/`

export const useDownloadAsExcel = ({
    url,
    name,
    fileType,
    params,
}: {
    url: string
    name?: string
    fileType?: string
    params?: Record<string, any>
}) => {
    const { scope } = useTenantRequest(url)
    const [isFetching, setIsFetching] = useState(false)
    const { openModal, closeModal } = useModal("confim-download")

    const navigate = useNavigate()
    const search: any = useSearch({ strict: false })

    // true — fayl yuklandi yoki parol so'rovi ochildi; false — xato (foydalanuvchiga xabar ko'rsatilgan)
    const trigger = async (): Promise<boolean> => {
        setIsFetching(true)
        try {
            const response = await axiosInstance.get(normalizeUrl(url), {
                ...withReadTenant(scope),
                responseType: "blob",
                params,
            })
            if (response.status === 200) {
                downloadAsExcel({ data: response.data, name, fileType })
            }
            return true
        } catch (error) {
            const status = (error as AxiosError)?.response?.status ?? (error as AxiosError)?.status
            if (status === 455) {
                openModal()
                navigate({
                    search: {
                        ...search,
                        downloadUrl: url,
                    },
                })
                return true
            }
            // 401 (login'ga yo'naltiriladi) va 403 (interceptor xabari) dan boshqa xatolar jim qolmasin
            if (status !== 401 && status !== 403) {
                toast.error(i18n.t("core.errors.excel_failed"), {
                    id: "excel-download-failed",
                })
            }
            return false
        } finally {
            setIsFetching(false)
        }
    }

    const downloadWithPassword = async (
        password: string,
        passwordUrl: string,
    ) => {
        setIsFetching(true)
        try {
            const response = await axiosInstance.get(normalizeUrl(passwordUrl), {
                ...withReadTenant(scope),
                responseType: "blob",
                params: {
                    ...params,
                    password,
                },
            })
            if (response.status === 200) {
                downloadAsExcel({ data: response.data, name, fileType })
                navigate({
                    search: {
                        ...search,
                        downloadUrl: undefined,
                    },
                })
                closeModal()
            }
        } catch (error) {
            toast.error(i18n.t("core.errors.wrong_password"))
        } finally {
            setIsFetching(false)
        }
    }

    return { trigger, isFetching, downloadWithPassword }
}

type Arg = {
    data: Blob
    name?: string
    fileType?: string
}

function downloadAsExcel({
    data,
    name = new Date().toISOString(),
    fileType = ".xlsx",
}: Arg) {
    const blob = new Blob([data])
    const url = window.URL.createObjectURL(blob)

    const a = document.createElement("a")
    a.href = url
    a.download = name + fileType
    document.body.appendChild(a)
    a.click()
    a.remove()
    window.URL.revokeObjectURL(url)
}
