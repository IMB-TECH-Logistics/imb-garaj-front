import InvestorShareSettingsPage from "@/pages/home/investor-ulush/settings"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-ulush/sozlamalar")({
    component: InvestorShareSettingsPage,
})
