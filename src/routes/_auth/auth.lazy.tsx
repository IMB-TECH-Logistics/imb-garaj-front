import { FormInput } from "@/components/form/input"
import { authResolver } from "@/lib/form-schemas/h2"
import { Button } from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LOGIN } from "@/constants/api-endpoints"
import {
    REDIRECT_PARAM,
    REFRESH_STORAGE_KEY,
    SESSION_EXPIRED_PARAM,
    TENANT_STORAGE_KEY,
} from "@/services/axios-instance"
import { usePost } from "@/hooks/usePost"
import { handleFormError } from "@/lib/show-form-errors"
import { createLazyFileRoute } from "@tanstack/react-router"
import { Globe, Truck } from "lucide-react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import type { ApiError } from "@/lib/api-error"

export const Route = createLazyFileRoute("/_auth/auth")({
    component: AuthComponent,
})

type Form = {
    username: string
    password: string
}

// Faqat ichki yo'l (`/...`) qabul qilinadi: tashqi manzilga yo'naltirish (open redirect) yo'q
const getRedirectPath = (value: string | null) =>
    value && /^\/(?![/\\])/.test(value) && !value.startsWith("/auth") ? value : "/"

const LANGS = [
    { code: "uz", label: "O'zbek", flag: "🇺🇿" },
    { code: "uz-Cyrl", label: "Ўзбек", flag: "🇺🇿" },
    { code: "ru", label: "Русский", flag: "🇷🇺" },
    { code: "en", label: "English", flag: "🇬🇧" },
    { code: "ja", label: "日本語", flag: "🇯🇵" },
]

function AuthComponent() {
    const query = new URLSearchParams(window.location.search)
    const sessionExpired = query.get(SESSION_EXPIRED_PARAM) === "1"
    const redirectPath = getRedirectPath(query.get(REDIRECT_PARAM))
    const { mutate, isPending } = usePost<unknown, { access: string; refresh: string }>({ meta: { skipGlobalError: true } })
    const { t, i18n } = useTranslation()
    const lng = i18n.resolvedLanguage ?? i18n.language
    const langCode = LANGS.some((l) => l.code === lng) ? lng : lng.split("-")[0]
    const current = LANGS.find((l) => l.code === langCode) ?? LANGS[0]!

    // GARAJ-06-AUTH-01: `disabled: isPending` xato kelgach maydon qiymatlarini formadan o'chirib yuborardi
    const form = useForm<Form>({ resolver: authResolver(t) })

    const onSubmit = form.handleSubmit((data) => {
        if (isPending) return
        mutate(LOGIN, data, {
            onSuccess(res) {
                localStorage.setItem("token", res.access)
                localStorage.setItem(REFRESH_STORAGE_KEY, res.refresh)
                localStorage.removeItem(TENANT_STORAGE_KEY)
                window.location.href = redirectPath
            },
            onError: (error) => {
                if ((error as ApiError | undefined)?.response?.data?.code === "invalid_credentials") {
                    toast.error(t("auth.invalid_credentials"))
                    return
                }
                handleFormError(error, form)
            },
        })
    })

    return (
        <div className="min-h-screen flex bg-white relative">
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        size="sm"
                        className="absolute top-4 right-4 z-50 gap-1.5 text-xs"
                    >
                        <Globe size={13} />
                        {current.flag} {current.label}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-40">
                    {LANGS.map((lang) => (
                        <DropdownMenuItem
                            key={lang.code}
                            onClick={() => i18n.changeLanguage(lang.code)}
                            className={langCode === lang.code ? "bg-accent" : ""}
                        >
                            <span className="mr-2">{lang.flag}</span>
                            {lang.label}
                        </DropdownMenuItem>
                    ))}
                </DropdownMenuContent>
            </DropdownMenu>

            <div className="hidden lg:flex lg:w-1/2 bg-[url(/volvo-veb.webp)] bg-cover px-8 pt-8 pb-5 flex-col justify-between relative overflow-hidden bg-center">
                <div className="absolute inset-0 bg-black/50" />

                <div className="relative z-10">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center">
                            <Truck className="w-6 h-6" />
                        </div>
                        <span className="text-2xl font-bold">GARAJ</span>
                    </div>
                    <div className="h-[55vh] w-full flex flex-col items-center justify-center">
                        <h2 className="text-4xl font-bold mb-4 leading-tight">
                            {t("auth.welcome")}
                        </h2>
                        <p className="text-lg text-center">
                            {t("auth.description")}
                        </p>
                    </div>
                </div>

                <div className="relative z-10 text-white/90">
                    {t("auth.copyright")}
                </div>
            </div>

            <div className="flex-1 flex items-center justify-center sm:p-8 p-4">
                <div className="w-full max-w-md">
                    <h1 className="text-3xl font-bold text-center sm:text-start mb-2 text-zinc-800">
                        {t("auth.title")}
                    </h1>
                    <p className="sm:mb-6 mb-2 text-gray-600 sm:text-lg text-sm">
                        {t("auth.subtitle")}
                    </p>
                    {/* Sahifa har doim oq fonda (mavzudan qat'i nazar) — majburiy '*' ham yorug' rangda: red-600, 4.8:1 */}
                    {sessionExpired && (
                        <p
                            role="alert"
                            className="mb-4 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900"
                        >
                            {t("messages.session_expired")}
                        </p>
                    )}
                    <form onSubmit={onSubmit} className="space-y-4 flex flex-col items-center [&_label_span]:!text-red-600">
                        <FormInput
                            name="username"
                            label={t("auth.username")}
                            methods={form}
                            required
                            className="bg-white border border-primary"
                            wrapperClassName="text-zinc-800"
                        />
                        <FormInput
                            name="password"
                            label={t("auth.password")}
                            type="password"
                            methods={form}
                            required
                            className="bg-white border border-primary"
                            wrapperClassName="text-zinc-800"
                        />
                        <Button
                            type="submit"
                            loading={isPending}
                            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                        >
                            {t("auth.submit")}
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    )
}
