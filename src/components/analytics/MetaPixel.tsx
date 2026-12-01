"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

const ID = "1559771259535754";
const KEY = "rc_meta_consent";
type Pixel = (...args: unknown[]) => void;
export function trackMeta(name: string, data: Record<string, unknown> = {}, eventId?: string) {
  try {
    if (localStorage.getItem(KEY) !== "yes" || /^\/(admin|auth)(\/|$)/.test(window.location.pathname)) return false;
    const fbq = (window as Window & { fbq?: Pixel }).fbq;
    if (!fbq) return false;
    if (eventId) fbq("track", name, data, { eventID: eventId });
    else fbq("track", name, data);
    return true;
  } catch { return false; /* Analytics must not interrupt shopping. */ }
}
let lastPath = "";
export default function MetaPixel() {
  const path = usePathname();
  const [consent, setConsent] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const storefront = !!path && !/^\/(admin|auth)(\/|$)/.test(path);
  useEffect(() => { try { setConsent(localStorage.getItem(KEY) || "unset"); } catch { setConsent("no"); } }, []);
  useEffect(() => {
    if (!ready || consent !== "yes" || !storefront) { lastPath = ""; return; }
    if (path && lastPath !== path) {
      lastPath = path;
      trackMeta("PageView");
      const product = document.querySelector<HTMLElement>("[data-meta-product]");
      if (product?.dataset.metaProduct) {
        trackMeta("ViewContent", { content_ids: [product.dataset.metaProduct], content_type: "product", value: Number(product.dataset.metaPrice), currency: "TJS" });
      }
      if (path === "/checkout") {
        try {
          const cart = JSON.parse(localStorage.getItem("rc_cars_tj_cart") || "[]") as { id: string; price: number; quantity: number }[];
          if (Array.isArray(cart) && cart.length) trackMeta("InitiateCheckout", { content_ids: cart.map(i => i.id), content_type: "product", value: cart.reduce((sum, i) => sum + i.price * i.quantity, 0), currency: "TJS", num_items: cart.reduce((sum, i) => sum + i.quantity, 0) });
        } catch { /* Invalid cart. */ }
      }
    }
  }, [path, ready, consent, storefront]);
  function choose(value: string) {
    try { localStorage.setItem(KEY, value); setConsent(value); if (value === "no") { (window as Window & { fbq?: Pixel }).fbq?.("consent", "revoke"); window.location.reload(); } } catch { setConsent("no"); }
  }
  if (!storefront) return null;
  return <>
    {consent === "yes" && <Script id="rc-meta-pixel" strategy="afterInteractive" onReady={() => setReady(true)}>{`
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('set','autoConfig',false,'${ID}');fbq('init','${ID}');
    `}</Script>}
    {consent === "unset" && <aside className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-xl rounded-xl bg-neutral-900 p-4 text-white shadow-xl" role="region" aria-label="Танзимоти махфият">
      <p>Оё барои таҳлили реклама истифодаи Meta Pixel-ро иҷозат медиҳед?</p>
      <div className="mt-3 flex gap-3"><button onClick={() => choose("yes")} className="rounded bg-orange-500 px-4 py-2 text-black">Иҷозат</button><button onClick={() => choose("no")} className="rounded border px-4 py-2">Не</button></div>
    </aside>}
    {(consent === "yes" || consent === "no") && <button className="fixed bottom-2 right-2 z-40 rounded bg-neutral-800 px-2 py-1 text-xs text-white" onClick={() => setConsent("unset")}>Махфият</button>}
  </>;
}
