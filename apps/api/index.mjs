import express from 'express'; import cors from 'cors'; import helmet from 'helmet'; import {z} from 'zod'; import {initializeApp,cert,getApps} from 'firebase-admin/app'; import {getAuth} from 'firebase-admin/auth'; import {getFirestore,FieldValue} from 'firebase-admin/firestore'; import {kinds,staff,roleOf,canRead,canCreate,canTransition,makeRecord,amountMinor,sectors,lineItemTotal,normalizeLines,makeReference,isReference,threadVisible,canPostInThread,canCreateThread,canTransitionPost,canTransitionComment,canTransitionMilestone,notificationFor,notificationKinds} from './domain.mjs'; import patternsRouter from './patterns.mjs';
const app=express(); app.disable('x-powered-by');app.use(helmet());const origins=(process.env.ALLOWED_ORIGINS||'').split(',').map(x=>x.trim()).filter(Boolean);app.use(cors({origin:(o,cb)=>cb(null,!o||origins.includes(o)),methods:['GET','POST','PATCH'],allowedHeaders:['Authorization','Content-Type']}));app.use(express.json({limit:'24kb'}));
function firebase(){if(!getApps().length){if(!process.env.FIREBASE_SERVICE_ACCOUNT_JSON)throw Error('Firebase not configured');initializeApp({credential:cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))})}return {db:getFirestore(),auth:getAuth()}}
const wrap=fn=>(req,res,next)=>Promise.resolve(fn(req,res,next)).catch(next);
const fail=(code,message)=>Object.assign(new Error(message),{code});

// --- Public abuse guard (F1/F4). Per-instance in-memory limit: honest $0 answer,
// NOT bulletproof on serverless (instances are ephemeral). Tight limits + honeypot
// + manual review of the first submissions. Do not claim stronger protection.
const publicHits=new Map();
function publicAllowed(req,max,windowMs){
  const ip=String(req.headers['x-forwarded-for']||req.ip||'unknown').split(',')[0].trim();
  const now=Date.now(),key=ip;
  if(publicHits.size>10000){for(const [k,v] of publicHits){if(v.every(t=>now-t>windowMs))publicHits.delete(k)}}
  const hits=(publicHits.get(key)||[]).filter(t=>now-t<windowMs);
  if(hits.length>=max)return false;
  hits.push(now);publicHits.set(key,hits);return true;
}
const honeypot=z.string().max(0).optional();
const phoneRe=/^[+0-9][0-9 ()-]{5,19}$/;
const publicLeadSchema=z.object({name:z.string().trim().min(2).max(80),business:z.string().trim().min(2).max(120),phone:z.string().trim().regex(phoneRe),sector:z.enum(sectors),message:z.string().trim().min(10).max(1000),budget:z.enum(['under-10k','10-25k','25-50k','over-50k','not-sure']).optional(),website:honeypot}).strict();
const publicCommentSchema=z.object({authorName:z.string().trim().min(2).max(80),authorBusiness:z.string().trim().max(120).optional(),body:z.string().trim().min(2).max(1000),website:honeypot}).strict();
const slugRe=/^[a-z0-9-]{3,80}$/;

app.get('/health',(_,res)=>res.json({ok:true,configured:Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)}));

