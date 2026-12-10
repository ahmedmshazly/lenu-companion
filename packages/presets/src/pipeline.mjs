/**
 * Pipeline: a lead moves forward or dies, and nothing skips a stage silently.
 *
 * @typedef {{ at: string, from: string, to: string, note: string }} LeadEvent
 * @typedef {{ id: string, name: string, nameEn: string, status: string, valueMinor: number,
 *   updatedAt: string, history: LeadEvent[] }} Lead
 */

import { dealValue } from './sectors.mjs';

export const STAGES = ['new', 'contacted', 'visit', 'reserved', 'won', 'lost'];

const NEXT = {
  new: ['contacted', 'lost'],
  contacted: ['visit', 'lost'],
  visit: ['reserved', 'lost'],
  reserved: ['won', 'lost'],
  won: [],
  lost: ['contacted'],
};

/**
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
export function canAdvance(from, to) {
  return (NEXT[from] ?? []).includes(to);
}

/**
 * @param {Lead} lead
 * @param {string} to
 * @param {{ now?: string, note?: string }} [options]
 * @returns {Lead}
 */
export function advance(lead, to, { now = new Date().toISOString(), note = '' } = {}) {
  if (!canAdvance(lead.status, to)) throw new Error(`cannot move a lead from ${lead.status} to ${to}`);
  return {
    ...lead,
    status: to,
    updatedAt: now,
    history: [...(lead.history ?? []), { at: now, from: lead.status, to, note }],
  };
}

/** A lead is stale when it has sat in a stage longer than that stage allows. */
/** @type {Record<string, number | null>} */
export const STAGE_DAYS = { new: 1, contacted: 3, visit: 5, reserved: 7, won: null, lost: null };

/**
 * @param {Lead} lead
 * @param {number} [now]
 * @returns {number}
 */
export function daysInStage(lead, now = Date.now()) {
  return Math.floor((now - new Date(lead.updatedAt).getTime()) / 86400000);
}

/**
 * @param {Lead} lead
 * @param {number} [now]
 * @returns {boolean}
 */
export function isStale(lead, now = Date.now()) {
  const limit = STAGE_DAYS[lead.status];
  return limit !== null && limit !== undefined && daysInStage(lead, now) >= limit;
}

/**
 * @param {import('./booking.mjs').Sector} sector
 * @param {number} [seed]
 * @returns {Lead[]}
 */
export function seedLeads(sector, seed = 5) {
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const names = ['محمود عبد الرحمن', 'سارة فتحي', 'خالد النجار', 'هدى صابر', 'عمرو الشريف', 'نهى كمال', 'طارق منصور', 'ياسمين رشدي'];
  // The same people, so an English screen shows a name instead of a bidi tangle.
  const namesEn = ['Mahmoud Abdel Rahman', 'Sara Fathy', 'Khaled El Naggar', 'Hoda Saber', 'Amr El Sherif', 'Noha Kamal', 'Tarek Mansour', 'Yasmine Roshdy'];
  const days = [0, 1, 2, 4, 6, 9, 3, 11];
  const deal = dealValue(sector);
  return names.map((name, i) => ({
    id: `LD-${String(i + 1).padStart(3, '0')}`,
    name,
    nameEn: namesEn[i],
    status: STAGES[Math.floor(rnd() * 4)],
    valueMinor: Math.round((deal * (0.7 + rnd() * 0.7)) / 1000) * 1000,
    updatedAt: new Date(Date.now() - days[i] * 86400000).toISOString(),
    history: [],
  }));
}
