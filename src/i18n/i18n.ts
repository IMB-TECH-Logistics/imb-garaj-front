import i18n, { type BackendModule } from "i18next"
import LanguageDetector from "i18next-browser-languagedetector"
import { initReactI18next } from "react-i18next"

// Til paketlari (~1 MB, 5 til) endi bosh bundle'ga kirmaydi: faqat kerakli til
// (va fallback til) alohida chunk sifatida yuklanadi. Matnlar o'zgarmagan.
const LOADERS: Record<string, () => Promise<{ default: Record<string, unknown> }>> = {
    uz: () => import("./locales/uz/common.json"),
    "uz-Cyrl": () => import("./locales/uz-Cyrl/common.json"),
    ru: () => import("./locales/ru/common.json"),
    en: () => import("./locales/en/common.json"),
    ja: () => import("./locales/ja/common.json"),
}

const lazyLocales: BackendModule = {
    type: "backend",
    init() {},
    read(language, namespace, callback) {
        const load = namespace === "common" ? LOADERS[language] : undefined
        if (!load) return callback(null, {})
        load().then(
            (m) => callback(null, m.default),
            (err) => callback(err, null),
        )
    },
}

const syncDocumentLang = (lng?: string) => {
    document.documentElement.lang = (lng || "uz").split("-")[0]!
}

i18n.on("languageChanged", syncDocumentLang)

// main.tsx ilovani shu va'da bajarilgach yuklaydi (modul darajasidagi i18n.t() chaqiruvlari kalit emas, matn qaytarsin).
export const i18nReady = i18n
    .use(lazyLocales)
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
        ns: ["common"],
        defaultNS: "common",
        fallbackLng: { ja: ["en"], "uz-Cyrl": ["uz"], default: ["uz"] },
        detection: {
            order: ["localStorage"],
            caches: ["localStorage"],
            lookupLocalStorage: "garage_lang",
        },
        interpolation: { escapeValue: false },
    })

export default i18n