// --- Public routes (no auth). Registered BEFORE the /v1 auth middleware. ---
app.post('/v1/public/leads',wrap(async(req,res)=>{
  if(!publicAllowed(req,3,3600000))throw fail(429,'Too many submissions. Try again later, or contact us on WhatsApp.');
  const data=publicLeadSchema.parse(req.body),{db}=firebase();
  const now=new Date().toISOString(),reference=makeReference();
  const ref=db.collection('leads').doc();
  await db.runTransaction(async tx=>{
    tx.set(ref,{title:data.business+' — '+data.name,description:data.message,ownerUid:'',visible:false,status:'new',amountMinor:0,dueDate:'',createdBy:'public-form',createdAt:now,updatedAt:now,reference,phone:data.phone,sector:data.sector,budget:data.budget||'',source:'form'});
    tx.set(db.collection('audit').doc(),{action:'create',kind:'leads',recordId:ref.id,actorUid:'public-form',at:now});
  });
  res.status(201).json({reference,status:'new'});
}));
app.get('/v1/public/leads/:reference',wrap(async(req,res)=>{
  if(!publicAllowed(req,10,3600000))throw fail(429,'Too many lookups. Try again later.');
  const reference=req.params.reference;
  if(!isReference(reference))throw fail(404,'Not found');
  const phone=String(req.query.phone||'');
  if(!phoneRe.test(phone))throw fail(404,'Not found');
  const {db}=firebase();
  const snap=await db.collection('leads').where('reference','==',reference).limit(1).get();
  if(snap.empty)throw fail(404,'Not found');
  const row=snap.docs[0].data();
  if(row.phone!==phone)throw fail(404,'Not found');
  res.json({reference,status:row.status,updatedAt:row.updatedAt});
}));
app.get('/v1/public/posts',wrap(async(req,res)=>{
  const {db}=firebase();
  const snap=await db.collection('posts').where('status','==','published').orderBy('publishedAt','desc').limit(20).get();
  res.json({items:snap.docs.map(d=>({id:d.id,...d.data()}))});
}));
app.get('/v1/public/posts/:slug',wrap(async(req,res)=>{
  if(!slugRe.test(req.params.slug))throw fail(404,'Not found');
  const {db}=firebase();
  const snap=await db.collection('posts').where('slug','==',req.params.slug).where('status','==','published').limit(1).get();
  if(snap.empty)throw fail(404,'Not found');
  const post={id:snap.docs[0].id,...snap.docs[0].data()};
  const csnap=await db.collection('comments').where('postId','==',post.id).where('status','==','approved').orderBy('createdAt','asc').limit(100).get();
  res.json({post,comments:csnap.docs.map(d=>({id:d.id,authorName:d.data().authorName,authorBusiness:d.data().authorBusiness||'',body:d.data().body,createdAt:d.data().createdAt}))});
}));
app.post('/v1/public/posts/:slug/comments',wrap(async(req,res)=>{
  if(!publicAllowed(req,3,3600000))throw fail(429,'Too many comments. Try again later.');
  if(!slugRe.test(req.params.slug))throw fail(404,'Not found');
  const data=publicCommentSchema.parse(req.body),{db}=firebase();
  const snap=await db.collection('posts').where('slug','==',req.params.slug).where('status','==','published').limit(1).get();
  if(snap.empty)throw fail(404,'Not found');
  const post=snap.docs[0];
  const now=new Date().toISOString();
  await db.collection('comments').add({postId:post.id,postSlug:post.data().slug,postTitle:post.data().title,authorName:data.authorName,authorBusiness:data.authorBusiness||'',body:data.body,status:'pending',createdAt:now});
  res.status(201).json({received:true});
}));

// --- Authenticated routes ---
// Demo pattern routes: in memory, no auth, no personal data, no money moved.
// Registered before the /v1 auth middleware on purpose.
app.use('/v1/demo',patternsRouter);

app.use('/v1',wrap(async(req,res,next)=>{res.set('Cache-Control','no-store');const token=req.header('authorization')?.match(/^Bearer (.+)$/)?.[1];if(!token)throw fail(401,'Sign in required');let decoded;try{decoded=await firebase().auth.verifyIdToken(token,true)}catch{throw fail(401,'Invalid or expired session')}if(!decoded.email_verified)throw fail(403,'Verify your email first');req.actor={uid:decoded.uid,role:roleOf(decoded),email:decoded.email||''};next()}));
app.get('/v1/me',(req,res)=>res.json(req.actor));

