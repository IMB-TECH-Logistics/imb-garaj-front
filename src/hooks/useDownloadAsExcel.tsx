import { useNavigate, useSearch } from "@tanstack/react-router"
import { AxiosError } from "axios"
import { useState } from "react"
import { toast } from "sonner"
import i18n from "@/i18n/i18n"
import { useModal } from "./useModal"
import axiosInstance from "@/services/axios-instance"
import { looseSearch } from "@/lib/router-search"
import { useTenantRequest, withReadTenant } from "@/lib/tenant-scope"

const normalizeUrl = (url?: string) => `/${(url ?? "").replace(/^\/+|\/+$/g, "")}/`

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Fon yo'li: vazifa ishchiga tushmasa (navbatda ~20 s) yoki xato bo'lsa — eski sinxron yuklashga qaytiladi
const JOB_POLL_MS = 1500
const JOB_QUEUE_FALLBACK_MS = 20_000
const JOB_MAX_WAIT_MS = 10 * 60_000
const FATAL_STATUSES = [401, 403, 455]

export const useDownloadAsExcel = ({
    url,
    name,
    fileType,
    params,
    asyncJobs,
}: {
    url: string
    name?: string | undefined
    fileType?: string | undefined
    params?: Record<string, unknown> | undefined
    /** Fon vazifalari bazaviy yo'li (masalan `checkout/kassa-v2/exports`): katta eksportni serverda fonda tayyorlaydi */
    asyncJobs?: string | undefined
}) => {
    const { scope } = useTenantRequest(url)
    const [isFetching, setIsFetching] = useState(false)
    const { openModal, closeModal } = useModal("confim-download")

    const navigate = useNavigate()
    const search: Record<string, unknown> = useSearch({ strict: false })

    // Fon yo'li (?async=1 -> 202 -> holat -> fayl). undefined — sinxron yo'lga qayt (eski server, ishchi yo'q, xato)
    const downloadViaJob = async (): Promise<Blob | undefined> => {
        try {
            const start = await axiosInstance.get(normalizeUrl(url), {
                ...withReadTenant(scope),
                responseType: "blob",
                params: { ...params, async: 1 },
            })
            if (start.status === 200) return start.data // server async ni bilmaydi: fayl shu zahoti keldi
            if (start.status !== 202) return undefined
            const job = JSON.parse(await (start.data as Blob).text())
            if (!job?.id) return undefined
            const startedAt = Date.now()
            while (Date.now() - startedAt < JOB_MAX_WAIT_MS) {
                await sleep(JOB_POLL_MS)
                const state = (
                    await axiosInstance.get(normalizeUrl(`${asyncJobs}/${job.id}`), withReadTenant(scope))
                ).data
                if (state.status === "done") {
                    const file = await axiosInstance.get(normalizeUrl(`${asyncJobs}/${job.id}/download`), {
                        ...withReadTenant(scope),
                        responseType: "blob",
                    })
                    return file.data
                }
                if (state.status === "failed") return undefined
                if (state.status === "queued" && Date.now() - startedAt > JOB_QUEUE_FALLBACK_MS) return undefined
            }
            return undefined
        } catch (error) {
            const status = (error as AxiosError)?.response?.status ?? (error as AxiosError)?.status
            if (status && FATAL_STATUSES.includes(status)) throw error
            return undefined
        }
    }

    // true — fayl yuklandi yoki parol so'rovi ochildi; false — xato (foydalanuvchiga xabar ko'rsatilgan)
    const trigger = async (): Promise<boolean> => {
        setIsFetching(true)
        try {
            const viaJob = asyncJobs ? await downloadViaJob() : undefined
            if (viaJob) {
                downloadAsExcel({ data: viaJob, name, fileType })
                return true
            }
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
                    search: looseSearch({
                        ...search,
                        downloadUrl: url,
                        // parol so'rovida aynan o'sha filtrlar yuborilishi uchun (bo'sh bo'lsa — yozilmaydi)
                        downloadParams: params && Object.keys(params).length ? params : undefined,
                    }),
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
                    search: looseSearch({
                        ...search,
                        downloadUrl: undefined,
                        downloadParams: undefined,
                    }),
                })
                closeModal()
            }
        } catch {
            toast.error(i18n.t("core.errors.wrong_password"))
        } finally {
            setIsFetching(false)
        }
    }

    return { trigger, isFetching, downloadWithPassword }
}

type Arg = {
    data: Blob
    name?: string | undefined
    fileType?: string | undefined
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
