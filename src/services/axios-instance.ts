import axios, { type AxiosResponse } from "axios"
import { toast } from "sonner"
import i18n from "@/i18n/i18n"
import { getGeoHeaders, startGeoTracking } from "@/lib/geo-location"

declare module "axios" {
    interface InternalAxiosRequestConfig {
        _retried?: boolean | undefined
        _pageFill?: boolean | undefined
    }
    interface AxiosRequestConfig {
        _pageFill?: boolean | undefined
    }
}

const getBaseURL = () => {
    if (import.meta.env.DEV) {
        return import.meta.env.VITE_DEFAULT_URL
    }

    // Same-origin: nginx proxies /api/ to the backend, django-tenants
    // resolves the tenant from the Host header (the current subdomain).
    return `${window.location.origin}/api/v1`
}

export const baseURL = getBaseURL()

export const REQUEST_TIMEOUT = 60 * 1000

const TRANSFER_TIMEOUT = 5 * 60 * 1000

const axiosInstance = axios.create({
    baseURL,
    timeout: REQUEST_TIMEOUT,
})

export const getAccessToken = () => localStorage.getItem("token")

export const REFRESH_STORAGE_KEY = "refresh"

export const getRefreshToken = () => localStorage.getItem(REFRESH_STORAGE_KEY)

export const TENANT_STORAGE_KEY = "tenant"

export const getSelectedTenant = () => localStorage.getItem(TENANT_STORAGE_KEY)

export const TENANT_FILTER_STORAGE_KEY = "tenant_filter"

export const getTenantFilter = () =>
    (localStorage.getItem(TENANT_FILTER_STORAGE_KEY) ?? "")
        .split(",")
        .filter(Boolean)



axiosInstance.interceptors.request.use(
    (config) => {
        if (config.responseType === "blob" || config.data instanceof FormData) {
            config.timeout = Math.max(config.timeout ?? 0, TRANSFER_TIMEOUT)
        }
        const token = getAccessToken()
        if (token) {
            config.headers.Authorization = `Bearer ${token}`
        }
        const tenant = getSelectedTenant()
        if (token && tenant && !config.headers.has("X-Tenant")) {
            config.headers.set("X-Tenant", tenant)
        }
        const tenantFilter = getTenantFilter()
        if (
            token &&
            tenantFilter.length &&
            config.headers.get("X-Tenant") === "*"
        ) {
            config.headers.set("X-Tenant-Filter", tenantFilter.join(","))
        }
        if (token || config.url?.includes("auth/login")) {
            startGeoTracking()
        }
        Object.entries(getGeoHeaders()).forEach(([key, value]) => {
            config.headers.set(key, value)
        })
        return config
    },
    (error) => Promise.reject(error),
)

const isAuthUrl = (url?: string) =>
    !!url && /auth\/(login|refresh)/.test(url)

const getBearer = (header: unknown) =>
    typeof header === "string" ? header.replace(/^Bearer /, "") : null

// GARAJ-PERF-P-11: sessiya tugaganda login sahifasiga xabar (`expired=1`) va qaytish manzili (`redirect`) bilan o'tiladi
export const SESSION_EXPIRED_PARAM = "expired"
export const REDIRECT_PARAM = "redirect"

let loggingOut = false

const logoutToAuth = () => {
    if (loggingOut) return
    loggingOut = true
    localStorage.removeItem("token")
    localStorage.removeItem(REFRESH_STORAGE_KEY)
    localStorage.removeItem(TENANT_STORAGE_KEY)
    localStorage.removeItem(TENANT_FILTER_STORAGE_KEY)
    const { pathname, search, hash } = window.location
    const params = new URLSearchParams({ [SESSION_EXPIRED_PARAM]: "1" })
    if (pathname !== "/") params.set(REDIRECT_PARAM, `${pathname}${search}${hash}`)
    window.location.href = `/auth?${params.toString()}`
}

let refreshPromise: Promise<string | null> | null = null

const refreshAccessToken = (failedToken: string | null) => {
    const current = getAccessToken()
    if (current && failedToken && current !== failedToken) {
        return Promise.resolve(current)
    }
    const refresh = getRefreshToken()
    if (!refresh) return Promise.resolve(null)
    if (!refreshPromise) {
        refreshPromise = axios
            .post(
                `${baseURL}/auth/refresh/`,
                { refresh },
                { timeout: REQUEST_TIMEOUT },
            )
            .then(({ data }) => {
                localStorage.setItem("token", data.access)
                localStorage.setItem(REFRESH_STORAGE_KEY, data.refresh)
                return data.access as string
            })
            .catch(() => null)
            .finally(() => {
                refreshPromise = null
            })
    }
    return refreshPromise
}

