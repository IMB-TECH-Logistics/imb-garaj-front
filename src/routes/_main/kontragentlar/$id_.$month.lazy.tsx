import SettlementMonthPage from '@/pages/home/kontragent/settlement-month'
import { createLazyFileRoute } from '@tanstack/react-router'

const SettlementMonthRoute = () => {
  const { id, month } = Route.useParams()
  return <SettlementMonthPage id={Number(id)} month={month} />
}

export const Route = createLazyFileRoute('/_main/kontragentlar/$id/$month')({
  component: SettlementMonthRoute,
})
