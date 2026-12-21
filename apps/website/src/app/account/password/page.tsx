import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/supabase/server";
import PasswordForm from "./PasswordForm";

export const metadata = { title: "Change password · MYFU Café" };

export default async function PasswordPage() {
  const ctx = await getCurrentProfile();
  if (!ctx) redirect("/login?next=/account/password");
  return (
    <div>
      <h1 className="font-serif text-3xl font-bold text-esp">Change password</h1>
      <p className="mb-4 mt-1 text-sm text-mute">Choose a password only you know. Never share it.</p>
      <PasswordForm />
    </div>
  );
}