// G-54=1: backend bir sahifada eng ko'pi MAX_PAGE_SIZE qator qaytaradi. Ekranlar esa page_size=10000/100000/...
// so'rab keladi — shunday GET javobi bir sahifadan ortiq bo'lsa, qolgan sahifalar ketma-ket olinib
// birlashtiriladi (natija avvalgidek: bitta `results`, `total_pages: 1`, `count` o'zgarmaydi).
export const MAX_PAGE_SIZE = 1000

const fillPages = async (response: AxiosResponse): Promise<AxiosResponse> => {
    const cfg = response.config
    const data = response.data
    if (!cfg || cfg._pageFill || (cfg.method ?? "get").toLowerCase() !== "get") return response
    const params = (cfg.params ?? {}) as Record<string, unknown>
    const requested = Number(params.page_size)
    if (!(requested > MAX_PAGE_SIZE)) return response
    if (!data || !Array.isArray(data.results) || !(Number(data.total_pages) > 1)) return response
    if (params.page && Number(params.page) !== 1) return response
    const totalPages = Number(data.total_pages)
    const size = data.results.length
    const wanted = Math.min(totalPages, Math.ceil(requested / Math.max(size, 1)))
    const all = [...data.results]
    for (let page = 2; page <= wanted; page++) {
        const next = await axiosInstance.request({
            method: "get",
            url: cfg.url as string,
            params: { ...params, page, page_size: MAX_PAGE_SIZE },
            headers: cfg.headers,
            signal: cfg.signal as AbortSignal,
            _pageFill: true,
        })
        all.push(...(next.data?.results ?? []))
    }
    response.data = { ...data, results: all, total_pages: Math.max(Math.ceil(Number(data.count) / requested), 1) || 1 }
    return response
}

// "Barcha firmalar" rejimida ba'zi firma javob bermasa backend X-Partial-Result: 1 qaytaradi (08-PERF-10):
// natija to'liq emasligini jimgina o'tkazib yubormaymiz, foydalanuvchiga ogohlantirish ko'rsatamiz.
const warnIfPartial = (response: AxiosResponse) => {
    if (String(response.headers?.["x-partial-result"] ?? "") !== "1") return
    const failed = String(response.headers?.["x-failed-tenants"] ?? "").split(",").map((x) => x.trim()).filter(Boolean)
    toast.warning(i18n.t("core.errors.partial_result_title"), {
        id: "partial-result",
        duration: 15_000,
        description: i18n.t("core.errors.partial_result_desc", { tenants: failed.join(", ") || "—" }),
    })
}

axiosInstance.interceptors.response.use(
    (response) => {
        const filled = fillPages(response)
        // fillPages Promise qaytarishi mumkin — sarlavha asl javobdan o'qiladi
        warnIfPartial(response)
        return filled
    },

    async (error) => {
        const status = error.response?.status
        
        const isLoginPage = window.location.pathname === '/auth';
        if (isLoginPage && (status === 401 || status === 403)) {
            return Promise.reject(error);
        }

        if (status === 401) {
            const config = error.config
            if (config && !config._retried && !isAuthUrl(config.url)) {
                config._retried = true
                const token = await refreshAccessToken(
                    getBearer(config.headers?.Authorization),
                )
                if (token) {
                    config.headers.Authorization = `Bearer ${token}`
                    return axiosInstance(config)
                }
            }
            logoutToAuth()
            return Promise.reject(error)
        }
        if (status === 403) {
            console.warn("403:", error?.config?.method, error?.config?.url)
            // GET (o'qish) 403: bo'lim o'zi yashirinadi (G-57), xabar chiqarilmaydi; yozish amallarida xabar qoladi
            if ((error?.config?.method ?? "get").toLowerCase() === "get") return Promise.reject(error)
            toast.error(i18n.t("page.forbidden_title"), {
                id: "forbidden",
                description: i18n.t("core.errors.forbidden_desc"),
            })
        }
        return Promise.reject(error)
    },
)

export default axiosInstance
