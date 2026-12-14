import { useUser } from "@/constants/useUser"
import { useVstFinance } from "@/hooks/use-vst-finance"
import InvestorDetailPage from "@/pages/home/investor-royxati/detail"
import InvestorDetail from "@/pages/home/investors/detail"
import { createLazyFileRoute } from "@tanstack/react-router"

const InvestorDetailRoute = () => {
    const { id } = Route.useParams()
    const { data: me } = useUser()
    const vst = useVstFinance()
    if (!me) return null
    return vst ? <InvestorDetailPage id={Number(id)} /> : <InvestorDetail id={Number(id)} />
}

export const Route = createLazyFileRoute("/_main/investor-royxati/$id")({
    component: InvestorDetailRoute,
})
