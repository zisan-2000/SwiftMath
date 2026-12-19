import { Coach } from "@/components/smart-coach/coach";
import { defaults, summarize } from "@/lib/smart-coach/progress";
import { connection } from "next/server";

const demoReport = (p: typeof defaults) => summarize(p, [], [], Date.now());

export default async function Demo() {
  await connection();
  const policy = { ...defaults, count: 1, guardian: true };
  return (
    <main className="mx-auto w-full max-w-4xl p-4">
      <Coach
        name="বন্ধু"
        demo
        scope="demo"
        initial={{ policy, report: demoReport(policy) }}
      />
    </main>
  );
}
