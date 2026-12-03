/**
 * Fonda (serverda navbat orqali) tayyorlanadigan Excel yo'llari.
 * Backend: `?async=1` -> 202 -> `exports/<id>/` holat -> `exports/<id>/download/` (utils/excel/background.py).
 * Ro'yxatda bo'lmagan yo'llar eskicha sinxron yuklanadi. Eski server `async` ni bilmasa fayl shu zahoti keladi
 * (useDownloadAsExcel buni qo'llaydi), shuning uchun backendni oldin yoki keyin chiqarish xavfsiz.
 */
export const EXPORT_JOBS = "exports"

const BACKGROUND_EXCEL_PATHS = [
    /^transaction\/excel$/,
    /^checkout\/logs\/excel$/,
    /^checkout\/report\/monthly\/excel$/,
    /^warehouse\/(?:products|receipts|receipts\/lines|withdrawals|debts)\/excel$/,
    /^monitoring\/route-norms\/excel$/,
    /^vehicles\/technical-inspection\/spend-excel$/,
    /^manager\/runs\/excel$/,
]

export const backgroundExcelJobs = (url: string): string | undefined => {
    const path = url.replace(/^\/+|\/+$/g, "")
    return BACKGROUND_EXCEL_PATHS.some((re) => re.test(path)) ? EXPORT_JOBS : undefined
}
