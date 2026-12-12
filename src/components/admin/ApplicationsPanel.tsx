import { useState } from 'react';
import { useApp } from '@/context/GlobalStateContext';
import { Card, Button, StatusBadge } from '@/components/ui';
import { fulfillmentTrackLabel } from '@/config/fulfillmentTrack';
import { cn } from '@/utils/cn';
import {
  demoApplications,
  updateApplicationStatus,
  addApprovedBrand,
  approvedApplicationBrands,
} from '@/data/applicationStore';
import { createMockMailClient } from '@/lib/mail/mail';
import { welcomeEmailTemplate, applicationApprovedTemplate, applicationRejectedTemplate, applicationInfoRequestedTemplate } from '@/lib/mail/templates';
import { applicationStatusPresentation, APPLICATION_STATUS_ORDER } from '@/lib/statusPresentation';
import { beginOnboardingFromApplication, beginOnboardingForManualBrand, tenantIdForApplication } from '@/lib/onboarding/onboardingLifecycle';
import type { BrandApplication, ApplicationStatus } from '@/types';
import {
  Search, CheckCircle2, XCircle, MessageSquare,
  Flag, UserPlus, ExternalLink, Clock,
} from 'lucide-react';

/**
 * §P4 (2026-10-02) — A SECOND STATUS-LABEL OWNER IS GONE (DEFECT FIXED AT SOURCE).
 *
 * This file used to declare its own `STATUS_LABELS` map with `Pending` / `Flagged`
 * / `Info Requested` / `Approved` / `Rejected` — the SAME strings the canonical
 * owner `src/lib/statusPresentation.ts` already owns via `applicationStatusPresentation`.
 * The two were used side by side in this one screen (the row badges read the
 * canonical owner, the filter chips read the local copy), so a change to one
 * label set could silently disagree with the other. The filter now reads the ONE
 * owner, so the chip and the badge on the row can never drift. Gated by
 * `npm run validate:duplicate-owners`.
 */
const LINK_ICONS: Record<string, {icon:string;color:string;label:string}> = {
  verified:{icon:'\u2705',color:'text-state-success',label:'Verified'},
  unreachable:{icon:'\u274c',color:'text-state-danger',label:'Unreachable'},
  no_content:{icon:'\u274c',color:'text-state-danger',label:'No content'},
  not_found:{icon:'\u274c',color:'text-state-danger',label:'Not found'},
  unverified_manual_check:{icon:'\u26a0\ufe0f',color:'text-state-warning',label:'Unverified \u2014 manual check needed'},
};
const PRODUCT_CATS = ['Health & Personal Care','Home','Baby','Office Products','Kitchen','Consumer Electronics','Automotive','Grocery','Apparel','Personal Computer','Other'];
const SOURCE_OPTS = ['Embassy Referral','Direct Outreach','Inbound Application','Partnership','Other'];
const mailClient = createMockMailClient();

