import { HostView } from "@/components/HostView";

export const dynamic = "force-dynamic";

export default async function HostPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ h?: string }>;
}) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  return <HostView code={code} hostToken={sp.h ?? null} />;
}
