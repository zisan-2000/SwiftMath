import Link from "next/link";
export default function Unavailable() {
  return (
    <main lang="bn" className="mx-auto max-w-lg p-6">
      <h1 className="text-2xl font-bold">এই মুহূর্তে পাঠ খোলা যাচ্ছে না</h1>
      <p className="my-4">
        তোমার জন্য পাঠ চালু আছে কি না শিক্ষককে জিজ্ঞেস করো।
      </p>
      <Link className="underline" href="/student">
        ড্যাশবোর্ডে ফিরি
      </Link>
    </main>
  );
}
