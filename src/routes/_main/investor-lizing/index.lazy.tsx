import InvestorLeasingPage from "@/pages/home/investor-lizing"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-lizing/")({
    component: InvestorLeasingPage,
})