// Profiles (F5): one document per account, keyed by uid. Created on first read
// from the verified token, so staff always have a real client list (F12).
const profileSchema=z.object({businessName:z.string().trim().max(120).optional(),contactName:z.string().trim().max(80).optional(),phone:z.string().trim().regex(phoneRe).optional().or(z.literal('')),sector:z.enum(sectors).optional()}).strict();
app.get('/v1/me/profile',wrap(async(req,res)=>{
  const {db}=firebase(),a=req.actor,ref=db.collection('profiles').doc(a.uid);
  const snap=await ref.get();
  if(snap.exists)return res.json({uid:a.uid,...snap.data()});
  const now=new Date().toISOString();
  const profile={email:a.email,businessName:'',contactName:'',phone:'',sector:'other',createdAt:now,updatedAt:now};
  await ref.set(profile);
  res.json({uid:a.uid,...profile});
}));
app.patch('/v1/me/profile',wrap(async(req,res)=>{
  const data=profileSchema.parse(req.body),{db}=firebase(),a=req.actor;
  const now=new Date().toISOString();
  await db.collection('profiles').doc(a.uid).set({...data,updatedAt:now},{merge:true});
  const snap=await db.collection('profiles').doc(a.uid).get();
  res.json({uid:a.uid,...snap.data()});
}));
app.post('/v1/me/deletion-request',wrap(async(req,res)=>{
  const reason=z.object({reason:z.string().trim().max(500).optional()}).strict().parse(req.body).reason||'';
  const {db}=firebase(),a=req.actor,now=new Date().toISOString();
  const ref=await db.collection('deletionRequests').add({uid:a.uid,email:a.email,reason,status:'open',createdAt:now});
  await db.collection('audit').doc().set({action:'deletion-request',kind:'deletionRequests',recordId:ref.id,actorUid:a.uid,at:now});
  res.status(201).json({received:true});
}));
app.get('/v1/clients',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const {db}=firebase();
  const snap=await db.collection('profiles').orderBy('createdAt','desc').limit(100).get();
  res.json({items:snap.docs.map(d=>({uid:d.id,...d.data()}))});
}));
app.get('/v1/deletion-requests',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const {db}=firebase();
  const snap=await db.collection('deletionRequests').orderBy('createdAt','desc').limit(100).get();
  res.json({items:snap.docs.map(d=>({id:d.id,...d.data()}))});
}));

// Blog posts + moderation (F4, staff only for writes; public reads above).
const postSchema=z.object({slug:z.string().regex(slugRe),title:z.string().trim().min(2).max(120),body:z.string().trim().min(10).max(20000),lang:z.enum(['ar','en'])}).strict();
app.get('/v1/posts',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const {db}=firebase();
  const snap=await db.collection('posts').orderBy('createdAt','desc').limit(100).get();
  res.json({items:snap.docs.map(d=>({id:d.id,...d.data()}))});
}));
app.post('/v1/posts',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const data=postSchema.parse(req.body),{db}=firebase();
  const dup=await db.collection('posts').where('slug','==',data.slug).limit(1).get();
  if(!dup.empty)throw fail(409,'Slug already used');
  const now=new Date().toISOString();
  const ref=await db.collection('posts').add({...data,status:'draft',authorUid:a.uid,publishedAt:null,createdAt:now,updatedAt:now});
  res.status(201).json({id:ref.id,...data,status:'draft',authorUid:a.uid,publishedAt:null,createdAt:now,updatedAt:now});
}));
app.patch('/v1/posts/:id/status',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const next=z.object({status:z.string().max(32)}).strict().parse(req.body).status;
  if(!canTransitionPost(a.role,next))throw fail(409,'Transition not allowed');
  const {db}=firebase(),ref=db.collection('posts').doc(req.params.id);
  const snap=await ref.get();if(!snap.exists)throw fail(404,'Not found');
  const now=new Date().toISOString();
  await ref.update({status:next,publishedAt:next==='published'?(snap.data().publishedAt||now):snap.data().publishedAt,updatedAt:now});
  res.json({id:ref.id,...snap.data(),status:next,updatedAt:now});
}));
app.get('/v1/comments',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const {db}=firebase();
  const status=String(req.query.status||'pending');
  if(!['pending','approved','rejected'].includes(status))throw fail(400,'Unknown status');
  const snap=await db.collection('comments').where('status','==',status).orderBy('createdAt','desc').limit(100).get();
  res.json({items:snap.docs.map(d=>({id:d.id,...d.data()}))});
}));
app.patch('/v1/comments/:id/status',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const next=z.object({status:z.string().max(32)}).strict().parse(req.body).status;
  if(!canTransitionComment(a.role,next))throw fail(409,'Transition not allowed');
  const {db}=firebase(),ref=db.collection('comments').doc(req.params.id);
  const snap=await ref.get();if(!snap.exists)throw fail(404,'Not found');
  await ref.update({status:next});
  res.json({id:ref.id,...snap.data(),status:next});
}));

