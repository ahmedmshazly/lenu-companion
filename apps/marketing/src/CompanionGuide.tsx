import {useEffect,useId,useRef,useState} from 'react';
import {REPLY_PROMISE} from './lib/replyPromise';
import { useReducedMotion, setMotionPreference } from './lib/useReducedMotion';
import Mascot, {type MascotState} from './components/Mascot';
import './companion.css';

// Slice 15 — companion guide, rewritten (DESIGN.md §7 slice 15, §2.3,
// §4.2; RESEARCH_CONTENT_COMMERCIAL §2). The old guide restated the nav
// ("Find the right service", "Understand pricing") and repeated the page:
// a stale 4-step process ("We understand your needs, show a practical
// concept, agree a written scope, then build and test") and "Discuss your
// project" / "ناقش مشروعك" — both wrong since slice 8 (process as
// artefacts) and slice 9 (enquiry rebuilt) — plus portal contexts
// (workspace/leads/projects/quotes/…) for an app this guide is never
// rendered in. All of that is cut.
//
// What the guide is now: the mascot's voice, one contextual line per
// section — a practical companion for someone mid-decision, saying what
// the page does not say:
//   home     — three questions to ask ANY studio before choosing (a
//               checklist to take to competitors, not a Lenu pitch)
//   demos    — how to read a demo against your own business
//   services — what to have ready before talking about a service
//   work     — how to read a case note (boundary before win)
//   process  — what happens after you send an enquiry, in order
//   pricing  — how to compare prices (VAT? exclusions? care optional?)
//   notes    — if a note describes your problem, mention it
//   faq      — a business-specific question needs a conversation
//   founder  — the person who replies is the person who builds
//   contact  — before you send: the 4 fields, the reply, the reference
//   legal    — "indicative" in plain words
// No price figures anywhere in the guide — the guide never restates a
// price, so there is nothing to drift from the pricing section (which
// carries the figures, 14% VAT and "last reviewed December 2026"
// itself); the guide's options point at WhatsApp and the enquiry
// instead. Every claim matches the page as it is today: the 4-field
// enquiry, the reply promise (the one shared token), the reference number, the
// WhatsApp escape hatch, the three process artefacts, the three
// engagements named by outcome.
//
// The mascot is the shared state machine (components/Mascot.tsx, slice
// 5) — the guide's old Character (its own SVG + mood logic) is deleted.
// States used: greet (mount, 420ms rise-in, once), follow (the default
// section state for the panel mascot), focus (the
// detail-reading sections: pricing, contact, legal), delight (while the
// panel is open), still (the shared reduced-motion preference; Mascot
// also forces still itself under prefers-reduced-motion). oops/sleepy stay
// with the enquiry/notes/hero states that own them — the guide has no
// form and no idle timer, so it does not use them. The guide's motion
// toggle is the SAME preference as the footer toggle (PLAN.md §5,
// unified 2026-12-11): one stored choice under 'lenu-motion', read
// through the shared useReducedMotion hook and flipped by
// setMotionPreference — so the two buttons can never disagree, and
// pausing motion in the guide pauses the whole page. The panel still
// marks the paused state with the .guide-still rule in companion.css
// (which also kills the shared CSS idle loop that state alone cannot
// reach — Mascot's blink and tracking loops are gated on the state, so
// they stop too).
//
// Phase Q R3 — the launcher is DORMANT (REVIEW_Q_CREATIVE_DIRECTOR §3):
// the fixed corner avatar renders <Mascot state="still" /> — no blink
// loop, no pupil tracking, no bob — so the hero mascot stays the one
// living character on the page. Only the panel's mascot uses the
// derived `state` below, and it only exists while the panel is open
// (delight while open): the guide's mascot becomes alive when the
// guide is opened, never before. The derived greet/follow/focus
// branches below feed that panel mascot's state variable.
export type Context='home'|'demos'|'services'|'work'|'process'|'pricing'|'notes'|'faq'|'founder'|'contact'|'legal';
type Lang='ar'|'en';
// An option is an ACTION, never a nav restatement: a prefilled WhatsApp
// draft (the visitor sends it themself — nothing is sent from the page)
// or a jump to the section the guide names as the next step.
type Option={label:string;target:Context|'whatsapp';text?:string};
type Copy={title:string;body:string;options:Option[]};
const en:Record<Context,Copy>={
 home:{title:'Before you choose anyone.',body:'Ask any studio three questions: who owns the code and the data? Can I see something working before I pay? If we stop working together, does my business keep running? Our answers are written on this page — check them, then compare them with anyone else.',options:[{label:'Ask us on WhatsApp',target:'whatsapp',text:'Hi, I would like to ask about working with Lenu.'},{label:'See a demo',target:'demos'}]},
 demos:{title:'Try the demo against your own business.',body:'Open the demo closest to your business and try the main job: book, order, or look something up. Notice what feels missing or different from how you work — that is exactly what the first call is about.',options:[{label:'Ask about a demo',target:'whatsapp',text:'Hi, I saw the demos and I would like to ask about one.'}]},
 services:{title:'Have three things ready before we talk.',body:'Before you pick a service, have these ready: the register or sheet you work with now, how your customers reach you today — Facebook, phone, or WhatsApp — and the one thing that eats your time every day. It does not need to be tidy — send it on WhatsApp and we will understand how your business runs from it.',options:[{label:'Ask us on WhatsApp',target:'whatsapp',text:'Hi, I would like to talk about a service for my business.'},{label:'Send an enquiry',target:'contact'}]},
 work:{title:'Read the boundary before the win.',body:'Every note has the condition, the constraint, and the boundary — not just what changed. If a studio only shows you wins, ask what stayed hard, and what it could not do. Here, anything with no public link says so plainly.',options:[{label:'Ask about a case',target:'whatsapp',text:'Hi, I saw the work and I would like to ask about a case.'}]},
 process:{title:'What happens after you send?',body:`We reply on WhatsApp ${REPLY_PROMISE.en}, agree a first call to understand your business, show you a demo built for it, and then a written quote before any payment. No step commits you to anything before you have seen the one before it.`,options:[{label:'Send an enquiry',target:'contact'},{label:'Ask us on WhatsApp',target:'whatsapp',text:'Hi, I would like to know the next step after an enquiry.'}]},
 pricing:{title:'Compare the prices properly.',body:'When you compare our prices with any other quote, ask three questions: is the tax included? What is not included in the price? And is monthly care optional or required? Compare the prices as a ballpark, not a final number — they are indicative, and the final price is in a written quote.',options:[{label:'Ask about a price',target:'whatsapp',text:'Hi, I would like to ask about the prices.'},{label:'Send an enquiry',target:'contact'}]},
 notes:{title:'Does a note describe your problem?',body:'Every note is written about one real problem. If one of them describes your business, mention it on WhatsApp — it saves a lot of explaining, and we start from there.',options:[{label:'Mention a note on WhatsApp',target:'whatsapp',text:'Hi, I read a note and I would like to talk about it.'}]},
 faq:{title:'Is your question about your own business?',body:'The questions here are general — about ownership, cost, delivery, and support. If your question is about your own business specifically, no page can answer it; that needs a conversation. Send your business type and your question on WhatsApp and we will reply.',options:[{label:'Send your question',target:'whatsapp',text:'Hi, I have a question about my business.'}]},
 founder:{title:'The person who replies is the person who builds.',body:'When you message, the reply comes from Ahmed — the same person who builds the system, writes the code, and trains your staff. There is no support queue and no handover between strangers.',options:[{label:'Message Ahmed',target:'whatsapp',text:'Hi, I would like to talk to Ahmed.'}]},
 contact:{title:'Before you send the enquiry.',body:`The enquiry is four things only: your name, your mobile number, your business type (optional), and what exactly you want (optional). After you send, we reply on WhatsApp ${REPLY_PROMISE.en}, and your reference number appears — keep it, and you can ask about it below. In a hurry, message us on WhatsApp straight away.`,options:[{label:'Message us on WhatsApp',target:'whatsapp',text:'Hi, I would like to send an enquiry.'}]},
 legal:{title:'What does "indicative" mean?',body:'It means a planning number, not a final promise. The number that counts is the one in the written quote once we understand what you need.',options:[{label:'Back to home',target:'home'}]}
};
const ar:Record<Context,Copy>={
 home:{title:'قبل ما تختار أي حد.',body:'اسأل أي استوديو 3 أسئلة: الكود والبيانات بتوع مين؟ تقدر تشوف حاجة شغّالة قبل ما تدفع؟ ولو بطلنا نشتغل مع بعض، شغلك هيفضل شغال؟ إجاباتنا مكتوبة في الصفحة دي — دوّر عليها، وقارنها بأي حد تاني.',options:[{label:'اسألنا على واتساب',target:'whatsapp',text:'سلام، عايز أسأل عن شغل مع لينو.'},{label:'شوف الديمو',target:'demos'}]},
 demos:{title:'جرّب الديمو على شغلك إنت.',body:'افتح الديمو الأقرب لنشاطك، وجرّب الشغلانة الأساسية: احجز، أو اطلب، أو دوّر على صنف. ولاحظ اللي حاسس إنه ناقص أو مختلف عن شغلك — ده بالظبط اللي بنتكلم عنه في أول مكالمة.',options:[{label:'اسأل عن ديمو',target:'whatsapp',text:'سلام، شفت الديموهات وعايز أسأل عن ديمو.'}]},
 services:{title:'جهّز 3 حاجات قبل ما نتكلم.',body:'قبل ما تختار خدمة، جهّز: الدفتر أو الشيت اللي بتشتغل بيه دلوقتي، وعملائك بيوصلوا لك إزاي — فيسبوك ولا تليفون ولا واتساب — والحاجة اللي بتضيّع وقتك كل يوم. مش لازم تبقى مرتّبة — ابعتها على واتساب وهنفهم منها شغلك ماشي إزاي.',options:[{label:'اسألنا على واتساب',target:'whatsapp',text:'سلام، عايز أتكلم عن خدمة لنشاطي.'},{label:'ابعت طلبك',target:'contact'}]},
 work:{title:'اقرأ الحد قبل الإنجاز.',body:'كل ملاحظة فيها الوضع والقيد والحد — مش بس اللي اتغيّر. لو استوديو بيوريك النجاح بس، اسأله: إيه اللي فضل صعب؟ وإيه اللي ماقدرش يعمله؟ عندنا، اللي مالوش رابط عام مكتوب كده بصراحة.',options:[{label:'اسأل عن شغل',target:'whatsapp',text:'سلام، شفت الأعمال وعايز أسأل عن شغل.'}]},
 process:{title:'بعد ما تبعت، إيه اللي بيحصل؟',body:`هنرد عليك على واتساب ${REPLY_PROMISE.ar}، ونتفق على مكالمة أولى نفهم فيها شغلك، ونشوفك ديمو معمول لنشاطك، وبعدين عرض سعر مكتوب قبل أي دفع. مفيش خطوة بتتلزمك بحاجة قبل ما تشوف اللي قبلها.`,options:[{label:'ابعت طلبك',target:'contact'},{label:'اسألنا على واتساب',target:'whatsapp',text:'سلام، عايز أعرف الخطوة الجاية بعد الطلب.'}]},
 pricing:{title:'قارن الأسعار صح.',body:'لما تقارن أسعارنا بأي عرض تاني، اسأل 3 أسئلة: الضريبة محسوبة ولا لأ؟ إيه اللي مش شامل في السعر؟ والرعاية الشهرية اختيارية ولا إجبارية؟ وقارن الأسعار كفئة مش كرقم نهائي — هي استرشادية، والسعر النهائي في عرض سعر مكتوب.',options:[{label:'اسأل عن سعر',target:'whatsapp',text:'سلام، عايز أسأل عن الأسعار.'},{label:'ابعت طلبك',target:'contact'}]},
 notes:{title:'ملاحظة بتوصف مشكلتك؟',body:'كل ملاحظة مكتوبة عن مشكلة واحدة حقيقية. لو واحدة منهم بتوصف شغلك، قولنا عليها على واتساب — هتوفر علينا شرح كتير، وهنبدأ من عندها على طول.',options:[{label:'قولنا على الملاحظة',target:'whatsapp',text:'سلام، قريت ملاحظة وعايز أتكلم عنها.'}]},
 faq:{title:'سؤالك عن نشاطك إنت؟',body:'الأسئلة هنا عامة — عن الملكية والتكلفة والتسليم والدعم. لو سؤالك عن نشاطك إنت بالذات، مفيش صفحة تجاوب عليه؛ ده محتاج مكالمة. ابعت نوع نشاطك وسؤالك على واتساب، وهنرد عليك.',options:[{label:'ابعت سؤالك',target:'whatsapp',text:'سلام، عندي سؤال عن نشاطي.'}]},
 founder:{title:'اللي بيرد هو اللي بيبني.',body:'لما تبعت رسالة، الرد بييجي من أحمد — نفس الشخص اللي بيبني النظام، وبيكتب الكود، وبيدرّب موظفينك. مفيش طابور دعم، ولا حد بيحوّلك لحد تاني.',options:[{label:'كلّم أحمد',target:'whatsapp',text:'سلام، عايز أتكلم مع أحمد.'}]},
 contact:{title:'قبل ما تبعت الطلب.',body:`الطلب 4 حاجات بس: اسمك، ورقم موبايلك، ونوع نشاطك (اختياري)، وعايز إيه بالظبط (اختياري). بعد ما تبعت، هنرد عليك على واتساب ${REPLY_PROMISE.ar}، ورقم طلبك هيظهر لك — احتفظ بيه وتقدر تسأل عنه من تحت. ولو مستعجل، ابعت على واتساب على طول.`,options:[{label:'كلّمنا واتساب',target:'whatsapp',text:'سلام، عايز أبعت طلب.'}]},
 legal:{title:'«استرشادية» يعني إيه؟',body:'يعني رقم للتخطيط، مش وعد نهائي. الرقم اللي يتحسب هو اللي في عرض السعر المكتوب بعد ما نفهم المطلوب.',options:[{label:'العودة للرئيسية',target:'home'}]}
};
// The detail-reading sections: the mascot pays attention (focus)
// instead of following the pointer.
const FOCUS_SECTIONS:Context[]=['pricing','contact','legal'];
function sectionState(c:Context):MascotState{return FOCUS_SECTIONS.includes(c)?'focus':'follow'}
export default function CompanionGuide({lang,context,whatsappUrl,onNavigate,observe=false}:{lang:Lang;context:Context;whatsappUrl:string;onNavigate?:(target:Context)=>void;observe?:boolean}){const [open,setOpen]=useState(false),[section,setSection]=useState<Context>(context),[greeted,setGreeted]=useState(false);const still=useReducedMotion();const panelId=useId(),launcher=useRef<HTMLButtonElement>(null),close=useRef<HTMLButtonElement>(null);const rtl=lang==='ar';const current=observe?section:context;const text=(rtl?ar:en)[current];
 // The parent owns the state, Mascot only renders it (slice 5 pattern):
 // greet once on mount, then the section state; delight while the panel
 // is open; still when motion is paused (the shared preference).
 // Under reduced motion Mascot forces still itself, whatever is passed here.
 const state:MascotState=still?'still':open?'delight':greeted?sectionState(current):'greet';
 useEffect(()=>{const t=window.setTimeout(()=>setGreeted(true),500);return ()=>window.clearTimeout(t)},[]);
 useEffect(()=>{if(!observe)return;setSection(context);if(context==='legal')return;const ids:Context[]=['home','demos','services','work','process','pricing','notes','faq','founder','contact'];let frame=0;const scan=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{let found:Context='home';for(const id of ids){const node=document.getElementById(id);if(node&&node.getBoundingClientRect().top<=window.innerHeight*.48)found=id}setSection(found)})};scan();window.addEventListener('scroll',scan,{passive:true});window.addEventListener('resize',scan);return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',scan);window.removeEventListener('resize',scan)}},[observe,context]);
 useEffect(()=>{if(open)close.current?.focus()},[open]);
 function dismiss(){setOpen(false);launcher.current?.focus()}
 function navigate(target:Context){setOpen(false);if(onNavigate)onNavigate(target);else location.hash=target;launcher.current?.focus()}
 function toggleMotion(){setMotionPreference(!still)}
 return <section className={`lenu-guide${still?' guide-still':''}`} aria-label={rtl?'دليل لينو':'Lenu guide'} dir={rtl?'rtl':'ltr'} onKeyDown={e=>{if(e.key==='Escape'&&open){e.preventDefault();dismiss()}}}>{open&&<div id={panelId} className="lg-panel" role="region" aria-label={rtl?'مساعدة حسب الصفحة':'Contextual help'}><header><div className="lg-mini"><Mascot state={state} /></div><div><strong>Lenu · {rtl?'دليل الموقع':'Site guide'}</strong><small>{rtl?'مساعدة مبرمجة مسبقاً، وليست دردشة مباشرة':'Built-in guidance · not live chat'}</small></div><button ref={close} type="button" className="lg-close" aria-label={rtl?'إغلاق المساعدة':'Close help'} onClick={dismiss}>×</button></header><div className="lg-copy"><h2>{text.title}</h2><p>{text.body}</p></div><div className="lg-options">{text.options.map(o=>o.target==='whatsapp'?<a key={o.label} href={whatsappUrl+'?text='+encodeURIComponent(o.text||'')}>{o.label}<span aria-hidden="true">↗</span></a>:<button key={o.target} type="button" onClick={()=>navigate(o.target as Context)}>{o.label}<span aria-hidden="true">↗</span></button>)}</div><footer><button type="button" className="lg-motion" onClick={toggleMotion} aria-pressed={still}>{still?(rtl?'تشغيل الحركة':'Enable motion'):(rtl?'إيقاف الحركة':'Pause motion')}</button></footer></div>}<button ref={launcher} type="button" className="lg-launch" aria-label={open?(rtl?'إغلاق دليل لينو':'Close Lenu guide'):(rtl?'افتح دليل لينو':'Open Lenu guide')} aria-expanded={open} aria-controls={open?panelId:undefined} onClick={()=>open?dismiss():setOpen(true)}><span className="lg-avatar"><Mascot state="still" /></span><span className="lg-label"><strong>{rtl?'لينو معاك':'Lenu is here'}</strong><small>{rtl?'مساعدة؟':'Need a hand?'}</small></span><span aria-hidden="true" className="lg-arrow">{open?'×':'+'}</span></button></section>}
