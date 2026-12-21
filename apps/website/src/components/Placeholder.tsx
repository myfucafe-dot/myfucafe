export default function Placeholder({ title, who, items }: { title: string; who: string; items: string[] }) {
  return (
    <div className="max-w-xl">
      <h1 className="font-serif text-3xl font-bold text-esp">{title}</h1>
      <p className="mt-1 text-sm text-mute">Access: {who}</p>
      <div className="mt-4 rounded-2xl border border-line bg-card p-4">
        <p className="text-sm font-semibold">Not built yet. Planned for this area:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-mute">
          {items.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
