import Link from "next/link";
import { LoginForm } from "@/components/AuthForms";
import { safeNext } from "@/lib/format";

export const metadata = { title: "Log in · MYFU Café" };

export default async function LoginPage(props: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await props.searchParams;
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="font-serif text-3xl font-bold text-esp">Log in</h1>
      {error === "confirm" && (
        <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
          The confirmation link did not work. It may have expired. Try logging in, or register again.
        </p>
      )}
      <div className="mt-4">
        <LoginForm next={safeNext(next)} />
      </div>
      <p className="mt-4 text-center text-sm text-mute">
        No account yet?{" "}
        <Link href="/register" className="font-semibold text-brown underline">
          Register
        </Link>
      </p>
    </div>
  );
}
