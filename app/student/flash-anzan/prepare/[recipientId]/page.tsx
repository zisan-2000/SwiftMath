import { FlashPreparePage } from "@/components/flash-anzan/flash-pages";

export default async function Page({ params }: { params: Promise<{ recipientId: string }> }) {
  const { recipientId } = await params;
  return <FlashPreparePage recipientId={recipientId} />;
}
