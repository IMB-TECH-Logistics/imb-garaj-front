import LeasingDetailPage from "@/pages/home/investor-lizing/detail"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-lizing/$id")({
    component: LeasingDetailPage,
})
