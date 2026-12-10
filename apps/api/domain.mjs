export const kinds = Object.freeze(['leads','projects','quotes','invoices','tasks','messages']);
export const statuses = Object.freeze({leads:['new','qualified','proposal','won','lost'],projects:['planned','active','review','delivered','closed'],quotes:['draft','sent','accepted','declined','expired'],invoices:['draft','issued','paid','void'],tasks:['todo','doing','done'],messages:['open','resolved']});
const transitions={leads:{new:['qualified','lost'],qualified:['proposal','lost'],proposal:['won','lost'],lost:['qualified'],won:[]},projects:{planned:['active','closed'],active:['review','closed'],review:['active','delivered'],delivered:['closed'],closed:[]},quotes:{draft:['sent'],sent:['accepted','declined','expired'],accepted:[],declined:[],expired:[]},invoices:{draft:['issued','void'],issued:['paid','void'],paid:[],void:[]},tasks:{todo:['doing','done'],doing:['todo','done'],done:['todo']},messages:{open:['resolved'],resolved:['open']}};
export const staff = role => role==='admin'||role==='staff';
export const roleOf = claims => staff(claims.role)?claims.role:'client';
export function canRead(role,uid,record){return staff(role)||(record.ownerUid===uid && record.visible===true)}
export function canCreate(role,kind){return staff(role)||['leads','messages'].includes(kind)}
export function canTransition(role,uid,kind,record,next){if(!statuses[kind]?.includes(next)||!transitions[kind]?.[record.status]?.includes(next))return false; if(staff(role))return true; return kind==='quotes'&&canRead(role,uid,record)&&record.status==='sent'&&['accepted','declined'].includes(next)}
export function amountMinor(quantity,unitMinor){if(!Number.isSafeInteger(quantity)||quantity<1||quantity>10000||!Number.isSafeInteger(unitMinor)||unitMinor<0||unitMinor>1000000000)throw Error('Invalid amount');const total=quantity*unitMinor;if(!Number.isSafeInteger(total))throw Error('Invalid total');return total}
export function initialStatus(kind){if(!kinds.includes(kind))throw Error('Invalid kind');return statuses[kind][0]}
export function makeRecord(kind, input, actor, now){if(!canCreate(actor.role,kind))throw Error('Forbidden');const isStaff=staff(actor.role);const ownerUid=isStaff?(input.ownerUid||''):actor.uid; const visible=isStaff?Boolean(input.visible&&ownerUid):true;return {title:input.title,description:input.description||'',ownerUid,visible,status:initialStatus(kind),amountMinor:['quotes','invoices'].includes(kind)?input.amountMinor||0:0,dueDate:input.dueDate||'',createdBy:actor.uid,createdAt:now,updatedAt:now}}

// --- Phase 2 additions (all new; nothing above changed) ---

// Sectors a visitor can pick in the public enquiry form. Kept in one place so the
// marketing form, the API validation and the portal profile all agree.
export const sectors = Object.freeze(['clinic','lab','furniture','education','real-estate','automotive','hotel','retail','gym','travel','pharmacy','restaurant','wedding','car-rental','printing','other']);

// Quote / invoice line items. The server is the only authority on the total:
// the client may send lines, but amountMinor is always recomputed here.
export function lineItemTotal(lines){
  if(!Array.isArray(lines)||lines.length<1||lines.length>50)throw Error('Invalid lines');
  let total=0;
  for(const l of lines){
    if(typeof l!=='object'||l===null)throw Error('Invalid line');
    if(typeof l.description!=='string'||l.description.trim().length<1||l.description.trim().length>200)throw Error('Invalid line description');
    total+=amountMinor(l.quantity,l.unitMinor);
  }
  if(!Number.isSafeInteger(total)||total>1000000000)throw Error('Invalid total');
  return total;
}
export function normalizeLines(lines){
  return lines.map(l=>({description:l.description.trim(),quantity:l.quantity,unitMinor:l.unitMinor,totalMinor:amountMinor(l.quantity,l.unitMinor)}));
}

// Public enquiry reference, e.g. LN-4F8K2Q. No ambiguous characters (0/O, 1/I/L).
const REF_ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function makeReference(randomValues){
  const bytes=randomValues||globalThis.crypto.getRandomValues(new Uint8Array(6));
  let code='LN-';
  for(const b of bytes)code+=REF_ALPHABET[b%REF_ALPHABET.length];
  return code;
}
export function isReference(value){return typeof value==='string'&&/^LN-[A-Z2-9]{6}$/.test(value)}

// Message threads (F7). A thread belongs to one client (ownerUid) and optionally to
// a project or an enquiry. Staff see all threads; a client sees only their own.
export function threadVisible(role,uid,thread){return staff(role)||thread.ownerUid===uid}
export function canPostInThread(role,uid,thread){return staff(role)||thread.ownerUid===uid}
export function canCreateThread(role,uid,projectOrEnquiry){
  if(staff(role))return true;
  if(!projectOrEnquiry)return false;
  return projectOrEnquiry.ownerUid===uid;
}

// Blog posts (F4): draft -> published -> draft. Only staff publish.
export const postStatuses = Object.freeze(['draft','published']);
export function canTransitionPost(role,next){return staff(role)&&postStatuses.includes(next)}

// Moderated comments (F4): pending -> approved | rejected. Only staff moderate.
// Nothing is ever public until a staff member approves it.
export const commentStatuses = Object.freeze(['pending','approved','rejected']);
export function canTransitionComment(role,next){return staff(role)&&['approved','rejected'].includes(next)}

// Project milestones (F6): a shared checklist, not a status machine on the project.
export const milestoneStatuses = Object.freeze(['todo','doing','done']);
const milestoneTransitions={todo:['doing','done'],doing:['todo','done'],done:['todo']};
export function canTransitionMilestone(role,next,current){return staff(role)&&milestoneStatuses.includes(next)&&(milestoneTransitions[current]||[]).includes(next)}

// In-app notifications (F10). Created server-side only, never by clients directly.
export const notificationKinds = Object.freeze(['quote_sent','milestone_moved','message_answered','invoice_issued','lead_status']);
export function notificationFor(kind,recordId,title,ownerUid,now){
  if(!notificationKinds.includes(kind))throw Error('Invalid notification kind');
  return {kind,recordId,title,ownerUid,read:false,createdAt:now};
}
