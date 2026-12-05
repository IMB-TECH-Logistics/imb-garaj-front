import OfficeFundPage from "@/pages/home/ofis-fondi"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/ofis-fondi/")({
    component: OfficeFundPage,
})
