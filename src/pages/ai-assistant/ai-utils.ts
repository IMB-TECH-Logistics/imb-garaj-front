export const SUGGESTIONS = [
    { title: "Bugungi reyslar", text: "Bugun qanaqa reyslar bor?" },
    { title: "Oylik reestr", text: "Shu oy reestrini tortib ber" },
    { title: "Nega o'zgardi?", text: "01 319 MKA kontaktida raqam nega o'zgarib qolgan?" },
    { title: "Taklif berish", text: "Tizimda bir narsani yaxshilashni taklif qilmoqchiman" },
]

export const groupLabel = (iso: string) => {
    const d = new Date(iso)
    const today = new Date()
    const diff = Math.floor((today.setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000)
    return diff <= 0 ? "Bugun" : diff === 1 ? "Kecha" : diff < 7 ? "Shu hafta" : "Avvalroq"
}

export const errText = (e: unknown) =>
    (e as { response?: { data?: { detail?: string | undefined } | undefined } | undefined } | undefined)?.response?.data?.detail || "Xatolik yuz berdi"
