import { cookies } from "next/headers";
import { readPassport } from "@/server/coach-pass";
import { Passport } from "@/components/smart-coach/passport";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const key = "coach-pass";
export const metadata = {
  title: "Guardian Learning Passport",
  robots: { index: false, follow: false },
};
export default async function Guardian({
  searchParams,
}: {
  searchParams: Promise<{ invalid?: string }>;
}) {
  const secret = (await cookies()).get(key)?.value;
  const data = secret ? await readPassport(secret) : null;
  return (
    <main
      lang="bn"
      className="mx-auto w-full max-w-4xl bg-background p-5 leading-relaxed sm:p-10"
    >
      <p lang="en" className="text-sm font-semibold">
        Guardian Learning Passport
      </p>
      {data ? (
        <>
          <header className="my-4 flex flex-wrap justify-between gap-4">
            <div className="min-w-0 wrap-anywhere">
              <h1 className="text-2xl font-bold">{data.name}</h1>
              <p>{data.institute}</p>
            </div>
            <form action="/guardian/session" method="post">
              <input type="hidden" name="close" value="1" />
              <Button variant="outline" type="submit">
                দেখা শেষ করুন
              </Button>
            </form>
          </header>
          <Passport report={data.report} policy={data.policy} />
        </>
      ) : (
        <form
          action="/guardian/session"
          method="post"
          className="mt-6 grid max-w-lg gap-4 rounded-2xl border bg-card p-6"
        >
          <h1 className="text-2xl font-bold">সন্তানের শেখার খাতা</h1>
          <p>
            প্রতিষ্ঠান থেকে পাওয়া একবারের কোডটি ১৫ মিনিটের মধ্যে ব্যবহার করুন।
            এই ডিভাইসে এক দিন ফল দেখা যাবে। শেয়ার করা ডিভাইসে শেষে ‘দেখা শেষ
            করুন’ চাপুন।
          </p>
          {(secret || (await searchParams).invalid) && (
            <p role="alert">প্রবেশের অনুমতি পাওয়া যায়নি। নতুন কোড নিন।</p>
          )}
          <label>
            প্রবেশ কোড
            <Input
              name="code"
              required
              autoComplete="off"
              maxLength={32}
              spellCheck={false}
            />
          </label>
          <Button type="submit">পাসপোর্ট খুলুন</Button>
        </form>
      )}
    </main>
  );
}
