import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { UnauthorizedError } from "@/lib/errors";

export interface AppUser {
  id: string;
  email: string;
}

/**
 * Resolve the authenticated user for the current request, creating the
 * corresponding application User row on first sign-in (same UUID as
 * Supabase Auth). Cached per-request.
 */
export const requireUser = cache(async (): Promise<AppUser> => {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    throw new UnauthorizedError();
  }

  await prisma.user.upsert({
    where: { id: user.id },
    update: {},
    create: { id: user.id, email: user.email },
  });

  return { id: user.id, email: user.email };
});