function LinkStatus({status}: {status:string|null}) {
  if (!status) return <span className="text-xs text-faint">Not provided</span>;
  const info = LINK_ICONS[status];
  if (!info) return <span className="text-xs text-muted">{status}</span>;
  return <span className={cn("text-xs",info.color)}>{info.icon} {info.label}</span>;
}
function ManualBrandForm({onDone}:{onDone:()=>void}) {
  const {actingStaff,actingStaffId,canCurrentUserMutate} = useApp();
  const [cn,setCn]=useState('');const[ct,setCt]=useState('');const[em,setEm]=useState('');
  const[co,setCo]=useState('');const[cat,setCat]=useState(PRODUCT_CATS[0]);
  const[sk,setSk]=useState('');const[wu,setWu]=useState('');const[ig,setIg]=useState('');
  const[fb,setFb]=useState('');const[notes,setNotes]=useState('');
  const[track,setTrack]=useState<'direct_fulfillment'|'financed'>('direct_fulfillment');
  const[src,setSrc]=useState(SOURCE_OPTS[0]);const[err,setErr]=useState('');const[busy,setBusy]=useState(false);

  const submit=async()=>{
    setErr('');
    if(!cn.trim()||!ct.trim()||!em.trim()||!co.trim()){setErr('Required fields missing.');return;}
    setBusy(true);
    // §Phase E2 — the manual path now uses the SAME canonical onboarding record as
    // every other entry point, with a DETERMINISTIC tenant id. The previous
    // Date.now()+random id could not be replayed or reconciled, and produced a
    // brand that no onboarding process could see.
    const onboarding = beginOnboardingForManualBrand(
      { name: cn.trim(), category: cat, country: co.trim(), email: em.trim(), signatory: ct.trim(), track },
      { staffId: actingStaffId, canMutate: canCurrentUserMutate }
    );
    if (!onboarding.ok) { setErr(onboarding.error); setBusy(false); return; }
    const bid = onboarding.value.brandId;
    addApprovedBrand({id:bid,name:cn.trim(),category:cat,country:co.trim(),email:em.trim(),signatory:ct.trim(),track});
    await mailClient.sendEmail({ to: em.trim(), ...welcomeEmailTemplate(ct.trim()) });
    // §PHASE 15 (production-hygiene audit, 2026-10-05) — the console.log that used
    // to sit here was DEBUG OUTPUT leaking into the production bundle; the manual
    // creation is already recorded by the canonical onboarding writer
    // (`beginOnboardingForManualBrand`). Guarded by `scripts/validate-production-hygiene.mjs`.
    setBusy(false);onDone();
  };

  return(<div className="space-y-4">
    {err&&<div className="bg-state-danger/10 border border-red-500/30 rounded-ds-md p-3 text-sm text-state-danger">{err}</div>}
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-xs font-medium text-muted mb-1.5">Company Name *</label><input type="text" value={cn} onChange={e=>setCn(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="Brand legal name"/></div>
      <div><label className="block text-xs font-medium text-muted mb-1.5">Contact Name *</label><input type="text" value={ct} onChange={e=>setCt(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="Primary contact"/></div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-xs font-medium text-muted mb-1.5">Email *</label><input type="email" value={em} onChange={e=>setEm(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="brand@example.com"/></div>
      <div><label className="block text-xs font-medium text-muted mb-1.5">Country *</label><input type="text" value={co} onChange={e=>setCo(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="e.g. Zimbabwe"/></div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-xs font-medium text-muted mb-1.5">Category</label><select value={cat} onChange={e=>setCat(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong">{PRODUCT_CATS.map(c=><option key={c} value={c}>{c}</option>)}</select></div>
      <div><label className="block text-xs font-medium text-muted mb-1.5">SKUs</label><input type="number" value={sk} onChange={e=>setSk(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="0"/></div>
    </div>
    <div><label className="block text-xs font-medium text-muted mb-1.5">Website</label><input type="text" value={wu} onChange={e=>setWu(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="https://..."/></div>
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-xs font-medium text-muted mb-1.5">Instagram</label><input type="text" value={ig} onChange={e=>setIg(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="https://instagram.com/..."/></div>
      <div><label className="block text-xs font-medium text-muted mb-1.5">Facebook</label><input type="text" value={fb} onChange={e=>setFb(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong" placeholder="https://facebook.com/..."/></div>
    </div>
    <div className="grid grid-cols-2 gap-4">
      <div><label className="block text-xs font-medium text-muted mb-1.5">Fulfillment Track</label><select value={track} onChange={e=>setTrack(e.target.value as 'direct_fulfillment'|'financed')} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong"><option value="direct_fulfillment">{fulfillmentTrackLabel('direct_fulfillment')}</option><option value="financed">{fulfillmentTrackLabel('financed')}</option></select></div>
      <div><label className="block text-xs font-medium text-muted mb-1.5">Source</label><select value={src} onChange={e=>setSrc(e.target.value)} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong">{SOURCE_OPTS.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
    </div>
    <div><label className="block text-xs font-medium text-muted mb-1.5">Internal Notes</label><textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={3} className="w-full bg-surface-raised border border-hairline rounded-ds-md px-3 py-2 text-sm text-strong placeholder-faint resize-none" placeholder="Admin-only notes..."/></div>
    <div className="flex gap-2"><Button onClick={submit} disabled={busy}><UserPlus className="w-4 h-4"/>{busy?'Creating...':'Create Brand Account'}</Button><Button variant="ghost" onClick={onDone}>Cancel</Button></div>
  </div>);
}
export function ApplicationsPanel() {
  const {actingStaff,actingStaffId,canCurrentUserMutate}=useApp();
  const [filter,setFilter]=useState<ApplicationStatus|'all'>('all');
  const [search,setSearch]=useState('');
  const [showManual,setShowManual]=useState(false);
  const [key,setKey]=useState(0);
  const [msg,setMsg]=useState('');

  const refresh=()=>setKey(k=>k+1);

  const apps=demoApplications.filter(a=>{
    if(filter!=='all'&&a.status!==filter)return false;
    if(search&&!a.companyName.toLowerCase().includes(search.toLowerCase()))return false;
    return true;
  });

  const handleAction=async(appId:string,action:ApplicationStatus,notes?:string)=>{
    const app=demoApplications.find(a=>a.id===appId);
    if(!app)return;
    const adm=actingStaff?.name??'Super Admin';
    updateApplicationStatus(appId,action,adm,notes!==undefined?notes:undefined);
    if(action==='approved'){
      // §Phase E2 — approval also creates the CANONICAL onboarding record, with ONE
      // deterministic tenant id shared by the login card and the record (the
      // previous path created an identity no onboarding process could see).
      const brandId = tenantIdForApplication(app.id);
      beginOnboardingFromApplication(app.id, { staffId: actingStaffId, canMutate: canCurrentUserMutate });
      addApprovedBrand({id:brandId,name:app.companyName,category:app.category,country:app.country,
        email:recipientOf(app),signatory:app.companyName,track:'direct_fulfillment'});
      await mailClient.sendEmail({to:recipientOf(app),
        ...applicationApprovedTemplate(app.companyName)});
      setMsg(`${app.companyName} approved and onboarding started`);
    }else if(action==='rejected'){
      await mailClient.sendEmail({to:recipientOf(app),
        ...applicationRejectedTemplate(app.companyName)});
      setMsg(`${app.companyName} rejected`);
    }else if(action==='info_requested'&&notes){
      await mailClient.sendEmail({to:recipientOf(app),
        ...applicationInfoRequestedTemplate(app.companyName, notes)});
      setMsg(`Info requested from ${app.companyName}`);
    }else if(action==='flagged'){
      setMsg(`${app.companyName} flagged for review`);
    }
    refresh();setTimeout(()=>setMsg(''),4000);
  };

  if(showManual){
    return(<Card title="Add Brand Manually" subtitle="Create a brand account directly (bypasses application form)">
      <div className="p-5"><ManualBrandForm onDone={()=>{setShowManual(false);refresh()}}/></div>
    </Card>);
  }
return(<div className="space-y-4">
    <div className="flex items-center justify-between">
      <h2 className="text-sm font-semibold text-strong">Brand Applications ({demoApplications.length})</h2>
      <Button variant="accent" onClick={()=>setShowManual(true)}><UserPlus className="w-4 h-4"/> + Add Brand Manually</Button>
    </div>
    {msg&&<div className="bg-state-success/10 border border-emerald-500/30 rounded-ds-md p-3 text-sm text-state-success">{msg}</div>}
    {/* §Phase D — decision queue. Counts are DERIVED from the store (never
        hand-written) and every tile drills into the list below: a static number
        with no drill-down is incomplete. */}
    <div role="group" aria-label="Application decision queue" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
      {(['all', ...APPLICATION_STATUS_ORDER] as (ApplicationStatus | 'all')[]).map(f=>{
        const count = f==='all' ? demoApplications.length : demoApplications.filter(a=>a.status===f).length;
        const active = filter===f;
        return (
          <button key={f} type="button" aria-pressed={active} data-state={active?'active':'inactive'}
            onClick={()=>setFilter(f)}
            className={cn('text-left px-3 py-2.5 rounded-ds-md border transition-ds',
              active?'bg-accent-500/15 border-accent-500/40':'bg-tint border-hairline hover:border-hairline-strong')}>
            <div className="text-lg font-semibold text-strong tabular-nums">{count}</div>
            <div className="text-ds-label text-muted">{f==='all'?'All applications':applicationStatusPresentation(f).label}</div>
          </button>
        );
      })}
    </div>
    <div className="relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-faint"/>
      <input type="text" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by company name..."
        className="w-full bg-surface-raised border border-hairline rounded-ds-md pl-9 pr-4 py-2 text-sm text-strong placeholder-faint focus:outline-none focus:border-accent-500/40"/>
    </div>
    {apps.length===0?(<div className="text-center py-12 text-muted text-sm">No applications found.</div>):(
      <div className="space-y-3">{apps.map(app=>(
        <Card key={app.id}>
          <div className="p-4">
            <div className="flex items-start justify-between mb-2">
              <div><h3 className="text-sm font-semibold text-strong">{app.companyName}</h3><p className="text-xs text-muted">{app.country} · {app.category}</p></div>
              <StatusBadge
                tone={applicationStatusPresentation(app.status).tone}
                dataStatus={applicationStatusPresentation(app.status).dataStatus}
              >
                {applicationStatusPresentation(app.status).label}
              </StatusBadge>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs mb-3">
              {/* §PHONE — the applicant's number is COMPULSORY, so the reviewer must be
                  able to read it here. Before this increment a phone was optional and
                  the card showed SKUs / Revenue / Submitted only: a required contact
                  number that the reviewer could not see would be collected and lost. */}
              <div><span className="text-faint">Phone:</span><span className="text-strong ml-1">{app.phone}</span></div>
              <div><span className="text-faint">SKUs:</span><span className="text-strong ml-1">{app.skuCount??'N/A'}</span></div>
              <div><span className="text-faint">Revenue:</span><span className="text-strong ml-1">{app.monthlyRevenue??'N/A'}</span></div>
              <div><span className="text-faint">Submitted:</span><span className="text-strong ml-1">{new Date(app.createdAt).toLocaleDateString()}</span></div>
            </div>
            {app.description&&<p className="text-xs text-muted mb-3 line-clamp-2">{app.description}</p>}
            <div className="flex flex-wrap gap-3 mb-3">
              {app.websiteUrl&&<span className="flex items-center gap-1 text-xs text-state-info"><ExternalLink className="w-3 h-3"/> Website <LinkStatus status={app.websiteStatus}/></span>}
              {app.instagramUrl&&<span className="flex items-center gap-1 text-xs text-pink-400"><ExternalLink className="w-3 h-3"/> Instagram <LinkStatus status={app.instagramStatus}/></span>}
              {app.facebookUrl&&<span className="flex items-center gap-1 text-xs text-state-info"><ExternalLink className="w-3 h-3"/> Facebook <LinkStatus status={app.facebookStatus}/></span>}
            </div>
            {app.referralSource&&<p className="text-ds-micro text-faint mb-3">Heard via: {app.referralSource}</p>}
            {app.adminNotes&&(
              <div className="bg-amber-500/5 border border-state-warning/20 rounded-ds-md p-2 mb-3">
                <p className="text-ds-micro text-state-warning/80 font-medium mb-0.5">Admin notes:</p>
                <p className="text-xs text-muted">{app.adminNotes}</p>
              </div>
            )}
            {(app.status==='pending'||app.status==='flagged'||app.status==='info_requested')&&(
              <div className="flex flex-wrap gap-2 pt-3 border-t border-hairline">
                <Button size="sm" className="text-ds-micro" disabled={!canCurrentUserMutate} onClick={()=>handleAction(app.id,'approved')}><CheckCircle2 className="w-3 h-3"/> Approve</Button>
                <Button size="sm" className="text-ds-micro" variant="danger" disabled={!canCurrentUserMutate} onClick={()=>handleAction(app.id,'rejected')}><XCircle className="w-3 h-3"/> Reject</Button>
                <Button size="sm" className="text-ds-micro" variant="secondary" disabled={!canCurrentUserMutate} onClick={()=>{const n=prompt('What additional information do you need?');if(n)handleAction(app.id,'info_requested',n);}}><MessageSquare className="w-3 h-3"/> Request Info</Button>
                <Button size="sm" className="text-ds-micro" variant="ghost" disabled={!canCurrentUserMutate} onClick={()=>{const n=prompt('Add internal notes:');if(n)handleAction(app.id,'flagged',n);}}><Flag className="w-3 h-3"/> Flag for Review</Button>
              </div>
            )}
          </div>
        </Card>
      ))}</div>
    )}
  </div>);
}

/**
 * §EM-B1 (2026-12-12) — THE RECIPIENT IS NEVER FABRICATED.
 *
 * This used to be `${companyName}@example.com` — a RESERVED domain that can never receive mail — so
 * an approved brand was NEVER told and the message was thrown away. The address now comes from the
 * RECORD, and when the record carries none the send is REFUSED (an empty recipient is rejected by
 * the mail client) rather than invented. `BrandApplication` does not declare `email`, so the field is
 * read through an explicit, documented widening. Wiring these panels to the RECORDED submission (so
 * every application always carries its address) is the remaining work — EM-B2.
 */
function recipientOf(app: unknown): string {
  const value = (app as { email?: unknown }).email;
  return typeof value === 'string' ? value.trim() : '';
}
