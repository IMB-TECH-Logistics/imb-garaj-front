const RELOAD_KEY = "vite:chunk-reload"

const RELOAD_GAP_MS = 30000

export const reloadOnce = () => {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) || 0)
    if (Date.now() - last < RELOAD_GAP_MS) return
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
    window.location.reload()
}

export const isChunkError = (error: unknown) => {
    const msg = String((error as { message?: string | undefined })?.message ?? error ?? "")
    return (
        /Failed to fetch dynamically imported module/i.test(msg) ||
        /Importing a module script failed/i.test(msg) ||
        /Loading chunk \S+ failed/i.test(msg) ||
        /error loading dynamically imported module/i.test(msg)
    )
}

window.addEventListener("vite:preloadError", () => reloadOnce())

window.addEventListener("unhandledrejection", (event) => {
    if (isChunkError(event.reason)) reloadOnce()
})
