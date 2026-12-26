import PreJoinDetailPage from '@/pages/home/investor-royxati/pre-join-detail'
import { createLazyFileRoute } from '@tanstack/react-router'

const PreJoinDetailRoute = () => {
  const { id, vehicle, month } = Route.useParams()
  return <PreJoinDetailPage id={id} vehicle={vehicle} month={month} />
}

export const Route = createLazyFileRoute(
  '/_main/investor-royxati/$id/$vehicle/$month',
)({
  component: PreJoinDetailRoute,
})
