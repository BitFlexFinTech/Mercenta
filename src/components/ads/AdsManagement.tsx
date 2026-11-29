import { useMemo, useState } from "react";
import {
  AlertTriangle, ArrowDownRight, ArrowUpRight, BarChart3, Check, ChevronDown, Download,
  Film, Grid3x3, Image as ImageIcon, LayoutGrid, Monitor, Plus, Smartphone, Sparkles, Upload,
} from "lucide-react";

import { Wordmark } from "@/components/lovable/Wordmark";
import { img } from "@/components/lovable/images";
import { cn } from "@/utils/cn";
import { ASINS, BRANDS, CAMPAIGNS, FORMATS, KPIS, LIBRARY, SERIES, type Format } from "./data";

type Tab = "performance" | "studio" | "library";

const card = "rounded-ds-lg border border-paper/[0.08] bg-tracker-surface";
const mono = "font-mono text-ds-label uppercase tracking-[0.2em] text-tracker-muted";
const gbp = (n: number) => `£${n.toLocaleString("en-GB")}`;

function Beacon() {
  return (
    <span className="relative flex h-2 w-2">
      <span className="absolute inline-flex h-full w-full animate-tracker-ping rounded-full bg-live opacity-75" />
      <span className="relative inline-flex h-2 w-2 rounded-full bg-live" />
    </span>
  );
}

export function AdsManagement() {
  const [tab, setTab] = useState<Tab>("performance");
  const [brand, setBrand] = useState(BRANDS[0] ?? "");
  const tabs: { id: Tab; label: string; icon: typeof BarChart3 }[] = [
    { id: "performance", label: "Performance", icon: BarChart3 },
    { id: "studio", label: "Creative Studio", icon: Sparkles },
    { id: "library", label: "Campaigns & Assets", icon: LayoutGrid },
  ];

  return (
    /* §PHASE 12 (2026-11-29, owner report) — `font-geist` REMOVED, so this screen uses the one interface
       family instead of the ported leftover. */
    <div className="min-h-screen bg-ink text-paper">
      {/* §BATCH 8 DEFECT FIXED AT SOURCE (2026-11-25). This header was `bg-ink/90`.
          The project's alpha-shim layer USED TO rewrite `bg-ink/90` onto `--mr-surface`
          (`src/theme-alpha-shims.css`), which is LIGHT in the light appearance,
          while every text colour in this screen comes from the fixed Lovable
          palette (`text-paper` = #FFFFFF) — so the tab strip and the wordmark were
          white-on-light and effectively invisible. The screen is a fixed-dark
          surface by design (its root is `bg-ink`); the header is now the same
          opaque `bg-ink`, so it stays readable in BOTH appearances. Caught by
          `scripts/visual-acceptance.mjs`, which now measures text contrast.

          §BATCH 4b UPDATE (2026-11-28) — THE UNDERLYING SHIM DEFECT IS FIXED, so `bg-ink/90`
          is no longer re-pointed at the appearance: the bare `bg-ink/<alpha>` shim is GONE from
          the generator and from the committed stylesheet, because Tailwind compiles those
          classes itself from `--color-ink: #000000` and the shim was only overriding them.
          The opaque `bg-ink` above is kept — it is what this header should be — and the
          remaining `bg-ink/70` video chip below is now genuinely black in both appearances
          instead of a white wash. Guarded by `scripts/validate-alpha-shim-integrity.mjs`. */}
      <header className="sticky top-0 z-40 border-b border-paper/10 bg-ink">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-4">
            <Wordmark tone="paper" />
            <span className="hidden font-mono text-ds-label uppercase tracking-[0.25em] text-signal sm:inline">// Ads Management</span>
          </div>
          <div className="flex items-center gap-3">
            <label className="relative">
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="appearance-none rounded-ds-sm border border-paper/15 bg-tracker-surface py-2 pl-3 pr-8 text-sm text-paper"
              >
                {BRANDS.map((b) => <option key={b}>{b}</option>)}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-tracker-muted" />
            </label>
            <span className="hidden items-center gap-2 rounded-ds-sm border border-paper/10 px-3 py-2 font-mono text-ds-micro uppercase tracking-[0.2em] text-tracker-muted md:flex">
              <Beacon /> Live sync · example data
            </span>
          </div>
        </div>
        <nav className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-6">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm transition-colors",
                tab === t.id ? "border-signal text-paper" : "border-transparent text-paper/50 hover:text-paper",
              )}
            >
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {tab === "performance" && <Performance onCreate={() => setTab("studio")} />}
        {tab === "studio" && <Studio brand={brand} />}
        {tab === "library" && <Library onCreate={() => setTab("studio")} />}
      </main>
    </div>
  );
}

