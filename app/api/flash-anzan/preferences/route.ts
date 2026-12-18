import { getCurrentUser } from "@/lib/session";
import { FlashError } from "@/lib/flash-anzan";
import { saveFlashPreference } from "@/server/flash-anzan";

// An independent request keeps volume changes out of the assessment action queue.
export async function PUT(request: Request) {
  const origin = new URL(process.env.BETTER_AUTH_URL || request.url).origin;
  if (request.headers.get("origin") !== origin)
    return new Response(null, { status: 403 });
  const user = await getCurrentUser();
  if (!user) return new Response(null, { status: 401 });
  try {
    await saveFlashPreference(user, await request.json());
    return new Response(null, { status: 204 });
  } catch (error) {
    if (error instanceof FlashError || error instanceof SyntaxError)
      return new Response(null, { status: 400 });
    return new Response(null, { status: 500 });
  }
}
