import Link from "next/link";
import { RegisterForm } from "@/components/AuthForms";

export const metadata = { title: "Register · MYFU Café" };

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-sm">
      <h1 className="font-serif text-3xl font-bold text-esp">Create an account</h1>
      <p className="mt-2 text-sm text-mute">
        Customer accounts are for online ordering, which is coming soon.
      </p>
      <div className="mt-4">
        <RegisterForm />
      </div>
      <p className="mt-4 text-center text-sm text-mute">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-brown underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
