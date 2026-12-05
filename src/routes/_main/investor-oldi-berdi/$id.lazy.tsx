import InvestorLedgerDetailPage from "@/pages/home/investor-oldi-berdi/detail"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-oldi-berdi/$id")({
    component: InvestorLedgerDetailPage,
})
