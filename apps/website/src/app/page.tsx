import Link from "next/link";

export default function Home() {
  return (
    <section className="py-10 text-center">
      <p className="text-sm uppercase tracking-widest text-brown">Calamba, Laguna</p>
      <h1 className="mt-3 font-serif text-5xl font-bold tracking-wide text-esp sm:text-6xl">
        MYFU Café
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-lg text-mute">
        Fresh coffee, bread and pastry from our food and beverage stall.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/menu"
          className="rounded-xl bg-brown px-6 py-3 font-semibold text-white hover:bg-esp"
        >
          See the menu
        </Link>
        <Link
          href="/register"
          className="rounded-xl border-2 border-brown px-6 py-3 font-semibold text-brown hover:bg-cream"
        >
          Create an account
        </Link>
      </div>
      <p className="mx-auto mt-10 max-w-md rounded-xl bg-cream px-4 py-3 text-sm text-mute">
        Online ordering is coming soon. For now, you can browse the menu and create an account.
      </p>
    </section>
  );
}
