import CompanionGuide, { Character, type Context } from './CompanionGuide';
import { useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, type User } from 'firebase/auth';
import { auth, api, demo, signInWithGoogle } from './auth';
import { kinds, initial, statusMap, money, sectors, PAGE_SIZE, notificationKindLabel, notificationKindLabelAr, type Kind, type Actor, type Row, type Draft, type Thread, type ThreadMessage, type Milestone, type NotificationItem, type Post, type CommentItem, type Profile, type LineItem } from './model';

const en = { home: 'Overview', leads: 'Requests', projects: 'Projects', quotes: 'Quotes', invoices: 'Invoices', tasks: 'Tasks', messages: 'Messages', notifications: 'Notifications', posts: 'Notes', profile: 'Profile', welcome: 'Your work, made clearer.', subtitle: 'A shared place for the next step.', new: 'New record', title: 'Title', description: 'Details', owner: 'Client', ownerPick: 'Choose a client…', noClients: 'No client accounts yet — the client creates an account first.', visible: 'Visible to customer', amount: 'Amount (EGP)', due: 'Due date', save: 'Save', cancel: 'Cancel', search: 'Search records', sort: 'Sort', sortNewest: 'Newest first', sortOldest: 'Oldest first', sortStatus: 'By status', loadMore: 'Load more', none: 'Nothing here yet.', logout: 'Sign out', loading: 'Loading…', retry: 'Refresh', sign: 'Sign in', register: 'Create account', email: 'Email', password: 'Password', google: 'Continue with Google', forgot: 'Reset password', verify: 'Check your inbox and verify your email, then sign in again.', setup: 'Firebase is not configured. See README for setup, or run local demo mode.', demo: 'LOCAL DEMO — synthetic data only; changes stay on this device.', print: 'Print / save PDF', receipt: 'Payment acknowledgement', total: 'Total', role: 'Role', id: 'Record ID', status: 'Status', noBinding: 'Indicative document; not a signed contract or official tax invoice.', account: 'Your account', copied: 'Copied', error: 'Could not complete action', sent: 'Verification or reset instructions sent if the address is eligible.', empty: 'Create a request to get started.', note: 'No sensitive medical or payment-card information.', accept: 'Record response', client: 'Customer', admin: 'Administrator', staff: 'Team member', action: 'Action', close: 'Close',
  attention: 'Needs your attention', unreadMessages: 'unread messages', quotesAwaiting: 'quotes awaiting a decision', overdueMilestones: 'overdue milestones', pendingComments: 'comments awaiting review', deletionRequests: 'account deletion requests', attentionEmpty: 'Nothing needs you right now.',
  lines: 'Line items', lineDesc: 'Description', lineQty: 'Qty', lineUnit: 'Unit price (EGP)', lineAdd: 'Add line', lineTotal: 'Line total', noLines: 'No line items — a single total only.',
  milestones: 'Milestones', milestoneTitle: 'Milestone', milestoneDue: 'Due', milestoneAdd: 'Add milestone', milestoneEmpty: 'No milestones yet.', milestoneMove: 'Move to',
  threads: 'Message threads', threadNew: 'New message', threadSubject: 'Subject', threadMessage: 'Message', threadSend: 'Send', threadEmpty: 'No messages yet. Start the conversation.', threadOpen: 'Open', threadUnread: 'unread', threadAttach: 'Attach to', threadProject: 'Project', threadEnquiry: 'Request',
  notificationsEmpty: 'No notifications yet.', markRead: 'Mark read', whatsappNote: 'Urgent? Contact us on WhatsApp — email notifications are not available yet.',
  postsTitle: 'Notes & moderation', postNew: 'New note', postSlug: 'Slug (letters, numbers, dashes)', postTitle: 'Title', postBody: 'Body', postLang: 'Language', postPublish: 'Publish', postUnpublish: 'Unpublish', postDraft: 'Draft', postPublished: 'Published', commentsPending: 'Comments awaiting review', approve: 'Approve', reject: 'Reject', noPendingComments: 'No comments awaiting review.',
  profileTitle: 'Your profile', businessName: 'Business name', contactName: 'Contact person', phone: 'Phone / WhatsApp', sector: 'Sector', saveProfile: 'Save profile', profileSaved: 'Profile saved.', deleteTitle: 'Delete my account', deleteNote: 'Request account deletion. Lenu reviews the request and deletes the account and its records.', deleteRequest: 'Request deletion', deleteRequested: 'Deletion requested. We will confirm by email.',
};
const ar: typeof en = { home: 'نظرة عامة', leads: 'الطلبات', projects: 'المشروعات', quotes: 'عروض الأسعار', invoices: 'الفواتير', tasks: 'المهام', messages: 'الرسائل', notifications: 'التنبيهات', posts: 'ملاحظات', profile: 'الملف', welcome: 'شغلك، بشكل أوضح.', subtitle: 'مساحة مشتركة للخطوة التالية.', new: 'إضافة سجل', title: 'العنوان', description: 'التفاصيل', owner: 'العميل', ownerPick: 'اختر عميلاً…', noClients: 'لا توجد حسابات عملاء بعد — ينشئ العميل حساباً أولاً.', visible: 'مرئي للعميل', amount: 'المبلغ (جنيه مصري)', due: 'تاريخ الاستحقاق', save: 'حفظ', cancel: 'إلغاء', search: 'ابحث في السجلات', sort: 'ترتيب', sortNewest: 'الأحدث أولاً', sortOldest: 'الأقدم أولاً', sortStatus: 'حسب الحالة', loadMore: 'عرض المزيد', none: 'لا توجد سجلات بعد.', logout: 'تسجيل الخروج', loading: 'جارٍ التحميل…', retry: 'تحديث', sign: 'تسجيل الدخول', register: 'إنشاء حساب', email: 'البريد الإلكتروني', password: 'كلمة المرور', google: 'المتابعة عبر Google', forgot: 'إعادة تعيين كلمة المرور', verify: 'تحقق من بريدك الإلكتروني ثم سجل الدخول مرة أخرى.', setup: 'لم يتم إعداد Firebase. راجع دليل التشغيل أو شغّل الوضع التجريبي المحلي.', demo: 'وضع تجريبي محلي — بيانات افتراضية فقط؛ التغييرات محفوظة على الجهاز.', print: 'طباعة / حفظ PDF', receipt: 'إقرار استلام دفعة', total: 'الإجمالي', role: 'الدور', id: 'معرّف السجل', status: 'الحالة', noBinding: 'مستند استرشادي وليس عقداً موقعاً أو فاتورة ضريبية رسمية.', account: 'حسابك', copied: 'تم النسخ', error: 'تعذر إتمام الإجراء', sent: 'تم إرسال التعليمات إذا كان البريد مؤهلاً.', empty: 'أضف طلباً للبدء.', note: 'لا ترسل بيانات طبية حساسة أو بيانات بطاقات دفع.', accept: 'تسجيل الرد', client: 'عميل', admin: 'مسؤول', staff: 'عضو الفريق', action: 'الإجراء', close: 'إغلاق',
  attention: 'يحتاج انتباهك', unreadMessages: 'رسائل غير مقروءة', quotesAwaiting: 'عروض أسعار بانتظار قرار', overdueMilestones: 'مراحل متأخرة', pendingComments: 'تعليقات بانتظار المراجعة', deletionRequests: 'طلبات حذف حساب', attentionEmpty: 'لا شيء يحتاجك الآن.',
  lines: 'بنود العرض', lineDesc: 'البيان', lineQty: 'الكمية', lineUnit: 'سعر الوحدة (جنيه)', lineAdd: 'أضف بنداً', lineTotal: 'إجمالي البند', noLines: 'لا توجد بنود — إجمالي واحد فقط.',
  milestones: 'مراحل المشروع', milestoneTitle: 'المرحلة', milestoneDue: 'الموعد', milestoneAdd: 'أضف مرحلة', milestoneEmpty: 'لا توجد مراحل بعد.', milestoneMove: 'انقل إلى',
  threads: 'المحادثات', threadNew: 'رسالة جديدة', threadSubject: 'الموضوع', threadMessage: 'الرسالة', threadSend: 'إرسال', threadEmpty: 'لا توجد رسائل بعد. ابدأ المحادثة.', threadOpen: 'فتح', threadUnread: 'غير مقروءة', threadAttach: 'مرتبطة بـ', threadProject: 'مشروع', threadEnquiry: 'طلب',
  notificationsEmpty: 'لا توجد تنبيهات بعد.', markRead: 'تعليم كمقروء', whatsappNote: 'أمر عاجل؟ راسلنا على واتساب — تنبيهات البريد الإلكتروني غير متاحة بعد.',
  postsTitle: 'الملاحظات والمراجعة', postNew: 'ملاحظة جديدة', postSlug: 'الرابط (حروف وأرقام وشرطات)', postTitle: 'العنوان', postBody: 'النص', postLang: 'اللغة', postPublish: 'نشر', postUnpublish: 'إلغاء النشر', postDraft: 'مسودة', postPublished: 'منشورة', commentsPending: 'تعليقات بانتظار المراجعة', approve: 'موافقة', reject: 'رفض', noPendingComments: 'لا توجد تعليقات بانتظار المراجعة.',
  profileTitle: 'ملفك', businessName: 'اسم النشاط', contactName: 'الشخص المسؤول', phone: 'الهاتف / واتساب', sector: 'القطاع', saveProfile: 'حفظ الملف', profileSaved: 'تم حفظ الملف.', deleteTitle: 'حذف حسابي', deleteNote: 'اطلب حذف الحساب. تراجع لينو الطلب وتحذف الحساب وسجلاته.', deleteRequest: 'اطلب الحذف', deleteRequested: 'تم إرسال طلب الحذف. سنؤكد عبر البريد الإلكتروني.',
};
const statusAr: Record<string, string> = { new: 'جديد', qualified: 'مؤهل', proposal: 'عرض', won: 'تم الاتفاق', lost: 'لم يتم الاتفاق', planned: 'مخطط', active: 'قيد التنفيذ', review: 'مراجعة', delivered: 'تم التسليم', closed: 'مغلق', draft: 'مسودة', sent: 'تم الإرسال', accepted: 'مقبول', declined: 'مرفوض', expired: 'منتهي', issued: 'صادر', paid: 'مدفوع', void: 'ملغى', todo: 'للعمل', doing: 'قيد التنفيذ', done: 'مكتمل', open: 'مفتوح', resolved: 'تم الحل' };
const sectorAr: Record<string, string> = { clinic: 'عيادة', lab: 'معمل تحاليل', furniture: 'أثاث', education: 'أكاديمية', 'real-estate': 'عقارات', automotive: 'سيارات', hotel: 'فندق', retail: 'تجارة', gym: 'جيم', travel: 'سفر', pharmacy: 'صيدلية', restaurant: 'مطعم', wedding: 'قاعة أفراح', 'car-rental': 'تأجير سيارات', printing: 'مطبعة', other: 'أخرى' };

