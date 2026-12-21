import { getOverview } from "@/lib/admin/overview";
import { Overview } from "@/components/admin/Overview";
export default async function Panel() {
  const overview = await getOverview();
  return <Overview data={overview} />;
}
