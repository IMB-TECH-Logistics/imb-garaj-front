import InvestorSharesPage from "@/pages/home/investor-ulush"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-ulush/")({
    component: InvestorSharesPage,
})
