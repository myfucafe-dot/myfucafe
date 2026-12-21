"use client";

import { useActionState } from "react";
import { saveProduct } from "./actions";
import Status from "@/components/Status";
import { btnCls, inputCls, labelCls } from "@/components/ui";
import { PRODUCT_IMAGES } from "@/lib/product-images";

export type ProductRow = {
  id: string; code: string; name: string; price: number; image: string; track_stock: boolean;
  stock_qty: number; active: boolean; category_id: string | null; cost: number;
};
export type Cat = { id: string; name: string };

export default function ProductForm({ p, cats }: { p?: ProductRow; cats: Cat[] }) {
  const [state, action, pending] = useActionState(saveProduct, {});
  return (
    <form action={action} className="grid gap-x-3 sm:grid-cols-2">
      {p && <input type="hidden" name="id" value={p.id} />}
      <div>
        <label className={labelCls} htmlFor={`n${p?.id}`}>Name</label>
        <input id={`n${p?.id}`} name="name" defaultValue={p?.name} required className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor={`c${p?.id}`}>Code</label>
        <input id={`c${p?.id}`} name="code" defaultValue={p?.code} required className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor={`pr${p?.id}`}>Selling price (₱)</label>
        <input id={`pr${p?.id}`} name="price" type="number" step="0.01" min="0" defaultValue={p?.price ?? 0} required className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor={`co${p?.id}`}>Cost (₱, owner only)</label>
        <input id={`co${p?.id}`} name="cost" type="number" step="0.01" min="0" defaultValue={p?.cost ?? 0} className={inputCls} />
      </div>
      <div>
        <label className={labelCls} htmlFor={`ca${p?.id}`}>Category</label>
        <select id={`ca${p?.id}`} name="category_id" defaultValue={p?.category_id ?? ""} className={inputCls}>
          <option value="">(none)</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>
      <div>
        <label className={labelCls} htmlFor={`im${p?.id}`}>Photo</label>
        <select id={`im${p?.id}`} name="image" defaultValue={p?.image ?? ""} className={inputCls}>
          <option value="">(no photo)</option>
          {PRODUCT_IMAGES.map((i) => <option key={i.path} value={i.path}>{i.label}</option>)}
        </select>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={p?.active ?? false} /> On the menu (active)</label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="track_stock" defaultChecked={p?.track_stock ?? false} /> Track stock</label>
        {p ? (
          p.track_stock && <span className="text-sm text-mute">Stock now: {p.stock_qty} (change it from the manager stock tools)</span>
        ) : (
          <label className="flex items-center gap-2 text-sm">Starting stock <input name="stock_qty" type="number" min="0" defaultValue={0} className="w-20 rounded-lg border-2 border-line bg-ivory px-2 py-1" /></label>
        )}
      </div>
      <div className="sm:col-span-2">
        <button disabled={pending} className={`${btnCls} mt-4`}>{pending ? "Saving…" : p ? "Save changes" : "Add product"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}
