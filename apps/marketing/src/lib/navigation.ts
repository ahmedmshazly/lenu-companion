// lib/navigation.ts — the nav section ids (App.tsx split, step 4, DESIGN §6.1).
// Moved verbatim out of App.tsx. No behaviour change.

// Slice 13 — 5-item nav (DESIGN.md §4.2): demos, services, work, pricing,
// FAQ, in page order. Process, Notes and Founder are reached by scrolling
// and by in-page links from the sections that reference them — they are no
// longer nav items.
export const sectionIds = ['demos', 'services', 'work', 'pricing', 'faq'];
