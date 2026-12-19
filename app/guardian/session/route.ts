import { NextRequest, NextResponse } from "next/server";
import { forget, redeem } from "@/server/coach-pass";

// A real POST/303/GET keeps the one-use code out of URLs and ensures the
// browser has applied the new cookie before rendering the protected page.
export async function POST(request: NextRequest) {
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  if (
    request.headers.get("origin") !== origin ||
    !request.headers
      .get("content-type")
      ?.startsWith("application/x-www-form-urlencoded") ||
    Number(request.headers.get("content-length")) > 1024
  )
    return new Response(null, { status: 403 });
  const form = await request.formData();
  const previous = request.cookies.get("coach-pass")?.value;
  const closing = form.get("close") === "1";
  const value = closing ? null : await redeem(String(form.get("code")).trim());
  const response = new NextResponse(null, {
    status: 303,
    headers: {
      Location: closing || value ? "/guardian" : "/guardian?invalid=1",
      "Cache-Control": "private, no-store",
    },
  });
  if (closing || value) {
    if (previous) await forget(previous);
    response.cookies.set("coach-pass", value ?? "", {
      httpOnly: true,
      sameSite: "strict",
      secure: origin.startsWith("https://"),
      path: "/guardian",
      maxAge: closing ? 0 : 86400,
    });
  }
  return response;
}
