import InvestorLedgerPage from "@/pages/home/investor-oldi-berdi"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-oldi-berdi/")({
    component: InvestorLedgerPage,
})
