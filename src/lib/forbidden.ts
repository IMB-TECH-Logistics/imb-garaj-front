// G-57=1: ruxsati yo'q bo'lim (so'rovi 403 qaytargan) ko'rsatilmaydi — qolgan bo'limlar ishlayveradi.
export const isForbidden = (error: unknown): boolean =>
    (error as { response?: { status?: number | undefined } | undefined } | null | undefined)?.response?.status === 403
