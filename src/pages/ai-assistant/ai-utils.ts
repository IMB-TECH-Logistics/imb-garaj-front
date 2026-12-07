export type Starter = { title: string; text: string; keys: string[] }

/** Boshlang'ich tayyor savollar — xodimning ruxsati bor bo'limlar bo'yicha (keys: birortasi bo'lsa yetarli). */
export const STARTER_POOL: Starter[] = [
    { title: "Bo'sh mashinalar", text: "Hozir qaysi mashinalar bo'sh turibdi va qancha vaqtdan beri?", keys: ["manager_vehicles_view", "monitoring_view"] },
    { title: "Yo'ldagi mashinalar", text: "Hozir yo'lda qaysi mashinalar bor, qayerga ketyapti?", keys: ["manager_vehicles_view", "monitoring_view"] },
    { title: "GPS muammolari", text: "Qaysi mashinalarda GPS signal yo'q yoki uzoq vaqtdan beri o'chiq?", keys: ["monitoring_view"] },
    { title: "Me'yordan oshgan reyslar", text: "Shu oy yo'nalish me'yoridan ko'p yurgan reyslarni ko'rsat", keys: ["route_norms_view"] },
    { title: "Bugungi kassa", text: "Bugun kassada qancha kirim va chiqim bo'ldi?", keys: ["manager_cashflow_view", "kassa_cashier_view", "kassa_payer_view"] },
    { title: "Eng foydali mashinalar", text: "Shu oy eng ko'p foyda qilgan 10 ta mashinani grafikda ko'rsat", keys: ["financial_result_view"] },
    { title: "Oylar bo'yicha foyda", text: "Oxirgi 3 oyda oylar bo'yicha tushum va xarajatni grafikda ko'rsat", keys: ["financial_result_view", "finance_view"] },
    { title: "Tejamkor haydovchilar", text: "Shu oy 100 km ga eng kam yoqilg'i sarflagan haydovchilar reytingi", keys: ["hr_drivers_view"] },
    { title: "Haydovchilar reytingi", text: "Shu oy eng ko'p reys qilgan va eng ko'p tushum keltirgan haydovchilar", keys: ["hr_drivers_view"] },
    { title: "Texnik ko'rik", text: "Qaysi mashinalarning texnik ko'rigi yoki hujjati yaqinda tugaydi?", keys: ["manager_tech_check_view", "tech_base_view"] },
    { title: "Ombor qoldig'i", text: "Omborda qaysi ehtiyot qismlar kam qoldi?", keys: ["warehouse_view"] },
    { title: "Bajarilgan reyslar", text: "Shu oy bajarilgan reyslarni firmalar bo'yicha jamlab ber", keys: ["accounting_view"] },
    { title: "Taklif berish", text: "Tizimda bir narsani yaxshilashni taklif qilmoqchiman", keys: [] },
]

export const pickStarters = (allowed: (keys: string[]) => boolean, seed: number): Starter[] => {
    const ok = STARTER_POOL.filter((s) => s.keys.length > 0 && allowed(s.keys))
    const shuffled = ok
        .map((s, i) => ({ s, r: Math.sin(seed * 9301 + i * 49297) }))
        .sort((a, b) => a.r - b.r)
        .map((x) => x.s)
    const out = shuffled.slice(0, 3)
    const last = STARTER_POOL[STARTER_POOL.length - 1]
    if (last) out.push(last)
    return out
}

export const groupLabel = (iso: string) => {
    const d = new Date(iso)
    const today = new Date()
    const diff = Math.floor((today.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000)
    return diff <= 0 ? "Bugun" : diff === 1 ? "Kecha" : diff < 7 ? "Shu hafta" : "Avvalroq"
}

export const errText = (e: unknown) =>
    (e as { response?: { data?: { detail?: string | undefined } | undefined } | undefined } | undefined)?.response?.data?.detail || "Xatolik yuz berdi"
