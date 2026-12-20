"use client";

import { useActionState } from "react";
import { login, register, type FormState } from "@/app/auth/actions";

const input =
  "mt-1 w-full rounded-lg border-2 border-line bg-ivory px-3 py-2 text-base outline-none focus:border-brown";
const label = "mt-4 block text-xs font-bold uppercase tracking-wide text-mute";
const button =
  "mt-6 w-full cursor-pointer rounded-xl bg-brown px-4 py-3 font-semibold text-white hover:bg-esp disabled:cursor-not-allowed disabled:opacity-50";

const initial: FormState = {};

function Status({ state }: { state: FormState }) {
  if (state.error)
    return (
      <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="mt-4 rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">
        {state.message}
      </p>
    );
  return null;
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, initial);
  return (
    <form action={action} className="rounded-2xl border border-line bg-card p-6">
      <input type="hidden" name="next" value={next} />
      <label className={label} htmlFor="email">
        Email
      </label>
      <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      <label className={label} htmlFor="password">
        Password
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        className={input}
      />
      <Status state={state} />
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(register, initial);
  return (
    <form action={action} className="rounded-2xl border border-line bg-card p-6">
      <label className={label} htmlFor="full_name">
        Full name
      </label>
      <input id="full_name" name="full_name" autoComplete="name" required className={input} />
      <label className={label} htmlFor="email">
        Email
      </label>
      <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      <label className={label} htmlFor="password">
        Password (at least 8 characters)
      </label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        className={input}
      />
      <label className={label} htmlFor="confirm">
        Confirm password
      </label>
      <input
        id="confirm"
        name="confirm"
        type="password"
        autoComplete="new-password"
        minLength={8}
        required
        className={input}
      />
      <Status state={state} />
      <button type="submit" disabled={pending} className={button}>
        {pending ? "Creating account…" : "Create account"}
      </button>
    </form>
  );
}
