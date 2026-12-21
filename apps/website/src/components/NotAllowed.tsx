import Link from "next/link";

export default function NotAllowed({ who }: { who: string }) {
  return (
    <div className="max-w-md">
      <h1 className="font-serif text-3xl font-bold text-esp">Not allowed</h1>
      <p className="mt-3 text-mute">
        This area is for {who} only. If you should have access, ask the owner or an admin to update your role.
      </p>
      <Link href="/account" className="mt-4 inline-block font-semibold text-brown underline">
        Back to my account
      </Link>
    </div>
  );
}