// Threads (F7): one thread per project/enquiry, client + staff only.
const threadSchema=z.object({projectId:z.string().max(128).optional(),enquiryId:z.string().max(128).optional(),subject:z.string().trim().min(2).max(120),body:z.string().trim().min(1).max(2000)}).strict();
app.get('/v1/threads',wrap(async(req,res)=>{
  const a=req.actor,{db}=firebase();
  let q=db.collection('threads');
  if(!staff(a.role))q=q.where('ownerUid','==',a.uid);
  const snap=await q.orderBy('lastActivityAt','desc').limit(50).get();
  const items=snap.docs.map(d=>({id:d.id,...d.data()})).filter(t=>threadVisible(a.role,a.uid,t));
  res.json({items});
}));
app.post('/v1/threads',wrap(async(req,res)=>{
  const a=req.actor,data=threadSchema.parse(req.body),{db}=firebase();
  if((data.projectId?1:0)+(data.enquiryId?1:0)!==1)throw fail(400,'Attach the thread to one project or one enquiry');
  let ownerUid='';
  if(data.projectId){const s=await db.collection('projects').doc(data.projectId).get();if(!s.exists)throw fail(404,'Not found');ownerUid=s.data().ownerUid||''}
  else{const s=await db.collection('leads').doc(data.enquiryId).get();if(!s.exists)throw fail(404,'Not found');ownerUid=s.data().ownerUid||''}
  if(!canCreateThread(a.role,a.uid,{ownerUid}))throw fail(403,'Not permitted');
  const now=new Date().toISOString();
  const threadRef=db.collection('threads').doc(),msgRef=db.collection('threadMessages').doc();
  await db.runTransaction(async tx=>{
    tx.set(threadRef,{ownerUid,projectId:data.projectId||'',enquiryId:data.enquiryId||'',subject:data.subject,lastActivityAt:now,unreadStaff:staff(a.role)?0:1,unreadClient:staff(a.role)?1:0,createdAt:now,updatedAt:now});
    tx.set(msgRef,{threadId:threadRef.id,authorUid:a.uid,authorRole:a.role,body:data.body,createdAt:now});
    tx.set(db.collection('audit').doc(),{action:'create',kind:'threads',recordId:threadRef.id,actorUid:a.uid,at:now});
  });
  res.status(201).json({id:threadRef.id,ownerUid,projectId:data.projectId||'',enquiryId:data.enquiryId||'',subject:data.subject,lastActivityAt:now,unreadStaff:staff(a.role)?0:1,unreadClient:staff(a.role)?1:0,createdAt:now,updatedAt:now});
}));
app.get('/v1/threads/:id/messages',wrap(async(req,res)=>{
  const a=req.actor,{db}=firebase();
  const t=await db.collection('threads').doc(req.params.id).get();
  if(!t.exists||!threadVisible(a.role,a.uid,t.data()))throw fail(404,'Not found');
  const snap=await db.collection('threadMessages').where('threadId','==',req.params.id).orderBy('createdAt','asc').limit(200).get();
  res.json({thread:{id:t.id,...t.data()},items:snap.docs.map(d=>({id:d.id,...d.data()}))});
}));
app.post('/v1/threads/:id/messages',wrap(async(req,res)=>{
  const a=req.actor,body=z.object({body:z.string().trim().min(1).max(2000)}).strict().parse(req.body).body;
  const {db}=firebase(),ref=db.collection('threads').doc(req.params.id);
  const now=new Date().toISOString();
  const result=await db.runTransaction(async tx=>{
    const t=await tx.get(ref);
    if(!t.exists||!canPostInThread(a.role,a.uid,t.data()))throw fail(404,'Not found');
    const thread=t.data(),msgRef=db.collection('threadMessages').doc();
    tx.set(msgRef,{threadId:ref.id,authorUid:a.uid,authorRole:a.role,body,createdAt:now});
    tx.update(ref,{lastActivityAt:now,updatedAt:now,unreadStaff:staff(a.role)?thread.unreadStaff:(thread.unreadStaff||0)+1,unreadClient:staff(a.role)?(thread.unreadClient||0)+1:thread.unreadClient});
    if(staff(a.role)&&thread.ownerUid){
      const n=db.collection('notifications').doc();
      tx.set(n,notificationFor('message_answered',ref.id,'New reply: '+thread.subject,thread.ownerUid,now));
    }
    return {id:msgRef.id,threadId:ref.id,authorUid:a.uid,authorRole:a.role,body,createdAt:now};
  });
  res.status(201).json(result);
}));
app.post('/v1/threads/:id/read',wrap(async(req,res)=>{
  const a=req.actor,{db}=firebase(),ref=db.collection('threads').doc(req.params.id);
  const t=await ref.get();
  if(!t.exists||!threadVisible(a.role,a.uid,t.data()))throw fail(404,'Not found');
  await ref.update(staff(a.role)?{unreadStaff:0}:{unreadClient:0});
  res.json({read:true});
}));