type Tab = Kind | 'home' | 'notifications' | 'posts' | 'profile';
type SortMode = 'newest' | 'oldest' | 'status';
const emptyRecords = (): Record<Kind, Row[]> => ({ leads: [], projects: [], quotes: [], invoices: [], tasks: [], messages: [] });

function demoRows() {
  try { const saved = localStorage.getItem('lenu-demo-v2'); if (saved) return JSON.parse(saved) as Record<Kind, Row[]>; } catch { /* ignore */ }
  const d = emptyRecords();
  const row = (title: string, status: string, amountMinor = 0): Row => ({ id: crypto.randomUUID(), title, description: 'Synthetic sample — not a real customer', ownerUid: 'demo-client', visible: true, status, amountMinor, dueDate: '', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
  d.leads = [row('Retail catalogue concept', 'qualified')];
  d.projects = [row('Appointment workflow', 'active')];
  d.quotes = [row('Business website', 'sent', 850000)];
  d.invoices = [row('Sample milestone', 'issued', 425000)];
  d.tasks = [row('Review mobile navigation', 'doing')];
  return d;
}
function demoExtras() {
  try { const saved = localStorage.getItem('lenu-demo-v2-extra'); if (saved) return JSON.parse(saved); } catch { /* ignore */ }
  const now = new Date().toISOString();
  return {
    threads: [{ id: 'demo-thread-1', ownerUid: 'demo-client', projectId: '', enquiryId: '', subject: 'Website colours', lastActivityAt: now, unreadStaff: 1, unreadClient: 0, createdAt: now, updatedAt: now }] as Thread[],
    threadMessages: { 'demo-thread-1': [{ id: 'demo-msg-1', threadId: 'demo-thread-1', authorUid: 'demo-client', authorRole: 'client', body: 'Can we use the same red as our shop sign?', createdAt: now }] as ThreadMessage[] },
    notifications: [{ id: 'demo-notif-1', kind: 'quote_sent', recordId: '', title: 'Quote sent: Business website', ownerUid: 'demo-client', read: false, createdAt: now }] as NotificationItem[],
    milestones: { 'demo-project': [] as Milestone[] },
    posts: [{ id: 'demo-post-1', slug: 'why-dm-enquiries-disappear', title: 'Why enquiries sent by DM disappear', body: 'A short note about DM enquiries.', lang: 'en', status: 'published', authorUid: 'demo-admin', publishedAt: now, createdAt: now, updatedAt: now }] as Post[],
    comments: [{ id: 'demo-comment-1', postId: 'demo-post-1', postSlug: 'why-dm-enquiries-disappear', postTitle: 'Why enquiries sent by DM disappear', authorName: 'Sample visitor', authorBusiness: '', body: 'Does this apply to WhatsApp too?', status: 'pending', createdAt: now }] as CommentItem[],
  };
}

export default function App() {
  const [lang, setLang] = useState<'en' | 'ar'>(new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'ar');
  const c = lang === 'ar' ? ar : en;
  const [actor, setActor] = useState<Actor | null>(demo ? { uid: 'demo-admin', email: 'demo@example.invalid', role: 'admin' } : null);
  const [user, setUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(!demo && !!auth);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [tab, setTab] = useState<Tab>('home');
  const [records, setRecords] = useState(demo ? demoRows : emptyRecords);
  const [cursors, setCursors] = useState<Record<Kind, string | null>>({ leads: null, projects: null, quotes: null, invoices: null, tasks: null, messages: null });
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<SortMode>('newest');
  const [form, setForm] = useState(false);
  const [detail, setDetail] = useState<Row | null>(null);
  const [receipt, setReceipt] = useState(false);
  const [register, setRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [threads, setThreads] = useState<Thread[]>(demo ? demoExtras().threads : []);
  const [activeThread, setActiveThread] = useState<Thread | null>(null);
  const [threadMessages, setThreadMessages] = useState<ThreadMessage[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(demo ? demoExtras().notifications : []);
  const [posts, setPosts] = useState<Post[]>(demo ? demoExtras().posts : []);
  const [pendingComments, setPendingComments] = useState<CommentItem[]>(demo ? demoExtras().comments : []);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [clients, setClients] = useState<Profile[]>([]);
  const [milestones, setMilestones] = useState<Record<string, Milestone[]>>(demo ? demoExtras().milestones : {});
  const [deletionCount, setDeletionCount] = useState(0);
  const [lines, setLines] = useState<LineItem[]>([]);
  const [threadForm, setThreadForm] = useState(false);

  const staff = actor?.role === 'admin' || actor?.role === 'staff';
  const label = (s: string) => lang === 'ar' ? (statusAr[s] || s) : s.replace(/_/g, ' ');
  const clientName = (uid: string) => {
    if (!uid) return '—';
    const p = clients.find((x) => x.uid === uid);
    if (p && (p.businessName || p.contactName)) return p.businessName || p.contactName;
    if (uid === actor?.uid) return profile?.businessName || profile?.contactName || actor.email;
    return uid.slice(0, 8) + '…';
  };

  useEffect(() => { document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; }, [lang]);
  useEffect(() => { if (!auth || demo) return; return onAuthStateChanged(auth, async (u) => { setUser(u); setActor(null); setRecords(emptyRecords()); setDetail(null); setForm(false); setBusy(true); try { if (u?.emailVerified) setActor(await api<Actor>('/v1/me')); } catch (e) { setError(String(e)); } finally { setBusy(false); } }); }, []);

  async function loadRecords(kind: Kind, append = false) {
    if (!actor || demo) return;
    setPending(true); setError('');
    try {
      const cursor = append ? cursors[kind] : null;
      const url = '/v1/' + kind + '?limit=' + PAGE_SIZE + (cursor ? '&cursor=' + encodeURIComponent(cursor) : '');
      const v = await api<{ items: Row[]; nextCursor: string | null }> (url);
      setRecords((old) => ({ ...old, [kind]: append ? [...old[kind], ...v.items] : v.items }));
      setCursors((old) => ({ ...old, [kind]: v.nextCursor }));
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }
  async function loadWorkspace() {
    if (!actor || demo) return;
    try {
      const [t, n, p] = await Promise.all([
        api<{ items: Thread[] }>('/v1/threads'),
        api<{ items: NotificationItem[] }>('/v1/notifications'),
        api<Profile>('/v1/me/profile'),
      ]);
      setThreads(t.items); setNotifications(n.items); setProfile(p);
      if (staff) {
        const [cl, po, co, dr] = await Promise.all([
          api<{ items: Profile[] }>('/v1/clients'),
          api<{ items: Post[] }>('/v1/posts'),
          api<{ items: CommentItem[] }>('/v1/comments?status=pending'),
          api<{ items: unknown[] }>('/v1/deletion-requests'),
        ]);
        setClients(cl.items); setPosts(po.items); setPendingComments(co.items); setDeletionCount(dr.items.length);
      }
    } catch (e) { setError(String(e)); }
  }
  useEffect(() => { if (!actor) return; void loadWorkspace(); kinds.forEach((k) => { if (staff || k !== 'tasks') void loadRecords(k); }); }, [actor?.uid, actor?.role]);
  useEffect(() => { if (demo) { localStorage.setItem('lenu-demo-v2', JSON.stringify(records)); localStorage.setItem('lenu-demo-v2-extra', JSON.stringify({ threads, notifications, posts, comments: pendingComments, milestones })); } }, [records, threads, notifications, posts, pendingComments, milestones]);

  async function login(e: FormEvent) {
    e.preventDefault(); if (!auth) return;
    setPending(true); setError(''); setNotice('');
    try {
      if (register) { const u = await createUserWithEmailAndPassword(auth, email, password); await sendEmailVerification(u.user); setNotice(c.verify); await signOut(auth); }
      else await signInWithEmailAndPassword(auth, email, password);
    } catch { setError(c.error); } finally { setPending(false); }
  }
  async function googleLogin() {
    if (!auth) return;
    setPending(true); setError('');
    try { await signInWithGoogle(); } catch { setError(c.error); } finally { setPending(false); }
  }
  async function reset() {
    if (!auth || !email) return;
    setPending(true);
    try { await sendPasswordResetEmail(auth, email); setNotice(c.sent); } catch { setNotice(c.sent); } finally { setPending(false); }
  }

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (tab === 'home' || !actor || !kinds.includes(tab as Kind)) return;
    const kind = tab as Kind;
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get('title') || '').trim();
    if (title.length < 2) { setError(c.error); return; }
    const draft: Draft = { title, description: String(fd.get('description') || ''), dueDate: String(fd.get('due') || '') };
    if (staff) {
      draft.ownerUid = String(fd.get('owner') || '');
      draft.visible = fd.get('visible') === 'on';
      if (['quotes', 'invoices'].includes(kind)) {
        if (lines.length > 0) draft.lines = lines.map(({ description, quantity, unitMinor }) => ({ description, quantity, unitMinor }));
        else { draft.amountMinor = Math.round(Number(fd.get('amount') || 0) * 100); if (!Number.isSafeInteger(draft.amountMinor) || draft.amountMinor < 0 || draft.amountMinor > 1000000000) { setError(c.error); return; } }
      }
    }
    setPending(true); setError('');
    try {
      const now = new Date().toISOString();
      const row = demo ? { ...draft, id: crypto.randomUUID(), ownerUid: draft.ownerUid || '', visible: !!draft.visible, status: initial[kind], amountMinor: draft.amountMinor || (lines.length ? lines.reduce((s, l) => s + l.totalMinor, 0) : 0), lines: lines.length ? lines : undefined, createdAt: now, updatedAt: now } : await api<Row>('/v1/' + kind, 'POST', draft);
      setRecords((old) => ({ ...old, [kind]: [row, ...old[kind]] }));
      setForm(false); setLines([]);
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }

  async function transition(row: Row, next: string) {
    if (tab === 'home' || !kinds.includes(tab as Kind)) return;
    const kind = tab as Kind;
    setPending(true); setError('');
    try {
      const updated = demo ? { ...row, status: next, updatedAt: new Date().toISOString() } : await api<Row>('/v1/' + kind + '/' + row.id + '/status', 'PATCH', { status: next });
      setRecords((old) => ({ ...old, [kind]: old[kind].map((r) => r.id === row.id ? updated : r) }));
      setDetail(updated);
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }

  async function openThread(t: Thread) {
    setActiveThread(t); setThreadMessages([]);
    if (demo) { const ex = demoExtras(); setThreadMessages(ex.threadMessages[t.id] || []); return; }
    try {
      const v = await api<{ thread: Thread; items: ThreadMessage[] }>('/v1/threads/' + t.id + '/messages');
      setThreadMessages(v.items);
      await api('/v1/threads/' + t.id + '/read', 'POST', {});
      setThreads((old) => old.map((x) => x.id === t.id ? { ...x, unreadStaff: staff ? 0 : x.unreadStaff, unreadClient: staff ? x.unreadClient : 0 } : x));
    } catch (e) { setError(String(e)); }
  }
  async function sendReply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!activeThread) return;
    const fd = new FormData(e.currentTarget);
    const body = String(fd.get('body') || '').trim();
    if (!body) return;
    setPending(true); setError('');
    try {
      const now = new Date().toISOString();
      const msg = demo
        ? { id: crypto.randomUUID(), threadId: activeThread.id, authorUid: actor?.uid || 'demo', authorRole: actor?.role || 'client', body, createdAt: now }
        : await api<ThreadMessage>('/v1/threads/' + activeThread.id + '/messages', 'POST', { body });
      setThreadMessages((old) => [...old, msg]);
      setThreads((old) => old.map((x) => x.id === activeThread.id ? { ...x, lastActivityAt: now, unreadStaff: staff ? x.unreadStaff : x.unreadStaff + 1, unreadClient: staff ? x.unreadClient + 1 : x.unreadClient } : x));
      e.currentTarget.reset();
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }
  async function createThread(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!actor) return;
    const fd = new FormData(e.currentTarget);
    const subject = String(fd.get('subject') || '').trim();
    const body = String(fd.get('body') || '').trim();
    const attach = String(fd.get('attach') || '');
    const projectId = attach.startsWith('project:') ? attach.slice(8) : '';
    const enquiryId = attach.startsWith('lead:') ? attach.slice(5) : '';
    if (subject.length < 2 || !body || (!projectId && !enquiryId)) { setError(c.error); return; }
    setPending(true); setError('');
    try {
      const now = new Date().toISOString();
      const t = demo
        ? { id: crypto.randomUUID(), ownerUid: staff ? '' : actor.uid, projectId, enquiryId, subject, lastActivityAt: now, unreadStaff: staff ? 0 : 1, unreadClient: staff ? 1 : 0, createdAt: now, updatedAt: now }
        : await api<Thread>('/v1/threads', 'POST', { projectId: projectId || undefined, enquiryId: enquiryId || undefined, subject, body });
      setThreads((old) => [t, ...old]);
      setThreadForm(false);
      await openThread(t);
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }

  async function loadMilestones(projectId: string) {
    if (demo) return;
    try { const v = await api<{ items: Milestone[] }>('/v1/projects/' + projectId + '/milestones'); setMilestones((old) => ({ ...old, [projectId]: v.items })); } catch (e) { setError(String(e)); }
  }
  async function addMilestone(e: FormEvent<HTMLFormElement>, projectId: string) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const title = String(fd.get('title') || '').trim();
    const dueDate = String(fd.get('due') || '');
    if (title.length < 2) { setError(c.error); return; }
    setPending(true); setError('');
    try {
      const now = new Date().toISOString();
      const m = demo
        ? { id: crypto.randomUUID(), title, dueDate, status: 'todo', createdAt: now, updatedAt: now }
        : await api<Milestone>('/v1/projects/' + projectId + '/milestones', 'POST', { title, dueDate });
      setMilestones((old) => ({ ...old, [projectId]: [...(old[projectId] || []), m] }));
      e.currentTarget.reset();
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }
  async function moveMilestone(projectId: string, m: Milestone, next: string) {
    setPending(true); setError('');
    try {
      const updated = demo ? { ...m, status: next, updatedAt: new Date().toISOString() } : await api<Milestone>('/v1/projects/' + projectId + '/milestones/' + m.id, 'PATCH', { status: next });
      setMilestones((old) => ({ ...old, [projectId]: (old[projectId] || []).map((x) => x.id === m.id ? updated : x) }));
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }

  async function saveProfile(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!actor) return;
    const fd = new FormData(e.currentTarget);
    const data = { businessName: String(fd.get('businessName') || ''), contactName: String(fd.get('contactName') || ''), phone: String(fd.get('phone') || ''), sector: String(fd.get('sector') || 'other') };
    setPending(true); setError(''); setNotice('');
    try {
      const saved = demo ? { ...data, uid: actor.uid, email: actor.email, createdAt: '', updatedAt: '' } : await api<Profile>('/v1/me/profile', 'PATCH', data);
      setProfile(saved); setNotice(c.profileSaved);
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }
  async function requestDeletion() {
    if (!actor) return;
    setPending(true); setError(''); setNotice('');
    try {
      if (!demo) await api('/v1/me/deletion-request', 'POST', {});
      setNotice(c.deleteRequested);
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }
  async function markNotificationRead(n: NotificationItem) {
    try {
      if (!demo) await api('/v1/notifications/' + n.id + '/read', 'PATCH', {});
      setNotifications((old) => old.map((x) => x.id === n.id ? { ...x, read: true } : x));
    } catch (e) { setError(String(e)); }
  }
  async function moderateComment(id: string, next: 'approved' | 'rejected') {
    setPending(true); setError('');
    try {
      if (!demo) await api('/v1/comments/' + id + '/status', 'PATCH', { status: next });
      setPendingComments((old) => old.filter((x) => x.id !== id));
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }
  async function createPost(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!actor) return;
    const fd = new FormData(e.currentTarget);
    const slug = String(fd.get('slug') || '').trim();
    const title = String(fd.get('title') || '').trim();
    const body = String(fd.get('body') || '').trim();
    const langVal = String(fd.get('postLang') || 'ar');
    if (slug.length < 3 || title.length < 2 || body.length < 10) { setError(c.error); return; }
    setPending(true); setError('');
    try {
      const now = new Date().toISOString();
      const p = demo
        ? { id: crypto.randomUUID(), slug, title, body, lang: langVal, status: 'draft', authorUid: actor.uid, publishedAt: null, createdAt: now, updatedAt: now }
        : await api<Post>('/v1/posts', 'POST', { slug, title, body, lang: langVal });
      setPosts((old) => [p, ...old]);
      e.currentTarget.reset();
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }
  async function publishPost(p: Post, next: 'published' | 'draft') {
    setPending(true); setError('');
    try {
      if (!demo) await api('/v1/posts/' + p.id + '/status', 'PATCH', { status: next });
      setPosts((old) => old.map((x) => x.id === p.id ? { ...x, status: next } : x));
    } catch (e) { setError(String(e)); } finally { setPending(false); }
  }

  const nav = (['home', ...kinds, 'notifications', ...(staff ? ['posts'] : []), 'profile'] as Tab[]).filter((k) => staff || k !== 'tasks');
  const canAdd = tab !== 'home' && kinds.includes(tab as Kind) && (staff || tab === 'leads' || tab === 'messages');
  const kindRows = (tab !== 'home' && kinds.includes(tab as Kind)) ? records[tab as Kind].filter((r) => (r.title + ' ' + r.description + ' ' + r.status).toLowerCase().includes(search.toLowerCase())) : [];
  const sortedRows = [...kindRows].sort((a, b) => sort === 'oldest' ? String(a.createdAt).localeCompare(String(b.createdAt)) : sort === 'status' ? String(a.status).localeCompare(String(b.status)) : String(b.createdAt).localeCompare(String(a.createdAt)));
  const unreadThreads = threads.reduce((s, t) => s + (staff ? t.unreadStaff : t.unreadClient), 0);
  const unreadNotifs = notifications.filter((n) => !n.read).length;
  const quotesAwaiting = records.quotes.filter((q) => q.status === 'sent').length;
  const overdueMilestones = Object.values(milestones).flat().filter((m) => m.status !== 'done' && m.dueDate && m.dueDate < new Date().toISOString().slice(0, 10)).length;

  useEffect(() => { if (detail && tab === 'projects') void loadMilestones(detail.id); }, [detail?.id]);

  if (!actor) return (
    <>
      <main className="auth"><section>
        <img src="/brand/logo.svg" alt="Lenu" width="150" />
        <button className="plain language" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
        <h1>{register ? c.register : c.sign}</h1>
        <p>{c.subtitle}</p>
        {busy ? <p>{c.loading}</p> : !auth ? <p role="alert">{c.setup}</p> : user && !user.emailVerified ? (
          <><p>{c.verify}</p><button disabled={pending} onClick={async () => { setPending(true); try { await sendEmailVerification(user); setNotice(c.sent); } catch { setError(c.error); } finally { setPending(false); } }}>{c.retry}</button><button onClick={() => void signOut(auth!)}>{c.logout}</button></>
        ) : (
          <form onSubmit={login}>
            <label>{c.email}<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
            <label>{c.password}<input type="password" minLength={8} required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={register ? 'new-password' : 'current-password'} /></label>
            <button disabled={pending} className="primary">{register ? c.register : c.sign}</button>
            <button type="button" className="plain" onClick={() => void googleLogin()} disabled={pending}>{c.google}</button>
            <button type="button" className="plain" onClick={() => setRegister(!register)}>{register ? c.sign : c.register}</button>
            <button type="button" className="plain" disabled={pending || !email} onClick={() => void reset()}>{c.forgot}</button>
          </form>
        )}
        {error && <p role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
      </section></main>
      <CompanionGuide lang={lang} context="auth" />
    </>
  );

  return (
    <>
      <div className="shell">
        <aside>
          <img src="/brand/logo.svg" alt="Lenu" width="126" />
          <nav aria-label="Workspace">{nav.map((k) => (
            <button className={tab === k ? 'active' : ''} key={k} onClick={() => { setTab(k); setSearch(''); setForm(false); setDetail(null); setActiveThread(null); }}>
              {c[k]}
              {k !== 'home' && kinds.includes(k as Kind) && <small>{records[k as Kind].length}</small>}
              {k === 'messages' && unreadThreads > 0 && <small className="badge">{unreadThreads}</small>}
              {k === 'notifications' && unreadNotifs > 0 && <small className="badge">{unreadNotifs}</small>}
            </button>
          ))}</nav>
          <div className="aside-bottom">
            <img src="/brand/hero-mascot.svg" alt="" />
            <small>{c.role}: {c[actor.role]}</small>
            <small>{profile?.businessName || actor.email}</small>
            {!demo && <button className="plain" onClick={() => void signOut(auth!)}>{c.logout}</button>}
          </div>
        </aside>

        <main className="workspace">
          <header>
            <span>{c[tab]}</span>
            <div>
              <button className="plain" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>{lang === 'ar' ? 'EN' : 'عربي'}</button>
              <button className="plain" disabled={pending} onClick={() => { void loadWorkspace(); if (kinds.includes(tab as Kind)) void loadRecords(tab as Kind); }}>{c.retry}</button>
            </div>
          </header>
          {demo && <p className="demo">{c.demo}</p>}
          {error && <p className="alert" role="alert">{error}</p>}
          {pending && <p role="status">{c.loading}</p>}

          {tab === 'home' ? (
            <>
              <section className="greeting">
                <div><h1>{c.welcome}</h1><p>{c.subtitle}</p><button className="primary" onClick={() => { setTab('leads'); setForm(true); }}>{c.new} ↗</button></div>
                <div className="greeting-character"><Character /></div>
              </section>
              <article className="panel attention">
                <h2>{c.attention}</h2>
                {(unreadThreads > 0 || quotesAwaiting > 0 || overdueMilestones > 0 || pendingComments.length > 0 || deletionCount > 0) ? (
                  <ul>
                    {unreadThreads > 0 && <li><button className="plain" onClick={() => setTab('messages')}>{unreadThreads} {c.unreadMessages}</button></li>}
                    {quotesAwaiting > 0 && <li><button className="plain" onClick={() => setTab('quotes')}>{quotesAwaiting} {c.quotesAwaiting}</button></li>}
                    {overdueMilestones > 0 && <li><button className="plain" onClick={() => setTab('projects')}>{overdueMilestones} {c.overdueMilestones}</button></li>}
                    {staff && pendingComments.length > 0 && <li><button className="plain" onClick={() => setTab('posts')}>{pendingComments.length} {c.pendingComments}</button></li>}
                    {staff && deletionCount > 0 && <li><span>{deletionCount} {c.deletionRequests}</span></li>}
                  </ul>
                ) : <p>{c.attentionEmpty}</p>}
              </article>
              <div className="kpis">{nav.filter((k) => k !== 'home' && kinds.includes(k as Kind)).map((k) => (
                <button key={k} onClick={() => setTab(k)}><span>{c[k]}</span><strong>{records[k as Kind].length}</strong></button>
              ))}</div>
              <article className="panel">
                <h2>{c.account}</h2>
                <p><strong>{profile?.businessName || '—'}</strong></p>
                <p>{profile?.contactName || ''}{profile?.contactName && profile?.phone ? ' · ' : ''}{profile?.phone || ''}</p>
                <p>{actor.email}</p>
                <p>{c.note}</p>
                <button className="plain" onClick={() => setTab('profile')}>{c.profile} ↗</button>
              </article>
              {unreadNotifs > 0 && <article className="panel"><h2>{c.notifications}</h2>{notifications.filter((n) => !n.read).slice(0, 3).map((n) => <p key={n.id}>{lang === 'ar' ? (notificationKindLabelAr[n.kind] || n.kind) : (notificationKindLabel[n.kind] || n.kind)} — {n.title}</p>)}<button className="plain" onClick={() => setTab('notifications')}>{c.notifications} ↗</button></article>}
            </>
          ) : tab === 'messages' ? (
            <>
              <div className="toolbar"><h1>{c.threads}</h1><button className="primary" onClick={() => { setThreadForm(true); setActiveThread(null); }}>{c.threadNew}</button></div>
              {threadForm && (
                <form className="panel record-form" onSubmit={(e) => void createThread(e)}>
                  <label>{c.threadSubject}<input name="subject" minLength={2} maxLength={120} required /></label>
                  <label>{c.threadAttach}<select name="attach" required>
                    <option value="">{c.threadAttach}…</option>
                    {records.projects.map((p) => <option key={'p' + p.id} value={'project:' + p.id}>{c.threadProject}: {p.title}</option>)}
                    {records.leads.map((l) => <option key={'l' + l.id} value={'lead:' + l.id}>{c.threadEnquiry}: {l.title}</option>)}
                  </select></label>
                  <label className="full">{c.threadMessage}<textarea name="body" minLength={1} maxLength={2000} rows={4} required /></label>
                  <div className="full"><button disabled={pending} className="primary">{c.threadSend}</button> <button type="button" className="plain" onClick={() => setThreadForm(false)}>{c.cancel}</button></div>
                </form>
              )}
              {activeThread ? (
                <article className="panel">
                  <div className="toolbar"><h2>{activeThread.subject}</h2><button className="plain" onClick={() => setActiveThread(null)}>{c.close}</button></div>
                  {threadMessages.length === 0 ? <p>{c.threadEmpty}</p> : threadMessages.map((m) => (
                    <div key={m.id} className={'message' + (m.authorRole === 'admin' || m.authorRole === 'staff' ? ' staff-msg' : '')}>
                      <small>{m.authorRole === 'client' ? c.client : c.staff} · {new Date(m.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')}</small>
                      <p className="pre">{m.body}</p>
                    </div>
                  ))}
                  <form onSubmit={(e) => void sendReply(e)}>
                    <label>{c.threadMessage}<textarea name="body" minLength={1} maxLength={2000} rows={3} required /></label>
                    <button disabled={pending} className="primary">{c.threadSend}</button>
                  </form>
                </article>
              ) : (
                <section className="panel list">
                  {threads.length === 0 ? <p>{c.none}</p> : threads.map((t) => (
                    <button key={t.id} className="record" onClick={() => void openThread(t)}>
                      <span><b>{t.subject}</b><small>{clientName(t.ownerUid)} · {new Date(t.lastActivityAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')}</small></span>
                      <span className="status">{(staff ? t.unreadStaff : t.unreadClient) > 0 ? (staff ? t.unreadStaff : t.unreadClient) + ' ' + c.threadUnread : label('open')}</span>
                      <span aria-hidden>↗</span>
                    </button>
                  ))}
                </section>
              )}
            </>
          ) : tab === 'notifications' ? (
            <>
              <div className="toolbar"><h1>{c.notifications}</h1></div>
              <p className="quiet">{c.whatsappNote}</p>
              <section className="panel list">
                {notifications.length === 0 ? <p>{c.notificationsEmpty}</p> : notifications.map((n) => (
                  <div key={n.id} className="record">
                    <span><b>{lang === 'ar' ? (notificationKindLabelAr[n.kind] || n.kind) : (notificationKindLabel[n.kind] || n.kind)}</b><small>{n.title} · {new Date(n.createdAt).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-EG')}</small></span>
                    {!n.read && <button className="plain" onClick={() => void markNotificationRead(n)}>{c.markRead}</button>}
                  </div>
                ))}
              </section>
            </>
          ) : tab === 'posts' ? (
            <>
              <div className="toolbar"><h1>{c.postsTitle}</h1></div>
              <form className="panel record-form" onSubmit={(e) => void createPost(e)}>
                <label>{c.postSlug}<input name="slug" pattern="[a-z0-9-]{3,80}" required dir="ltr" /></label>
                <label>{c.postTitle}<input name="title" minLength={2} maxLength={120} required /></label>
                <label className="full">{c.postBody}<textarea name="body" minLength={10} maxLength={20000} rows={5} required /></label>
                <label>{c.postLang}<select name="postLang"><option value="ar">العربية</option><option value="en">English</option></select></label>
                <div><button disabled={pending} className="primary">{c.postNew}</button></div>
              </form>
              <section className="panel list">
                {posts.length === 0 ? <p>{c.none}</p> : posts.map((p) => (
                  <div key={p.id} className="record">
                    <span><b>{p.title}</b><small>{p.slug} · {p.status === 'published' ? c.postPublished : c.postDraft}</small></span>
                    <button className="plain" disabled={pending} onClick={() => void publishPost(p, p.status === 'published' ? 'draft' : 'published')}>{p.status === 'published' ? c.postUnpublish : c.postPublish}</button>
                  </div>
                ))}
              </section>
              <h2>{c.commentsPending}</h2>
              <section className="panel list">
                {pendingComments.length === 0 ? <p>{c.noPendingComments}</p> : pendingComments.map((m) => (
                  <div key={m.id} className="record">
                    <span><b>{m.authorName}{m.authorBusiness ? ' · ' + m.authorBusiness : ''}</b><small>{m.postTitle} — {m.body.slice(0, 120)}</small></span>
                    <span><button className="plain" disabled={pending} onClick={() => void moderateComment(m.id, 'approved')}>{c.approve}</button> <button className="plain" disabled={pending} onClick={() => void moderateComment(m.id, 'rejected')}>{c.reject}</button></span>
                  </div>
                ))}
              </section>
            </>
          ) : tab === 'profile' ? (
            <>
              <div className="toolbar"><h1>{c.profileTitle}</h1></div>
              <form className="panel record-form" onSubmit={(e) => void saveProfile(e)}>
                <label>{c.businessName}<input name="businessName" maxLength={120} defaultValue={profile?.businessName || ''} /></label>
                <label>{c.contactName}<input name="contactName" maxLength={80} defaultValue={profile?.contactName || ''} /></label>
                <label>{c.phone}<input name="phone" type="tel" maxLength={20} defaultValue={profile?.phone || ''} dir="ltr" /></label>
                <label>{c.sector}<select name="sector" defaultValue={profile?.sector || 'other'}>{sectors.map((s) => <option key={s} value={s}>{lang === 'ar' ? (sectorAr[s] || s) : s}</option>)}</select></label>
                <div><button disabled={pending} className="primary">{c.saveProfile}</button></div>
              </form>
              {notice && <p role="status">{notice}</p>}
              <article className="panel">
                <h2>{c.deleteTitle}</h2>
                <p>{c.deleteNote}</p>
                <button className="plain" disabled={pending} onClick={() => void requestDeletion()}>{c.deleteRequest}</button>
              </article>
            </>
          ) : (
            <>
              <div className="toolbar"><h1>{c[tab as Kind]}</h1>{canAdd && <button className="primary" onClick={() => { setForm(true); setDetail(null); }}>{c.new}</button>}</div>
              {form && (
                <form className="panel record-form" onSubmit={(e) => void create(e)}>
                  <label>{c.title}<input name="title" minLength={2} maxLength={120} required /></label>
                  <label>{c.description}<textarea name="description" maxLength={5000} rows={4} /></label>
                  <label>{c.due}<input name="due" type="date" /></label>
                  {staff && (
                    <>
                      <label>{c.owner}<select name="owner">
                        <option value="">{c.ownerPick}</option>
                        {clients.map((p) => <option key={p.uid} value={p.uid}>{p.businessName || p.contactName || p.email}</option>)}
                      </select></label>
                      <label className="check"><input type="checkbox" name="visible" />{c.visible}</label>
                      {['quotes', 'invoices'].includes(tab as Kind) && (
                        <div className="full">
                          <h3>{c.lines}</h3>
                          {lines.map((l, i) => (
                            <div key={i} className="line-row">
                              <span>{l.description} · {l.quantity} × {money(l.unitMinor, lang)} = {money(l.totalMinor, lang)}</span>
                              <button type="button" className="plain" onClick={() => setLines(lines.filter((_, j) => j !== i))}>✕</button>
                            </div>
                          ))}
                          <div className="line-add">
                            <input id="line-desc" placeholder={c.lineDesc} maxLength={200} />
                            <input id="line-qty" type="number" min="1" max="10000" defaultValue={1} placeholder={c.lineQty} />
                            <input id="line-unit" type="number" min="0" step="0.01" placeholder={c.lineUnit} />
                            <button type="button" className="plain" onClick={() => {
                              const d = (document.getElementById('line-desc') as HTMLInputElement)?.value.trim() || '';
                              const q = Number((document.getElementById('line-qty') as HTMLInputElement)?.value || 1);
                              const u = Math.round(Number((document.getElementById('line-unit') as HTMLInputElement)?.value || 0) * 100);
                              if (d.length < 1 || !Number.isSafeInteger(q) || q < 1 || !Number.isSafeInteger(u) || u < 0) { setError(c.error); return; }
                              setLines([...lines, { description: d, quantity: q, unitMinor: u, totalMinor: q * u }]);
                              (document.getElementById('line-desc') as HTMLInputElement).value = '';
                            }}>{c.lineAdd}</button>
                          </div>
                          {lines.length === 0 && <label>{c.amount}<input name="amount" type="number" min="0" max="10000000" step="0.01" required /></label>}
                          {lines.length > 0 && <p><strong>{c.total}: {money(lines.reduce((s, l) => s + l.totalMinor, 0), lang)}</strong></p>}
                        </div>
                      )}
                    </>
                  )}
                  <div><button disabled={pending} className="primary">{c.save}</button> <button type="button" className="plain" onClick={() => { setForm(false); setLines([]); }}>{c.cancel}</button></div>
                </form>
              )}
              <div className="toolbar">
                <input className="search" placeholder={c.search} aria-label={c.search} value={search} onChange={(e) => setSearch(e.target.value)} />
                <label>{c.sort}<select value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
                  <option value="newest">{c.sortNewest}</option>
                  <option value="oldest">{c.sortOldest}</option>
                  <option value="status">{c.sortStatus}</option>
                </select></label>
              </div>
              <section className="panel list">
                {sortedRows.length === 0 ? <p>{c.none}</p> : sortedRows.map((r) => (
                  <button key={r.id} className="record" onClick={() => { setDetail(r); setReceipt(false); setForm(false); }}>
                    <span><b>{r.title}</b><small>{staff ? clientName(r.ownerUid) + ' · ' : ''}{r.description.slice(0, 105)}</small></span>
                    <span className="status">{label(r.status)}</span>
                    {['quotes', 'invoices'].includes(tab as Kind) && <strong>{money(r.amountMinor, lang)}</strong>}
                    <span aria-hidden>↗</span>
                  </button>
                ))}
              </section>
              {cursors[tab as Kind] && <button className="plain" disabled={pending} onClick={() => void loadRecords(tab as Kind, true)}>{c.loadMore}</button>}

              {detail && (
                <article className="panel detail">
                  <div className="toolbar"><h2>{detail.title}</h2><button className="plain" onClick={() => setDetail(null)}>{c.close}</button></div>
                  <div className="print-only"><img src="/brand/logo.svg" alt="Lenu" width="140" /><h2>{receipt ? c.receipt : c[tab as Kind]}</h2></div>
                  <p className="pre">{detail.description}</p>
                  <p>{c.id}: <code>{detail.id}</code></p>
                  <p>{c.status}: {label(detail.status)}</p>
                  <p>{c.due}: {detail.dueDate || '—'}</p>
                  {staff && detail.ownerUid && <p>{c.owner}: {clientName(detail.ownerUid)}</p>}
                  {['quotes', 'invoices'].includes(tab as Kind) && (
                    <>
                      {detail.lines && detail.lines.length > 0 ? (
                        <table className="lines-table">
                          <thead><tr><th>{c.lineDesc}</th><th>{c.lineQty}</th><th>{c.lineUnit}</th><th>{c.lineTotal}</th></tr></thead>
                          <tbody>{detail.lines.map((l, i) => <tr key={i}><td>{l.description}</td><td>{l.quantity}</td><td>{money(l.unitMinor, lang)}</td><td>{money(l.totalMinor, lang)}</td></tr>)}</tbody>
                        </table>
                      ) : <p className="quiet">{c.noLines}</p>}
                      <h3>{c.total}: {money(detail.amountMinor, lang)}</h3>
                      <p>{c.noBinding}</p>
                      <button className="plain" onClick={() => { setReceipt(false); setTimeout(() => window.print(), 50); }}>{c.print}</button>
                      {tab === 'invoices' && detail.status === 'paid' && <button className="plain" onClick={() => { setReceipt(true); setTimeout(() => window.print(), 50); }}>{c.receipt}</button>}
                    </>
                  )}
                  {tab === 'projects' && (
                    <section>
                      <h3>{c.milestones}</h3>
                      {(milestones[detail.id] || []).length === 0 ? <p className="quiet">{c.milestoneEmpty}</p> : (milestones[detail.id] || []).map((m) => (
                        <div key={m.id} className="line-row">
                          <span><b>{m.title}</b> · {label(m.status)}{m.dueDate ? ' · ' + m.dueDate : ''}</span>
                          {staff && <span>{(['todo', 'doing', 'done'] as const).filter((s) => s !== m.status).map((s) => <button key={s} className="plain" disabled={pending} onClick={() => void moveMilestone(detail.id, m, s)}>{c.milestoneMove} {label(s)}</button>)}</span>}
                        </div>
                      ))}
                      {staff && (
                        <form onSubmit={(e) => void addMilestone(e, detail.id)}>
                          <label>{c.milestoneTitle}<input name="title" minLength={2} maxLength={120} required /></label>
                          <label>{c.milestoneDue}<input name="due" type="date" /></label>
                          <button disabled={pending} className="primary">{c.milestoneAdd}</button>
                        </form>
                      )}
                    </section>
                  )}
                  <div className="transition">
                    {(staff ? statusMap[tab as Kind][detail.status] || [] : tab === 'quotes' && detail.status === 'sent' ? ['accepted', 'declined'] : []).map((s) => (
                      <button key={s} disabled={pending} className="plain" onClick={() => { if (window.confirm(c.accept + ': ' + label(s) + '?')) void transition(detail, s); }}>{label(s)}</button>
                    ))}
                  </div>
                </article>
              )}
            </>
          )}
        </main>
      </div>
      <CompanionGuide lang={lang} context={tab === 'home' ? 'workspace' : (tab as Context)} onNavigate={(target: Context) => {
        const next = target === 'workspace' ? 'home' : target;
        if (nav.includes(next as Tab)) { setTab(next as Tab); setSearch(''); setForm(false); setDetail(null); }
      }} />
    </>
  );
}
