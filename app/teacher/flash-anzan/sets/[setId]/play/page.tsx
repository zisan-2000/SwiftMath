import { FlashSetPage } from "@/components/flash-anzan/flash-pages";
export default async function Page({
  params,
}: {
  params: Promise<{ setId: string }>;
}) {
  const { setId } = await params;
  return <FlashSetPage role="TEACHER" id={setId} play />;
}
