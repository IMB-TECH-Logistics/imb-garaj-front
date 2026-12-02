import { Toaster } from "@/components/ui/sonner"
import {
    Link,
    Outlet,
    ScrollRestoration,
    createRootRoute,
} from "@tanstack/react-router"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import ThemeDataProvider from "@/layouts/color"
import { ConfirmProvider } from "@/layouts/confirm"
import { PromptProvider } from "@/layouts/prompt"
import { PromptWithCauseProvider } from "@/layouts/prompt-with-causer"
import { ThemeProvider } from "@/layouts/theme"
import { ViewProvider } from "@/layouts/view"
import { ModalProvider } from "@/providers/modal-provider"
import { useTranslation } from "react-i18next"
import { useTableArrowScroll } from "@/hooks/use-table-arrow-scroll"
import type { SearchParams } from '@/types/root'

function NotFound() {
    const { t } = useTranslation()
    return (
        <main className="grid place-items-center h-screen w-full bg-primary-foreground">
            <div className="shadow rounded-md p-4 flex flex-col gap-2">
                <Link to="/">
                    <Button>{t("core.not_found.back_home")}</Button>
                </Link>
                <Badge
                    variant={"destructive"}
                    className="text-center justify-center"
                >
                    {t("messages.not_found")}
                </Badge>
                <Link to="/auth">
                    <Button>{t("core.not_found.back_login")}</Button>
                </Link>
            </div>
        </main>
    )
}

export const Route = createRootRoute({
    component: RootComponent,
    validateSearch: (search: SearchParams): SearchParams => {
        return {
            page: search?.page ?? undefined,
            page_size: search?.page_size ?? undefined,
        }
    },
    notFoundComponent: NotFound,
})

function RootComponent() {
    useTableArrowScroll()
    return (
        <ModalProvider>
            <ThemeProvider defaultTheme="dark" storageKey="theme">
                <ThemeDataProvider>
                    <ConfirmProvider>
                        <PromptProvider>
                            <PromptWithCauseProvider>
                                <ViewProvider>
                                    <Outlet />
                                </ViewProvider>
                            </PromptWithCauseProvider>
                        </PromptProvider>
                    </ConfirmProvider>
                    <Toaster position="top-center" />
                </ThemeDataProvider>
            </ThemeProvider>
            <ScrollRestoration getKey={(location) => location.pathname} />
        </ModalProvider>
    )
}
