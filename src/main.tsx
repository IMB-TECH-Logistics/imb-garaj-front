import "./main.css"
import "@/lib/chunk-reload"
import { i18nReady } from "@/i18n/i18n"

// Avval joriy til paketi yuklanadi, keyin ilova (route daraxti, provayderlar) — matnlar birinchi chizishdayoq tayyor.
i18nReady.then(() => import("./app"))
