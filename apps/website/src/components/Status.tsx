export type ActionState = { error?: string; message?: string };

export default function Status({ state }: { state: ActionState }) {
  if (state.error)
    return (
      <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-bad">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-ok">
        {state.message}
      </p>
    );
  return null;
}
