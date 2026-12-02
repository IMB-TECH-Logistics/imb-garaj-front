import {
    MutationCache,
    QueryCache,
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query"
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"
import { ErrorComponent, RouterProvider, createRouter } from "@tanstack/react-router"
import ReactDOM from "react-dom/client"
import { I18nextProvider } from "react-i18next"
import i18n from "@/i18n/i18n"
import { isChunkError, reloadOnce } from "@/lib/chunk-reload"
import { handleFormError, handleQueryError } from "@/lib/show-form-errors"
import { routeTree } from "./routeTree.gen"

const queryClient = new QueryClient({
    queryCache: new QueryCache({
        onError: (error, query) => {
            if (query.meta?.skipGlobalError) return
            handleQueryError(error)
        },
    }),
    mutationCache: new MutationCache({
        // Kassa/hisob yozuvi (checkout/*) o'zgargach moliya sahifasi (finance/*) keshi eskirmasin:
        // refetchOnMount o'chiq, shuning uchun nofaol so'rovlar ham darhol bekor qilinadi (refetchType: "all").
        onSuccess: (_data, variables) => {
            const url = typeof variables === "string" ? variables : (variables as { url?: unknown } | undefined)?.url
            if (typeof url !== "string" || !url.startsWith("checkout/")) return
            queryClient.invalidateQueries({
                predicate: (q) => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith("finance/"),
                refetchType: "all",
            })
        },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        onError: (error: any, _variables, _context, mutation) => {
            const status = error?.response?.status
            if (status === 401 || status === 403) return
            if (mutation.options.onError || mutation.meta?.skipGlobalError) return
            handleFormError(error)
        },
    }),
    defaultOptions: {
        queries: {
            // 400/401/403/404 — qayta so'rash natijani o'zgartirmaydi (masalan ruxsat yo'q),
            // faqat xabarni 5–7 s kechiktiradi va so'rovlarni ko'paytiradi. 5xx/tarmoq — avvalgidek.
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            retry: (count, error: any) =>
                count < 3 &&
                error?.code !== "ECONNABORTED" &&
                ![400, 401, 403, 404].includes(error?.response?.status),
            refetchOnWindowFocus: false,
            refetchOnMount: false,
        },
    },
})

const router = createRouter({
    routeTree,
    defaultPreload: "intent",
    defaultErrorComponent: ({ error }) => {
        if (isChunkError(error)) reloadOnce()
        return <ErrorComponent error={error} />
    },
})

declare module "@tanstack/react-router" {
    interface Register {
        router: typeof router
    }
}

const rootElement = document.getElementById("app")!

if (!rootElement.innerHTML) {
    const root = ReactDOM.createRoot(rootElement)
    root.render(
        <I18nextProvider i18n={i18n}>
            <QueryClientProvider client={queryClient}>
                <RouterProvider router={router} />
                <ReactQueryDevtools initialIsOpen={false} />
            </QueryClientProvider>
        </I18nextProvider>,
    )
}
