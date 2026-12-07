import InvestorMonthPage from "@/pages/home/investor-ulush/month"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-ulush/$month")({
    component: InvestorMonthPage,
})
