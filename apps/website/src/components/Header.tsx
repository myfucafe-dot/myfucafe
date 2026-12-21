import Link from "next/link";
import { getCurrentProfile } from "@/lib/supabase/server";
import { logout } from "@/app/auth/actions";
import { AREA_LABEL, areasFor } from "@/lib/roles";

const link = "rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/10";

export default async function Header() {
  let ctx: Awaited<ReturnType<typeof getCurrentProfile>> = null;
  try {
    ctx = await getCurrentProfile();
  } catch {
    // Settings missing or Supabase unreachable: still show the public header.
    ctx = null;
  }
  const role = ctx?.profile?.active ? ctx.profile.role : null;
  const areas = areasFor(role);

  return (
    <header className="bg-esp text-ivory">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link href="/" className="font-serif text-2xl font-bold tracking-[0.14em]">
          MYFU
        </Link>
        <nav className="flex flex-wrap items-center gap-1">
          <Link href="/menu" className={link}>
            Menu
          </Link>
          <Link href="/about" className={link}>
            About
          </Link>
          {areas.map((a) => (
            <Link key={a} href={`/${a}`} className={link}>
              {AREA_LABEL[a]}
            </Link>
          ))}
          {ctx ? (
            <>
              <Link href="/account" className={link}>
                Account
              </Link>
              <form action={logout}>
                <button type="submit" className={`${link} cursor-pointer`}>
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className={link}>
                Log in
              </Link>
              <Link href="/register" className="rounded-lg bg-gold px-3 py-2 text-sm font-semibold text-esp">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