// Milestones (F6): subcollection of a project. Staff write; owner reads via project.
const milestoneSchema=z.object({title:z.string().trim().min(2).max(120),dueDate:z.string().regex(/^(|\d{4}-\d{2}-\d{2})$/).optional()}).strict();
app.get('/v1/projects/:id/milestones',wrap(async(req,res)=>{
  const a=req.actor,{db}=firebase();
  const p=await db.collection('projects').doc(req.params.id).get();
  if(!p.exists||!canRead(a.role,a.uid,p.data()))throw fail(404,'Not found');
  const snap=await db.collection('projects').doc(req.params.id).collection('milestones').orderBy('dueDate','asc').limit(100).get();
  res.json({items:snap.docs.map(d=>({id:d.id,...d.data()}))});
}));
app.post('/v1/projects/:id/milestones',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const data=milestoneSchema.parse(req.body),{db}=firebase();
  const p=await db.collection('projects').doc(req.params.id).get();
  if(!p.exists)throw fail(404,'Not found');
  const now=new Date().toISOString();
  const ref=await db.collection('projects').doc(req.params.id).collection('milestones').add({title:data.title,dueDate:data.dueDate||'',status:'todo',createdAt:now,updatedAt:now});
  if(p.data().ownerUid){
    await db.collection('notifications').add(notificationFor('milestone_moved',req.params.id,'New milestone: '+data.title,p.data().ownerUid,now));
  }
  res.status(201).json({id:ref.id,title:data.title,dueDate:data.dueDate||'',status:'todo',createdAt:now,updatedAt:now});
}));
app.patch('/v1/projects/:id/milestones/:mid',wrap(async(req,res)=>{
  const a=req.actor;if(!staff(a.role))throw fail(403,'Not permitted');
  const data=z.object({title:z.string().trim().min(2).max(120).optional(),dueDate:z.string().regex(/^(|\d{4}-\d{2}-\d{2})$/).optional(),status:z.string().max(32).optional()}).strict().parse(req.body);
  const {db}=firebase(),pref=db.collection('projects').doc(req.params.id),mref=pref.collection('milestones').doc(req.params.mid);
  const [p,m]=await Promise.all([pref.get(),mref.get()]);
  if(!p.exists||!m.exists)throw fail(404,'Not found');
  if(data.status&&!canTransitionMilestone(a.role,data.status,m.data().status))throw fail(409,'Transition not allowed');
  const now=new Date().toISOString();
  await mref.update({...data,updatedAt:now});
  if(data.status&&data.status!==m.data().status&&p.data().ownerUid){
    await db.collection('notifications').add(notificationFor('milestone_moved',req.params.id,'Milestone updated: '+m.data().title,p.data().ownerUid,now));
  }
  res.json({id:mref.id,...m.data(),...data,updatedAt:now});
}));

// Notifications (F10): server-created only; the client reads and marks read.
app.get('/v1/notifications',wrap(async(req,res)=>{
  const a=req.actor,{db}=firebase();
  const snap=await db.collection('notifications').where('ownerUid','==',a.uid).orderBy('createdAt','desc').limit(50).get();
  res.json({items:snap.docs.map(d=>({id:d.id,...d.data()}))});
}));
app.patch('/v1/notifications/:id/read',wrap(async(req,res)=>{
  const a=req.actor,{db}=firebase(),ref=db.collection('notifications').doc(req.params.id);
  const snap=await ref.get();
  if(!snap.exists||snap.data().ownerUid!==a.uid)throw fail(404,'Not found');
  await ref.update({read:true});
  res.json({read:true});
}));

