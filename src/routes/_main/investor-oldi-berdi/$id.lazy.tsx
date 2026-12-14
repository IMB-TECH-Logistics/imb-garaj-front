import { createLazyFileRoute, Navigate } from "@tanstack/react-router"

const OldLedgerRoute = () => {
    const { id } = Route.useParams()
    return <Navigate to="/investor-royxati/$id" params={{ id }} replace />
}

export const Route = createLazyFileRoute("/_main/investor-oldi-berdi/$id")({
    component: OldLedgerRoute,
})
