import { FlashAttemptPage } from "@/components/flash-anzan/flash-pages";
export default async function Page({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  return <FlashAttemptPage id={attemptId} />;
}
