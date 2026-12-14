import { createLazyFileRoute, Navigate } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/investor-oldi-berdi/")({
    component: () => <Navigate to="/investor-royxati" replace />,
})
