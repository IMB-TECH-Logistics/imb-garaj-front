import InvestorListPage from "@/pages/home/investor-royxati"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-royxati/")({
    component: InvestorListPage,
})