// --- Existing generic record routes (unchanged behaviour, plus pagination + lines) ---
const createSchema=z.object({title:z.string().trim().min(2).max(120),description:z.string().trim().max(5000).optional(),ownerUid:z.string().max(128).regex(/^[A-Za-z0-9_-]*$/).optional(),visible:z.boolean().optional(),amountMinor:z.number().int().min(0).max(1000000000).optional(),dueDate:z.string().regex(/^(|\d{4}-\d{2}-\d{2})$/).optional(),lines:z.array(z.object({description:z.string().trim().min(1).max(200),quantity:z.number().int(),unitMinor:z.number().int()}).strict()).max(50).optional()}).strict();
function kindOf(req){const k=req.params.kind;if(!kinds.includes(k))throw fail(404,'Unknown collection');return k}
function decodeCursor(raw){try{const [c,i]=JSON.parse(Buffer.from(String(raw),'base64url').toString('utf8'));if(typeof c!=='string'||typeof i!=='string')return null;return [c,i]}catch{return null}}
app.get('/v1/:kind',wrap(async(req,res)=>{const k=kindOf(req),{db}=firebase(),a=req.actor;const limit=Math.min(Math.max(parseInt(String(req.query.limit||'50'),10)||50,1),200);let q=db.collection(k);if(!staff(a.role))q=q.where('ownerUid','==',a.uid);q=q.orderBy('createdAt','desc');const cursor=decodeCursor(req.query.cursor||'');if(cursor)q=q.startAfter(cursor[0],cursor[1]);const snap=await q.limit(limit+1).get();let rows=snap.docs.map(d=>({id:d.id,...d.data()}));const hasMore=rows.length>limit;rows=rows.slice(0,limit).filter(r=>canRead(a.role,a.uid,r));rows.sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));const nextCursor=hasMore?Buffer.from(JSON.stringify([rows[rows.length-1]?.createdAt||'',rows[rows.length-1]?.id||'']),'utf8').toString('base64url'):null;res.json({items:rows,truncated:hasMore,nextCursor})}));
app.post('/v1/:kind',wrap(async(req,res)=>{const k=kindOf(req),a=req.actor;if(!canCreate(a.role,k))throw fail(403,'Not permitted');const data=createSchema.parse(req.body),{db,auth}=firebase();if(staff(a.role)&&data.ownerUid){try{await auth.getUser(data.ownerUid)}catch{throw fail(400,'Unknown customer account')}}if(!staff(a.role)&&(data.ownerUid!==undefined||data.visible!==undefined||data.amountMinor!==undefined||data.lines!==undefined))throw fail(400,'Unexpected fields');let lines,total;if(data.lines){if(!['quotes','invoices'].includes(k))throw fail(400,'Line items are only for quotes and invoices');total=lineItemTotal(data.lines);lines=normalizeLines(data.lines)}const ref=db.collection(k).doc(),log=db.collection('audit').doc();const now=new Date().toISOString(),record=makeRecord(k,data,a,now);if(lines){record.lines=lines;record.amountMinor=total}await db.runTransaction(async tx=>{if(!staff(a.role)){const day=now.slice(0,10),limit=db.collection('limits').doc(a.uid+'_'+day),s=await tx.get(limit),count=s.exists?s.data().count:0;if(count>=10)throw fail(429,'Daily submission limit reached');tx.set(limit,{count:count+1,day})}tx.set(ref,record);tx.set(log,{action:'create',kind:k,recordId:ref.id,actorUid:a.uid,at:now})});res.status(201).json({id:ref.id,...record})}));
app.patch('/v1/:kind/:id/status',wrap(async(req,res)=>{const k=kindOf(req),a=req.actor,id=z.string().regex(/^[A-Za-z0-9_-]{1,128}$/).parse(req.params.id),next=z.object({status:z.string().max(32)}).strict().parse(req.body).status,{db}=firebase(),ref=db.collection(k).doc(id);const updated=await db.runTransaction(async tx=>{const doc=await tx.get(ref);if(!doc.exists||!canRead(a.role,a.uid,doc.data()))throw fail(404,'Not found');const row=doc.data();if(!canTransition(a.role,a.uid,k,row,next))throw fail(409,'Transition not allowed');const now=new Date().toISOString();tx.update(ref,{status:next,updatedAt:now});tx.set(db.collection('audit').doc(),{action:'status',kind:k,recordId:id,actorUid:a.uid,from:row.status,to:next,at:now});if(row.ownerUid&&!(a.role==='client'&&row.ownerUid===a.uid)){const kind=k==='quotes'&&next==='sent'?'quote_sent':k==='invoices'&&next==='issued'?'invoice_issued':k==='leads'?'lead_status':null;if(kind)tx.set(db.collection('notifications').doc(),notificationFor(kind,id,(k==='quotes'?'Quote sent: ':k==='invoices'?'Invoice issued: ':'Your request updated: ')+row.title,row.ownerUid,now))}return {id,...row,status:next,updatedAt:now}});res.json(updated)}));
app.use((_,res)=>res.status(404).json({error:'Not found'}));app.use((err,req,res,next)=>{if(res.headersSent)return next(err);const status=err instanceof z.ZodError?400:typeof err.code==='number'&&err.code>=400&&err.code<500?err.code:500;if(status===500)console.error('API error',err.name);res.status(status).json({error:status===500?'Service temporarily unavailable':status===400?'Check the submitted fields':err.message})});export default app;
