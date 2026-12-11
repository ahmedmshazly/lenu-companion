// lib/whatsapp.ts — the WhatsApp front door (App.tsx split, step 4, DESIGN §6.1).
// Moved verbatim out of App.tsx: the contact constants and the two prefilled
// draft builders. No behaviour change, no wording change — the visitor sends
// every draft themself; nothing is booked or bought from the page.
// Node ESM rule (step 1): lib siblings are imported with the `.ts`
// extension, so node:test can import this module directly.
import { type demos } from './data.ts';

export const whatsapp = 'https://wa.me/201154684553';
export const whatsappNumber = '+20 115 468 4553';

// Prefilled WhatsApp draft per demo (RESEARCH_CONTENT_COMMERCIAL §7 rule 2:
// WhatsApp is the front door — every demo). The visitor sends it themself;
// it names the demo they saw and nothing else.
export function demoWhatsApp(d: (typeof demos)[number], lang: 'ar' | 'en'): string {
  const enName = d.en.charAt(0).toLowerCase() + d.en.slice(1);
  const text = lang === 'ar'
    ? `سلام، شفت ديمو ${d.ar} وعايز واحد زيه لنشاطي.`
    : `Hi, I saw the ${enName} demo and I want one like it for my business.`;
  return whatsapp + '?text=' + encodeURIComponent(text);
}

// Slice 11 — pricing, made legible (DESIGN.md §7 slice 11, §5.5;
// RESEARCH_CONTENT_COMMERCIAL §4). The engagement CTA is a conversation,
// not a checkout: a prefilled WhatsApp draft naming the engagement the
// visitor is asking about. The visitor sends it themself; nothing is
// booked or bought from the page.
export function engagementWhatsApp(e: {name: string}, lang: 'ar' | 'en'): string {
  const text = lang === 'ar'
    ? `سلام، عايز أتكلم عن باقة ${e.name}.`
    : `Hi, I would like to talk about ${e.name}.`;
  return whatsapp + '?text=' + encodeURIComponent(text);
}