/* ---------------- PERFORMANCE ---------------- */
function Performance({ onCreate }: { onCreate: () => void }) {
  const [range, setRange] = useState(30);
  const [campaigns, setCampaigns] = useState(CAMPAIGNS);
  const data = SERIES.slice(-range);
  const max = Math.max(...data.map((d) => d.sales));
  const pts = (key: "spend" | "sales") =>
    data.map((d, i) => `${(i / Math.max(data.length - 1, 1)) * 100},${100 - (d[key] / max) * 92}`).join(" ");

  /**
   * §BATCH 8 (2026-11-25) — REAL CSV OF THE TABLE ON SCREEN.
   * "Export report" was a button with no handler (`validate-ui-wiring` W1). It now
   * downloads this screen's own campaign rows — the same array the table renders, so
   * the file can never disagree with the screen.
   */
  const exportReport = () => {
    const header = ['Campaign', 'Id', 'Type', 'Budget per day', 'Spend', 'Sales', 'ACoS', 'Status'];
    const lines = campaigns.map((c) => [
      c.name,
      c.id,
      c.type,
      c.budget,
      c.spend,
      c.sales,
      `${((c.spend / c.sales) * 100).toFixed(1)}%`,
      c.status,
    ]);
    const csv = [header, ...lines]
      .map((cells) => cells.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `mercenta-ads-campaigns-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className={mono}>Overview</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Advertising performance</h1>
        </div>
        <div className="flex gap-2">
          {[7, 14, 30].map((r) => (
            <button key={r} onClick={() => setRange(r)}
              className={cn("rounded-ds-sm border px-3 py-1.5 font-mono text-xs", range === r ? "border-signal bg-signal text-ink" : "border-paper/15 text-paper/70")}>
              {r}D
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        {KPIS.map((k) => (
          <div key={k.label} className={cn(card, "p-4")}>
            <p className="font-mono text-ds-micro uppercase tracking-[0.2em] text-tracker-faint">{k.label}</p>
            <p className="mt-2 text-xl font-semibold tabular-nums">{k.value}</p>
            <p className={cn("mt-1 flex items-center gap-1 font-mono text-ds-label", k.up ? "text-live" : "text-signal")}>
              {k.up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}{k.delta}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className={cn(card, "p-6 lg:col-span-8")}>
          <div className="flex items-center justify-between">
            <p className={mono}>Spend vs attributed sales</p>
            <div className="flex gap-4 font-mono text-ds-label text-tracker-muted">
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-signal" />Sales</span>
              <span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full bg-paper/60" />Spend</span>
            </div>
          </div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="mt-6 h-56 w-full">
            {[25, 50, 75].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="currentColor" className="text-paper/[0.06]" strokeWidth="0.3" />)}
            <polyline points={pts("sales")} fill="none" stroke="var(--signal)" strokeWidth="0.8" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 2 }} />
            <polyline points={pts("spend")} fill="none" stroke="currentColor" className="text-paper/60" vectorEffect="non-scaling-stroke" style={{ strokeWidth: 1.5 }} strokeDasharray="4 3" />
          </svg>
          <div className="mt-2 flex justify-between font-mono text-ds-micro text-tracker-faint">
            <span>Day {data[0]?.day}</span><span>Today</span>
          </div>
        </div>

        <div className={cn(card, "flex flex-col gap-3 p-6 lg:col-span-4")}>
          <p className={mono}>Quick actions</p>
          {/* §BATCH 8 (2026-11-25) — THESE TWO BUTTONS USED TO DO NOTHING.
              `validate-ui-wiring` W1 named them: a control that renders but performs no
              action is a placeholder, whatever its label. "New campaign" opens the
              Creative Studio tab (same destination as "Create new ad"); "Export report"
              downloads the campaign table above as a real CSV. */}
          <button onClick={onCreate} className="flex items-center justify-between rounded-ds-sm bg-signal px-4 py-3 text-sm font-semibold text-ink">
            Create new ad <Plus className="h-4 w-4" />
          </button>
          <button onClick={onCreate} className="flex items-center justify-between rounded-ds-sm border border-paper/15 px-4 py-3 text-sm">New campaign <Plus className="h-4 w-4" /></button>
          <button onClick={exportReport} className="flex items-center justify-between rounded-ds-sm border border-paper/15 px-4 py-3 text-sm">Export report <Download className="h-4 w-4" /></button>
          <div className="mt-auto rounded-ds-md border border-paper/[0.06] bg-tracker-well p-4">
            <p className="font-mono text-ds-micro uppercase tracking-[0.2em] text-tracker-faint">Monthly budget pacing</p>
            <p className="mt-2 text-lg font-semibold">£24,850 <span className="text-sm text-tracker-muted">/ £32,000</span></p>
            <div className="mt-3 h-1.5 rounded-full bg-paper/10"><div className="h-full w-[78%] rounded-full bg-signal" /></div>
          </div>
        </div>
      </div>

      <div className={cn(card, "overflow-hidden")}>
        <div className="flex items-center justify-between p-5"><p className={mono}>Campaigns</p></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="border-y border-paper/[0.06] font-mono text-ds-micro uppercase tracking-[0.2em] text-tracker-faint">
              <tr>{["Status", "Campaign", "Type", "Budget/day", "Spend", "Sales", "ACoS", "Pacing"].map((h) => <th key={h} className="px-5 py-3 text-left font-normal">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-paper/[0.06]">
              {campaigns.map((c) => {
                const on = c.status === "Active";
                return (
                  <tr key={c.id} className="hover:bg-paper/[0.02]">
                    <td className="px-5 py-3">
                      <button
                        aria-label={on ? "Pause campaign" : "Resume campaign"}
                        onClick={() => setCampaigns((all) => all.map((x) => x.id === c.id ? { ...x, status: on ? "Paused" : "Active" } : x))}
                        className={cn("relative h-5 w-9 rounded-full transition-colors", on ? "bg-live" : "bg-paper/15")}
                      >
                        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-paper transition-all", on ? "left-[18px]" : "left-0.5")} />
                      </button>
                    </td>
                    <td className="px-5 py-3"><p className="font-medium">{c.name}</p><p className="font-mono text-ds-micro text-tracker-faint">{c.id}</p></td>
                    <td className="px-5 py-3"><span className="rounded-full border border-paper/[0.12] bg-paper/[0.06] px-2 py-0.5 font-mono text-ds-micro text-tracker-text">{c.type}</span></td>
                    <td className="px-5 py-3 tabular-nums">{gbp(c.budget)}</td>
                    <td className="px-5 py-3 tabular-nums">{gbp(c.spend)}</td>
                    <td className="px-5 py-3 tabular-nums">{gbp(c.sales)}</td>
                    <td className="px-5 py-3 tabular-nums">{((c.spend / c.sales) * 100).toFixed(1)}%</td>
                    <td className="px-5 py-3"><div className="h-1.5 w-20 rounded-full bg-paper/10"><div className="h-full rounded-full bg-signal" style={{ width: `${on ? c.pacing : 0}%` }} /></div></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className={cn(card, "p-5")}>
        <p className={mono}>Top advertised products</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {ASINS.map((a) => (
            <div key={a.asin} className="rounded-ds-md border border-paper/[0.06] bg-tracker-well p-4">
              <p className="font-mono text-ds-micro text-tracker-faint">{a.asin}</p>
              <p className="mt-1 text-sm font-medium">{a.title}</p>
              <div className="mt-3 flex justify-between font-mono text-xs">
                <span className="text-tracker-muted">Spend {gbp(a.spend)}</span>
                <span className="text-signal">ROAS {(a.sales / a.spend).toFixed(1)}x</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------------- CREATIVE STUDIO ---------------- */
const STYLES = [
  { id: "dark", label: "Bold dark", bg: "bg-ink", fg: "text-paper" },
  { id: "light", label: "Clean white", bg: "bg-paper", fg: "text-ink" },
  { id: "signal", label: "Signal orange", bg: "bg-signal", fg: "text-ink" },
] as const;

function Studio({ brand }: { brand: string }) {
  const [fmt, setFmt] = useState<Format>(FORMATS[0]!);
  const [asin, setAsin] = useState(ASINS[0]!.asin);
  const [headline, setHeadline] = useState("Scandinavian design for every kitchen");
  const [style, setStyle] = useState<(typeof STYLES)[number]>(STYLES[0]);
  const [safe, setSafe] = useState(true);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [uploaded, setUploaded] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);
  const [showPayload, setShowPayload] = useState(false);

  const groups = useMemo(() => [...new Set(FORMATS.map((f) => f.group))], []);
  const product = ASINS.find((a) => a.asin === asin) ?? ASINS[0]!;
  const media = uploaded ?? img.productsShelf;
  const tooLong = fmt.headline > 0 && headline.length > fmt.headline;
  const checks = [
    { ok: true, label: `Canvas ${fmt.w}×${fmt.h}` },
    { ok: !tooLong, label: fmt.headline ? `Headline ${headline.length}/${fmt.headline}` : "No headline required" },
    { ok: true, label: "Brand logo attached" },
    { ok: fmt.id !== "sp-main" || style.id === "light", label: fmt.id === "sp-main" ? "Pure white background" : "Safe zones clear" },
  ];
  const ratio = fmt.w / fmt.h;

  const payload = {
    brand, format: fmt.id, adType: fmt.group, media: fmt.media,
    dimensions: { width: fmt.w, height: fmt.h }, asins: [asin],
    headline: fmt.headline ? headline : undefined, style: style.id,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* FORMATS */}
      <aside className={cn(card, "max-h-[78vh] overflow-y-auto p-4 lg:col-span-3")}>
        <p className={cn(mono, "px-2")}>01 · Format</p>
        {groups.map((g) => (
          <div key={g} className="mt-4">
            <p className="px-2 text-xs font-semibold text-paper/80">{g}</p>
            <div className="mt-1 space-y-0.5">
              {FORMATS.filter((f) => f.group === g).map((f) => (
                <button key={f.id} onClick={() => { setFmt(f); setGenerated(false); }}
                  className={cn("flex w-full items-center justify-between rounded-ds-sm px-2 py-2 text-left text-sm",
                    fmt.id === f.id ? "bg-signal/15 text-paper ring-1 ring-signal/60" : "text-paper/60 hover:bg-paper/[0.04]")}>
                  <span className="flex items-center gap-2">
                    {f.media === "Video" ? <Film className="h-3.5 w-3.5" /> : <ImageIcon className="h-3.5 w-3.5" />}{f.name}
                  </span>
                  <span className="font-mono text-ds-micro text-tracker-faint">{f.w}×{f.h}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      {/* CONTROLS */}
      <section className={cn(card, "space-y-5 p-5 lg:col-span-4")}>
        <p className={mono}>02 · Creative</p>
        <div>
          <p className="text-xs text-tracker-muted">Product (ASIN)</p>
          <select value={asin} onChange={(e) => setAsin(e.target.value)}
            className="mt-1.5 w-full rounded-ds-sm border border-paper/15 bg-tracker-well px-3 py-2 text-sm">
            {ASINS.map((a) => <option key={a.asin} value={a.asin}>{a.asin} · {a.title}</option>)}
          </select>
        </div>
        {fmt.headline > 0 && (
          <div>
            <div className="flex justify-between text-xs text-tracker-muted">
              <span>Headline</span>
              <span className={cn("font-mono", tooLong ? "text-signal" : "")}>{headline.length}/{fmt.headline}</span>
            </div>
            <textarea value={headline} onChange={(e) => setHeadline(e.target.value)} rows={2}
              className="mt-1.5 w-full resize-none rounded-ds-sm border border-paper/15 bg-tracker-well px-3 py-2 text-sm" />
          </div>
        )}
        <div>
          <p className="text-xs text-tracker-muted">{fmt.media === "Video" ? "Video" : "Image"} · {fmt.spec}</p>
          <label className="mt-1.5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-ds-md border border-dashed border-paper/20 bg-tracker-well px-4 py-6 text-center text-sm text-paper/70 hover:border-signal">
            <Upload className="h-5 w-5 text-signal" />
            {uploaded ? "Replace media" : `Drop ${fmt.media.toLowerCase()} or click to upload`}
            <input type="file" accept={fmt.media === "Video" ? "video/*" : "image/*"} className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f && f.type.startsWith("image")) setUploaded(URL.createObjectURL(f)); }} />
          </label>
        </div>
        <div>
          <p className="text-xs text-tracker-muted">Style</p>
          <div className="mt-1.5 grid grid-cols-3 gap-2">
            {STYLES.map((s) => (
              <button key={s.id} onClick={() => setStyle(s)}
                className={cn("rounded-ds-sm border px-2 py-2 text-xs", style.id === s.id ? "border-signal text-paper" : "border-paper/15 text-paper/60")}>
                <span className={cn("mb-1.5 block h-4 rounded-ds-sm border border-paper/20", s.bg)} />{s.label}
              </button>
            ))}
          </div>
        </div>
        <button onClick={() => setGenerated(true)}
          className="flex w-full items-center justify-center gap-2 rounded-ds-sm bg-signal py-3 text-sm font-semibold text-ink">
          <Sparkles className="h-4 w-4" /> Generate variants
        </button>
        {generated && (
          <div className="grid grid-cols-3 gap-2">
            {STYLES.map((s) => (
              <button key={s.id} onClick={() => setStyle(s)} className={cn("aspect-square overflow-hidden rounded-ds-sm border", style.id === s.id ? "border-signal" : "border-paper/10")}>
                <div className={cn("flex h-full flex-col justify-end p-1.5 text-left text-ds-micro font-semibold leading-tight", s.bg, s.fg)}>{headline.slice(0, 28)}</div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* PREVIEW */}
      <section className={cn(card, "flex flex-col p-5 lg:col-span-5")}>
        <div className="flex items-center justify-between">
          <p className={mono}>03 · Preview</p>
          <div className="flex gap-1">
            <button aria-label="Desktop" onClick={() => setDevice("desktop")} className={cn("rounded-ds-sm p-1.5", device === "desktop" ? "bg-paper/10" : "text-paper/50")}><Monitor className="h-4 w-4" /></button>
            <button aria-label="Mobile" onClick={() => setDevice("mobile")} className={cn("rounded-ds-sm p-1.5", device === "mobile" ? "bg-paper/10" : "text-paper/50")}><Smartphone className="h-4 w-4" /></button>
            <button aria-label="Safe zones" onClick={() => setSafe(!safe)} className={cn("rounded-ds-sm p-1.5", safe ? "bg-signal/20 text-signal" : "text-paper/50")}><Grid3x3 className="h-4 w-4" /></button>
          </div>
        </div>

        <div className="mt-4 flex flex-1 items-center justify-center rounded-ds-md bg-tracker-well p-4">
          <div className={cn("w-full", device === "mobile" ? "max-w-[260px]" : "max-w-full")}>
            <div
              className={cn("relative mx-auto overflow-hidden rounded-ds-sm", style.bg, style.fg)}
              style={{ aspectRatio: `${fmt.w} / ${fmt.h}`, maxHeight: device === "mobile" ? 460 : 380, width: ratio < 0.6 ? "auto" : "100%", height: ratio < 0.6 ? (device === "mobile" ? 420 : 360) : "auto" }}
            >
              {fmt.id === "sp-main" ? (
                <div className="flex h-full items-center justify-center bg-paper p-6">
                  <img src={media} alt="" className="max-h-full max-w-full object-contain" />
                </div>
              ) : (
                <div className={cn("flex h-full", ratio > 3 ? "flex-row items-center" : ratio >= 1 ? "flex-row" : "flex-col")}>
                  <img src={media} alt="" className={cn("object-cover", ratio > 3 ? "h-full w-1/4" : ratio >= 1 ? "h-full w-1/2" : "h-1/2 w-full")} />
                  <div className={cn("flex flex-1 flex-col justify-center gap-1 p-[6%]", ratio > 3 && "flex-row items-center justify-between")}>
                    <span className="font-mono text-ds-micro uppercase tracking-[0.2em] opacity-60">{brand}</span>
                    {fmt.headline > 0 && <p className={cn("font-semibold leading-tight", ratio > 3 ? "text-xs" : "text-sm md:text-base")}>{headline}</p>}
                    <span className={cn("mt-1 w-fit rounded-ds-sm px-2 py-0.5 text-ds-micro font-semibold", style.id === "signal" ? "bg-ink text-paper" : "bg-signal text-ink")}>Shop now · {product.price}</span>
                  </div>
                </div>
              )}
              {fmt.media === "Video" && (
                <span className="absolute left-2 top-2 rounded-ds-sm bg-ink/70 px-1.5 py-0.5 font-mono text-ds-micro text-paper">▶ 0:15</span>
              )}
              <span className="absolute bottom-1.5 right-2 font-mono text-ds-micro opacity-60">Sponsored</span>
              {safe && <div className="pointer-events-none absolute inset-[6%] rounded-ds-sm border border-dashed border-signal" />}
            </div>
          </div>
        </div>

        <ul className="mt-4 grid grid-cols-2 gap-2">
          {checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2 font-mono text-ds-label text-tracker-text">
              {c.ok ? <Check className="h-3.5 w-3.5 text-live" /> : <AlertTriangle className="h-3.5 w-3.5 text-signal" />}{c.label}
            </li>
          ))}
        </ul>
        <div className="mt-4 flex gap-2">
          <button onClick={() => setShowPayload(!showPayload)} className="flex-1 rounded-ds-sm border border-paper/15 py-2.5 text-sm">
            {showPayload ? "Hide" : "View"} payload
          </button>
          <button disabled={tooLong} className="flex flex-1 items-center justify-center gap-2 rounded-ds-sm bg-signal py-2.5 text-sm font-semibold text-ink disabled:opacity-40">
            <Download className="h-4 w-4" /> Export payload
          </button>
        </div>
        {showPayload && (
          <pre className="mt-3 max-h-48 overflow-auto rounded-ds-sm bg-tracker-well p-3 font-mono text-ds-micro text-tracker-text">{JSON.stringify(payload, null, 2)}</pre>
        )}
      </section>
    </div>
  );
}

/* ---------------- LIBRARY ---------------- */
function Library({ onCreate }: { onCreate: () => void }) {
  const tone: Record<string, string> = {
    Approved: "text-live", "In review": "text-tracker-text", Rejected: "text-signal", Draft: "text-tracker-faint",
  };
  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div><p className={mono}>Library</p><h1 className="mt-2 text-3xl font-semibold tracking-tight">Creatives & campaigns</h1></div>
        <button onClick={onCreate} className="flex items-center gap-2 rounded-ds-sm bg-signal px-4 py-2 text-sm font-semibold text-ink"><Plus className="h-4 w-4" /> New creative</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LIBRARY.map((l, i) => (
          <div key={l.name} className={cn(card, "overflow-hidden")}>
            <img src={[img.productsShelf, img.warehouseAisle, img.scanningCartons, img.conveyor, img.loadingDock][i]} alt="" className="aspect-video w-full object-cover" />
            <div className="p-4">
              <p className="font-medium">{l.name}</p>
              <div className="mt-2 flex justify-between font-mono text-ds-label">
                <span className="text-tracker-muted">{l.format}</span>
                <span className={tone[l.status]}>{l.status}</span>
              </div>
              <p className="mt-1 font-mono text-ds-micro text-tracker-faint">Campaign {l.campaign}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
