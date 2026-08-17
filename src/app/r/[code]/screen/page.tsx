import { ScreenView } from "@/components/ScreenView";

export const dynamic = "force-dynamic";

export default async function ScreenPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <ScreenView code={code} />;
}
