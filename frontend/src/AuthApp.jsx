import { useContext, useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { MessagesSquare, ArrowRight, Bot, CheckCircle2, FileText, Headphones, Paperclip, Send, ShieldCheck } from 'lucide-react';
import App from './App.jsx';
import { api, setAccessToken } from './api.js';
import { AuthContext } from './auth.js';
import { API_BASE } from './api.js';
import { clientMessageId, createCustomerRealtime } from './realtime.js';
import './orders.css';
import PricingPage from './PricingPage.jsx';
import PlatformWorkspace from './PlatformWorkspace.jsx';

function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    api('/api/auth/refresh', { method: 'POST' }).then(data => {
      setAccessToken(data.accessToken); setUser(data.user);
    }).catch(() => setAccessToken(null)).finally(() => setReady(true));
    const expired = () => { setAccessToken(null); setUser(null); };
    window.addEventListener('supportiq:session-expired', expired);
    return () => window.removeEventListener('supportiq:session-expired', expired);
  }, []);
  async function signIn(email, password) {
    const data = await api('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
    setAccessToken(data.accessToken); setUser(data.user); return data.user;
  }
  async function register(company) {
    const data = await api('/api/auth/register-company', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(company) });
    setAccessToken(data.accessToken); setUser(data.user); return data.user;
  }
  async function acceptInvitation(invitation) {
    const data = await api('/api/invitations/accept', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(invitation) });
    setAccessToken(data.accessToken); setUser(data.user); return data.user;
  }
  async function signOut() {
    try { await api('/api/auth/logout', { method: 'POST' }); } finally {
      setAccessToken(null); setUser(null);
      for (const key of Object.keys(sessionStorage)) if (key.startsWith('supportiq-')) sessionStorage.removeItem(key);
    }
  }
  return <AuthContext.Provider value={{ user, ready, signIn, register, acceptInvitation, signOut }}>{children}</AuthContext.Provider>;
}

function Logo() {
  return <Link className="sq-logo" to="/"><MessagesSquare size={26}/>SupportIQ</Link>;
}

function Landing() {
  return <div className="sq-home">
    <nav><Logo/><Link to="/pricing">Plans</Link><Link to="/login">Sign in</Link></nav>
    <section>
      <div>
        <h1>Helpful answers.<br/><span>One inbox.</span></h1>
        <p>Answer questions from your company documents. When a customer needs a person, your team can pick up the same conversation.</p>
        <div className="sq-actions">
          <Link to="/register">Create workspace <ArrowRight size={18}/></Link>
          <Link to="/chat/shopsmart">Try demo chat</Link>
        </div>
      </div>
      <figure>
        <figcaption><MessagesSquare size={21}/> ShopSmart support <small>Example</small></figcaption>
        <div className="sq-sample">
          <p>Can I return a jacket?</p>
          <div><Bot size={18}/> SupportIQ</div>
          <p>Yes, you can return unworn items within 30 days. Keep the tags attached.<small><FileText size={14}/> Return policy</small></p>
          <p>Can someone help me?</p>
          <div><Headphones size={18}/> Maya · Support agent</div>
          <p>Of course! Do you have your order number handy?</p>
        </div>
      </figure>
    </section>
  </div>;
}

function Login() {
  const { signIn } = useContext(AuthContext); const nav = useNavigate();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try { const user = await signIn(email, password); nav(user.role==='SUPER_ADMIN'?'/platform':'/app', { replace: true }); } catch (x) { setError(x.message); } finally { setBusy(false); } }
  return <AuthLayout title="Welcome back" description="Sign in to your company support workspace"><form onSubmit={submit}><Field label="Business email"><input autoComplete="username" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></Field><Field label="Password"><input autoComplete="current-password" type="password" required value={password} onChange={e => setPassword(e.target.value)} /></Field>{error && <FormError>{error}</FormError>}<button className="auth-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></button><Link className="forgot-link" to="/forgot-password">Forgot password?</Link></form><p className="auth-footnote">New to SupportIQ? <Link to="/register">Create a workspace</Link> · <Link to="/pricing">Compare plans</Link></p></AuthLayout>;
}

function Register() {
  const { register } = useContext(AuthContext); const nav = useNavigate(); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ companyName: '', businessEmail: '', fullName: '', password: '', confirmPassword: '', phone: '', website: '' });
  const set = key => e => setForm(v => ({ ...v, [key]: e.target.value }));
  async function submit(e) { e.preventDefault(); setError(''); if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; } setBusy(true); try { await register(form); nav('/onboarding', { replace: true }); } catch (x) { setError(x.message); } finally { setBusy(false); } }
  return <AuthLayout title="Create workspace" description="You’ll be the first administrator."><form onSubmit={submit} className="auth-form-grid"><Field label="Company name"><input required maxLength="160" autoComplete="organization" value={form.companyName} onChange={set('companyName')} /></Field><Field label="Business email"><input required type="email" autoComplete="email" value={form.businessEmail} onChange={set('businessEmail')} /></Field><Field label="Administrator name"><input required maxLength="160" autoComplete="name" value={form.fullName} onChange={set('fullName')} /></Field><Field label="Password (12 characters minimum)"><input required minLength="12" maxLength="100" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></Field><Field label="Confirm password"><input required minLength="12" maxLength="100" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} /></Field><details className="sq-optional"><summary>Phone and website (optional)</summary><Field label="Phone (optional)"><input autoComplete="tel" value={form.phone} onChange={set('phone')} /></Field><Field label="Company website (optional)"><input type="url" placeholder="https://example.com" value={form.website} onChange={set('website')} /></Field></details>{error && <FormError>{error}</FormError>}<button className="auth-submit" disabled={busy}>{busy ? 'Creating workspace…' : 'Create workspace'} <ArrowRight size={17} /></button></form><p className="auth-footnote">Already have an account? <Link to="/login">Sign in</Link></p></AuthLayout>;
}

function ForgotPassword() {
  const [email, setEmail] = useState(''); const [link, setLink] = useState(''); const [sent, setSent] = useState(false); const [error, setError] = useState('');
  async function submit(e) { e.preventDefault(); setError(''); try { const data = await api('/api/auth/forgot-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }); setSent(true); setLink(data.localResetUrl || ''); } catch (x) { setError(x.message); } }
  return <AuthLayout title="Reset your password" description="Enter your account email and we’ll prepare a secure reset link."><form onSubmit={submit}><Field label="Business email"><input required type="email" value={email} onChange={e => setEmail(e.target.value)} /></Field>{error && <FormError>{error}</FormError>}{sent && <div className="form-success">If an active account matches, a reset link is ready.{link && <a href={link}>Open local reset link</a>}</div>}<button className="auth-submit">Send reset link <ArrowRight size={17} /></button></form><p className="auth-footnote"><Link to="/login">Back to sign in</Link></p></AuthLayout>;
}

function ResetPassword() {
  const [params] = useSearchParams(); const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState(''); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  async function submit(e) { e.preventDefault(); setError(''); if (password !== confirm) { setError('Passwords do not match.'); return; } try { const data = await api('/api/auth/reset-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: params.get('token'), newPassword: password, confirmPassword: confirm }) }); setMessage(data.message); } catch (x) { setError(x.message); } }
  return <AuthLayout title="Choose a new password" description="Use at least 12 characters for your new password."><form onSubmit={submit}><Field label="New password"><input required minLength="12" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} /></Field><Field label="Confirm password"><input required minLength="12" type="password" autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} /></Field>{error && <FormError>{error}</FormError>}{message && <div className="form-success">{message} <Link to="/login">Sign in</Link></div>}<button className="auth-submit">Update password <ArrowRight size={17} /></button></form></AuthLayout>;
}

function AcceptInvitation() {
  const [params] = useSearchParams(); const { acceptInvitation } = useContext(AuthContext); const nav = useNavigate(); const token = params.get('token');
  const [invite, setInvite] = useState(null); const [form, setForm] = useState({ fullName: '', password: '', confirmPassword: '' }); const [error, setError] = useState('');
  useEffect(() => { if (token) api(`/api/invitations/validate?token=${encodeURIComponent(token)}`, { publicRequest: true }).then(setInvite).catch(e => setError(e.message)); else setError('Invitation token is missing.'); }, [token]);
  const set = key => e => setForm(v => ({ ...v, [key]: e.target.value }));
  async function submit(e) { e.preventDefault(); if (form.password !== form.confirmPassword) { setError('Passwords do not match.'); return; } setError(''); try { await acceptInvitation({ token, fullName: form.fullName, password: form.password }); nav('/app', { replace: true }); } catch (x) { setError(x.message); } }
  return <AuthLayout title="Join your support team" description={invite ? `Invitation for ${invite.email} at ${invite.companyName}.` : 'Checking your invitation link…'}><form onSubmit={submit}><Field label="Your name"><input required maxLength="160" value={form.fullName} onChange={set('fullName')} /></Field><Field label="Create password"><input required minLength="12" type="password" autoComplete="new-password" value={form.password} onChange={set('password')} /></Field><Field label="Confirm password"><input required minLength="12" type="password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} /></Field>{error && <FormError>{error}</FormError>}<button className="auth-submit" disabled={!invite}>Accept invitation <ArrowRight size={17} /></button></form></AuthLayout>;
}

function Onboarding() {
  const { user } = useContext(AuthContext); const [profile, setProfile] = useState(null); const [setup, setSetup] = useState({ docs: 0, members: 1, widget: false }); const [error, setError] = useState('');
  useEffect(() => { Promise.all([api('/api/company/profile'), api('/api/v1/knowledge'), api('/api/users'), api('/api/company/settings')]).then(([company, docs, members, preferences]) => { setProfile(company); const widget = preferences.settings?.widget || {}; setSetup({ docs: docs.length, members: members.length, widget: Boolean(widget.name || widget.logoUrl) }); }).catch(e => setError(e.message)); }, []);
  const tasks = [{ label: 'Upload approved policies', complete: setup.docs > 0, to: '/app?tab=knowledge', detail: `${setup.docs} knowledge ${setup.docs === 1 ? 'document' : 'documents'}` }, { label: 'Invite your support agents', complete: setup.members > 1, to: '/app?tab=team', detail: `${Math.max(0, setup.members - 1)} teammates invited` }, { label: 'Customize and install your chat', complete: setup.widget, to: '/app?tab=settings', detail: 'Widget identity, colors, and website snippet' }];
  return <div className="onboarding-page"><header><Link className="auth-logo" to="/app"><span><Bot size={22} /></span>Support<b>IQ</b></Link><Link to="/app">Open workspace</Link></header><section className="onboarding-card onboarding-guide"><h1>Your workspace is ready, {user?.fullName?.split(' ')[0]}.</h1>
    <p>Set up support in three steps. You can finish later.</p>
    {profile && <Link to={`/chat/${profile.slug}`} target="_blank">Preview your chat page ↗</Link>}
    <div className="onboarding-tasks">{tasks.map((task, i) => <Link className="onboarding-task" to={task.to} key={task.label}><i className={task.complete ? 'complete' : ''}>{task.complete ? <CheckCircle2 size={17} /> : i + 1}</i><span><b>{task.label}</b><small>{task.detail}</small></span><ArrowRight size={17} /></Link>)}</div>{error && <FormError>{error}</FormError>}<Link className="auth-submit onboarding-continue" to="/app">Go to your workspace <ArrowRight size={17} /></Link></section></div>;
}

function PublicChat() {
  const { slug = '' } = useParams();
  const [company, setCompany] = useState(null); const [error, setError] = useState(''); const [messages, setMessages] = useState([]); const [conversationId, setConversationId] = useState(() => sessionStorage.getItem(`supportiq-conversation:${slug}`)); const [text, setText] = useState(''); const [busy, setBusy] = useState(false); const [network, setNetwork] = useState('connecting'); const [typing, setTyping] = useState(false); const [rating, setRating] = useState(0); const [feedbackSent, setFeedbackSent] = useState(false);
  const clientRef = useRef(null); const bottomRef = useRef(null);
  const token = conversationId ? sessionStorage.getItem(`supportiq-chat-token:${conversationId}`) : null;
  const url = `/api/public/widget/${encodeURIComponent(company?.publicId || '')}`;
  const customerRequest = async (path, options = {}) => { const headers = new Headers(options.headers || {}); if (token) headers.set('X-Conversation-Token', token); const response = await fetch(`${API_BASE}${path}`, { ...options, headers, credentials: 'omit' }); const data = await response.json().catch(() => ({})); if (!response.ok) throw new Error(data.message || data.error || 'Unable to reach company support.'); return data; };
  const loadMessages = async () => { if (!company?.publicId || !conversationId || !token) return; try { const rows = await customerRequest(`${url}/conversations/${conversationId}/messages`); setMessages(rows); } catch (e) { setError(e.message); } };
  useEffect(() => { let live = true; api(`/api/public/companies/${encodeURIComponent(slug)}`, { publicRequest: true }).then(data => { if (live) setCompany(data); }).catch(e => setError(e.message)); return () => { live = false; }; }, [slug]);
  useEffect(() => { if (!company?.publicId || !conversationId || !token) return undefined; let poll; loadMessages(); const client = createCustomerRealtime(company.publicId, conversationId, token, (connected) => { connected.subscribe(`/topic/conversations/${conversationId}`, frame => { try { const event = JSON.parse(frame.body); if (event.type === 'MESSAGE_SNAPSHOT') setMessages(event.messages || []); else if (event.type === 'MESSAGE') setMessages(rows => rows.some(m => m.id === event.message?.id) ? rows : [...rows, event.message]); else if (event.type === 'TYPING' && event.senderType === 'AGENT') setTyping(Boolean(event.active)); else if (event.type === 'TICKET_STATUS' && event.status === 'RESOLVED') loadMessages(); } catch { /* ignore malformed events */ } }); connected.publish({ destination: `/app/customer/conversations/${conversationId}/read`, body: '{}' }); }, setNetwork); clientRef.current = client; poll = setInterval(() => { if (!client.connected) loadMessages(); }, 8000); return () => { clearInterval(poll); clientRef.current = null; client.deactivate(); }; }, [company?.publicId, conversationId]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, typing]);
  async function send(message = text) {
    if (!company?.publicId) return;
    const clean = message.trim(); if (!clean || busy) return; setText(''); setError('');
    if (conversationId && clientRef.current?.connected) { const pending = { id: clientMessageId(), sender_type: 'CUSTOMER', content: clean, created_at: new Date().toISOString(), delivery_status: 'SENT' }; setMessages(rows => [...rows, pending]); clientRef.current.publish({ destination: `/app/customer/conversations/${conversationId}/send`, body: JSON.stringify({ message: clean, clientMessageId: pending.id }) }); return; }
    if (conversationId) { setText(clean); setError('Connection interrupted. Your message was not sent. Reconnecting…'); return; }
    setBusy(true); try { const data = await customerRequest(`${url}/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: clean, conversationId: conversationId || undefined, orderAccessToken: sessionStorage.getItem(`supportiq-order-token:${slug}`) || undefined }) }); if (data.conversationId) { setConversationId(data.conversationId); sessionStorage.setItem(`supportiq-conversation:${slug}`, data.conversationId); } if (data.chatAccessToken) sessionStorage.setItem(`supportiq-chat-token:${data.conversationId}`, data.chatAccessToken); setMessages(rows => [...rows, { sender_type: 'CUSTOMER', content: clean, created_at: new Date().toISOString() }, { sender_type: 'AI', content: data.answer, sources: data.sources, source_refs: data.sourceReferences, escalated: data.escalated, created_at: new Date().toISOString() }]); } catch (e) { setText(clean); setError(e.message); } finally { setBusy(false); }
  }
  async function upload(event) { const file = event.target.files?.[0]; if (!file || !conversationId) return; const data = new FormData(); data.append('file', file); try { await customerRequest(`${url}/conversations/${conversationId}/attachments`, { method: 'POST', body: data }); await loadMessages(); } catch (e) { setError(e.message); } finally { event.target.value = ''; } }
  async function download(file) { try { const response = await fetch(`${API_BASE}${url}/attachments/${file.attachment_id}`, { headers: { 'X-Conversation-Token': token }, credentials: 'omit' }); if (!response.ok) throw new Error('Could not download attachment.'); const blobUrl = URL.createObjectURL(await response.blob()); const link = document.createElement('a'); link.href = blobUrl; link.download = file.attachment_name || 'attachment'; link.click(); URL.revokeObjectURL(blobUrl); } catch (e) { setError(e.message); } }
  async function submitFeedback() { if (!rating || feedbackSent) return; try { await customerRequest(`${url}/conversations/${conversationId}/feedback`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating }) }); setFeedbackSent(true); } catch (e) { setError(e.message); } }
  const resolved = messages.some(m => ['RESOLVED','CLOSED'].includes(m.conversation_status));
  return <div className="public-chat-page" style={{ '--widget-primary': company?.primaryColor || '#6859cf' }}><header><Link className="sq-logo" to="/"><MessagesSquare size={24}/>SupportIQ</Link><Link className="public-order-link" to={`/orders/${slug}`}>Track an order</Link></header><section className="public-chat-card"><div className="public-chat-header"><i>{company?.logoUrl ? <img src={company.logoUrl} alt="" /> : <Bot />}</i><div><b>{company?.widgetName || company?.name || 'Company support'}</b><small>{network === 'connected' ? 'Live support · Connected' : network === 'offline' || network === 'reconnecting' ? 'Reconnecting… messages are saved here' : 'AI assistant · Human help available'}</small></div><ShieldCheck /></div><div className="public-chat-messages">
    {!company && !error && <p role="status">Connecting to support…</p>}
    {company && !conversationId && !messages.length && !busy && <div className="sq-welcome">
      <h2>{company.welcomeMessage || 'How can we help?'}</h2>
      <p>Type your question or choose a topic.</p>
      {['What is your return policy?', 'How long does shipping take?', 'Talk to an agent'].map(question =>
        <button key={question} onClick={() => send(question)}>{question} <ArrowRight size={15}/></button>)}
    </div>}
    {error && <FormError>{error}</FormError>}{messages.map((m, i) => <div className={'public-message ' + (m.sender_type === 'CUSTOMER' ? 'customer' : '')} key={m.id || i}><div>{m.content}</div><small>{m.sender_type === 'AI' ? 'SupportIQ AI' : m.sender_type === 'AGENT' ? 'Human support agent' : 'You'} · {m.created_at ? new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}{m.sender_type === 'CUSTOMER' && m.delivery_status ? ` · ${m.delivery_status.toLowerCase()}` : ''}</small>{m.attachment_id && <button onClick={() => download(m)}><FileText size={14} /> {m.attachment_name}</button>}{m.sources?.length > 0 && <small>Source: {m.sources.join(', ')}</small>}{(m.source_refs||m.sourceReferences)?.length > 0 && <small>Source details: {(m.source_refs||m.sourceReferences).map(r => `${r.documentName || r.document_name}${r.pageNumber || r.page_number ? ` · p. ${r.pageNumber || r.page_number}` : ''}${r.section ? ` · ${r.section}` : ''}`).join(' · ')}</small>}{m.escalated && <small className="public-handoff">A support agent will join this conversation.</small>}</div>)}{typing && <div className="public-message">A support agent is typing…</div>}{busy && <div className="public-message">SupportIQ is thinking…</div>}<div ref={bottomRef}/></div>{resolved && <div className="customer-feedback">{feedbackSent ? 'Thanks for your feedback.' : <><span>How was your support experience?</span>{[1,2,3,4,5].map(value => <button key={value} aria-label={`${value} stars`} onClick={() => setRating(value)} className={rating >= value ? 'chosen' : ''}>★</button>)}<button onClick={submitFeedback} disabled={!rating}>Send</button></>}</div>}<form className="public-chat-compose" onSubmit={e => { e.preventDefault(); send(); }}><label className="attach-button" title="Attach a file"><Paperclip size={16}/><input type="file" accept=".png,.jpg,.jpeg,.pdf,.txt" onChange={upload} disabled={!conversationId}/></label><input disabled={busy} value={text} onChange={e => { setText(e.target.value); if (conversationId && clientRef.current?.connected) clientRef.current.publish({ destination: `/app/customer/conversations/${conversationId}/typing`, body: JSON.stringify({ active: Boolean(e.target.value) }) }); }}  placeholder="Write your message…" aria-label="Write your message" /><button disabled={!company?.publicId || busy || !text.trim()}><Send size={16}/> Send</button></form></section><p className="public-chat-safe"><ShieldCheck size={14} /> Your conversation is private to this company.</p></div>;
}

function PublicOrders() {
  const { slug='' }=useParams(); const [company,setCompany]=useState(null); const [form,setForm]=useState({orderNumber:'',email:'',postalCode:''}); const [order,setOrder]=useState(null); const [history,setHistory]=useState([]); const [refunds,setRefunds]=useState([]); const [events,setEvents]=useState({}); const [error,setError]=useState(''); const [busy,setBusy]=useState(false); const [refundForm,setRefundForm]=useState({amount:'',reason:'',condition:'UNUSED',category:'GENERAL'}); const [requested,setRequested]=useState(false);
  const tokenKey=`supportiq-order-token:${slug}`; const token=sessionStorage.getItem(tokenKey); const base='/api/public/orders';
  async function request(path,options={}){const headers=new Headers(options.headers||{});if(token)headers.set('X-Order-Access-Token',token);const response=await fetch(`${API_BASE}${path}`,{...options,headers,credentials:'omit'});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.message||data.error||'Unable to verify order.');return data;}
  async function refresh(accessToken){const authToken=accessToken||sessionStorage.getItem(tokenKey);if(!authToken)return;const headers={'X-Order-Access-Token':authToken};const fetchOne=async path=>{const r=await fetch(`${API_BASE}${path}`,{headers,credentials:'omit'});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.message||'Your order access expired. Verify again.');return d;};try{const [o,h,rs]=await Promise.all([fetchOne(`${base}/current`),fetchOne(`${base}/current/history`),fetchOne(`${base}/current/refunds`)]);setOrder(o);setHistory(h);setRefunds(rs);setRefundForm(f=>({...f,amount:f.amount||o.total_amount}));}catch(e){sessionStorage.removeItem(tokenKey);setOrder(null);setError(e.message);}}
  useEffect(()=>{let live=true;api(`/api/public/companies/${encodeURIComponent(slug)}`,{publicRequest:true}).then(c=>{if(live)setCompany(c);}).catch(e=>setError(e.message));return()=>{live=false}},[slug]);
  useEffect(()=>{if(company?.publicId&&sessionStorage.getItem(tokenKey))refresh();},[company?.publicId]);
  async function verify(e){e.preventDefault();setBusy(true);setError('');try{const d=await api(`${base}/verify`,{method:'POST',publicRequest:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({publicCompanyId:company.publicId,orderNumber:form.orderNumber,email:form.email,postalCode:form.postalCode})});sessionStorage.setItem(tokenKey,d.accessToken);setError('');await refresh(d.accessToken);}catch(x){setError(x.message);}finally{setBusy(false);}}
  async function submitRefund(e){e.preventDefault();setBusy(true);setError('');try{await request(`${base}/current/refunds`,{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify(refundForm)});setRequested(true);await refresh();}catch(x){setError(x.message);}finally{setBusy(false);}}
  async function loadEvents(id){try{const rows=await request(`${base}/current/refunds/${id}/history`);setEvents(v=>({...v,[id]:rows}));}catch(x){setError(x.message);}}
  function reset(){sessionStorage.removeItem(tokenKey);setOrder(null);setHistory([]);setRefunds([]);setRequested(false);}
  const currency=(value,cur='INR')=>new Intl.NumberFormat(undefined,{style:'currency',currency:cur}).format(Number(value||0));
  return <div className="order-lookup-page"><header><Link className="auth-logo" to={`/chat/${slug}`}><span><Bot size={22}/></span>{company?.name||'Company'} <b>Support</b></Link><span>PRIVATE ORDER LOOKUP</span></header><main className="order-lookup-main"><section className="order-lookup-card"><p className="eyebrow">SECURE CUSTOMER PORTAL</p><h1>Track your order</h1><p>Verify your order number, email address, and delivery postal code. Your private access expires after 20 minutes.</p>{error&&<FormError>{error}</FormError>}{!order?<form className="order-verify-form" onSubmit={verify}><label>Order number<input required maxLength="64" value={form.orderNumber} onChange={e=>setForm({...form,orderNumber:e.target.value})} placeholder="For example, SS-10021" autoComplete="off"/></label><label>Email used for the order<input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} autoComplete="email"/></label><label>Delivery postal code<input required minLength="3" maxLength="16" value={form.postalCode} onChange={e=>setForm({...form,postalCode:e.target.value})} autoComplete="postal-code"/></label><button className="auth-submit" disabled={busy}>{busy?'Checking…':'Verify order'}</button></form>:<><div className="verified-order"><div><small>ORDER</small><h2>{order.order_number}{order.is_demo&&<span className="demo-pill">DEMO</span>}</h2></div><button className="order-switch" onClick={reset}>Track another order</button><div className="order-status-grid"><p>Fulfillment<strong>{String(order.fulfillment_status).replaceAll('_',' ')}</strong></p><p>Payment<strong>{String(order.payment_status).replaceAll('_',' ')}</strong></p><p>Total<strong>{currency(order.total_amount,order.currency)}</strong></p><p>Placed<strong>{new Date(order.ordered_at).toLocaleString()}</strong></p><p>Tracking<strong>{order.tracking_number||'Not available'}</strong></p>{order.delivered_at&&<p>Delivered<strong>{new Date(order.delivered_at).toLocaleString()}</strong></p>}</div><h3>Your order history</h3><div className="customer-order-history">{history.map(h=><div key={h.id}><b>{h.order_number}</b><span>{h.fulfillment_status.replaceAll('_',' ')}</span><strong>{currency(h.total_amount,h.currency)}</strong><small>{new Date(h.ordered_at).toLocaleDateString()}</small></div>)}</div><h3>Refunds</h3>{refunds.length?refunds.map(r=><article key={r.id} className="customer-refund"><div><b>{r.status.replaceAll('_',' ')}</b><span>{currency(r.approved_amount??r.requested_amount,r.currency)}</span></div><p>{r.reason}</p>{r.provider_reference&&<small>Provider reference: {r.provider_reference}</small>}{r.arn&&<small>ARN: {r.arn}</small>}<small>Last updated {new Date(r.updated_at).toLocaleString()}</small><button className="quiet-button" onClick={()=>loadEvents(r.id)}>View refund timeline</button>{(events[r.id]||[]).map((event,i)=><small key={i}>{event.event_type.replaceAll('_',' ')} · {new Date(event.created_at).toLocaleString()}</small>)}</article>):<p>No refund requests have been recorded for this order.</p>}{!requested&&<form className="refund-request-form" onSubmit={submitRefund}><h3>Request a refund</h3><p>Requests are checked against this company's policy and reviewed by its team. Submission is not approval.</p><label>Amount<input type="number" min="0.01" max={order.total_amount} step="0.01" required value={refundForm.amount} onChange={e=>setRefundForm({...refundForm,amount:e.target.value})}/></label><label>Product condition<select value={refundForm.condition} onChange={e=>setRefundForm({...refundForm,condition:e.target.value})}><option value="UNOPENED">Unopened</option><option value="UNUSED">Unused</option><option value="DAMAGED">Damaged</option><option value="WRONG_ITEM">Wrong item</option><option value="OTHER">Other / unsure</option></select></label><label>Product category<input maxLength="80" value={refundForm.category} onChange={e=>setRefundForm({...refundForm,category:e.target.value})}/></label><label>Reason<textarea required maxLength="1000" rows="3" value={refundForm.reason} onChange={e=>setRefundForm({...refundForm,reason:e.target.value})}/></label><button className="auth-submit" disabled={busy}>Submit refund request</button></form>}{requested&&<div className="form-success">Refund request submitted for review. It has not been approved or sent for payment.</div>}<p className="order-lookup-safe"><ShieldCheck size={14}/> Order details are protected by a short-lived, order-specific access token.</p></div></>}</section><p className="order-lookup-footer"><Link to={`/chat/${slug}`}>Return to customer support</Link></p></main></div>;
}

function PlatformRoute(){const{user,signOut}=useContext(AuthContext);return <PlatformWorkspace user={user} signOut={signOut}/>;}
function Protected({ children, roles }) {
  const { user, ready } = useContext(AuthContext);
  if (!ready) return <div className="session-loading"><div><span className="session-spinner"/><h1>Starting your secure workspace</h1><p>The free service may be waking up. This usually takes a short moment.</p><button onClick={() => window.location.reload()}>Try again</button></div></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={user.role==='SUPER_ADMIN'?'/platform':user.role === 'CUSTOMER' ? '/customer' : '/app'} replace />;
  return children;
}
function Entry() { const { user } = useContext(AuthContext); return user ? <Navigate to={user.role==='SUPER_ADMIN'?'/platform':'/app'} replace /> : <Landing />; }
function PostLogin() { const { user } = useContext(AuthContext); return <Navigate to={user?.role==='SUPER_ADMIN'?'/platform':user?.role === 'CUSTOMER' ? '/customer' : '/app'} replace />; }
function AuthLayout({ title, description, children }) {
  return <div className="sq-auth"><Logo/><section className="auth-form-wrap">
    <h1>{title}</h1><p className="auth-description">{description}</p>{children}
  </section></div>;
}
function Field({ label, children }) { return <label className="auth-field"><span>{label}</span>{children}</label>; }
function FormError({ children }) { return <div className="form-error" role="alert">{children}</div>; }

export default function AuthApp() {
  return <BrowserRouter><SessionProvider><Routes>
    <Route path="/" element={<Entry />} /><Route path="/pricing" element={<PricingPage />} /><Route path="/login" element={<LoginRoute />} /><Route path="/register" element={<RegisterRoute />} />
    <Route path="/forgot-password" element={<ForgotPassword />} /><Route path="/reset-password" element={<ResetPassword />} />
    <Route path="/accept-invitation" element={<AcceptInvitation />} /><Route path="/chat/:slug" element={<PublicChat />} /><Route path="/orders/:slug" element={<PublicOrders />} />
    <Route path="/onboarding" element={<Protected roles={['COMPANY_ADMIN']}><Onboarding /></Protected>} />
    <Route path="/app" element={<Protected roles={['COMPANY_ADMIN','AGENT']}><App /></Protected>} />
    <Route path="/platform" element={<Protected roles={['SUPER_ADMIN']}><PlatformRoute /></Protected>} />
    <Route path="/customer" element={<Protected roles={['CUSTOMER']}><CustomerRedirect /></Protected>} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></SessionProvider></BrowserRouter>;
}
function LoginRoute() { const { user, ready } = useContext(AuthContext); return ready && user ? <PostLogin /> : <Login />; }
function RegisterRoute() { const { user, ready } = useContext(AuthContext); return ready && user ? (user.role === 'COMPANY_ADMIN' ? <Navigate to="/onboarding" replace /> : <PostLogin />) : <Register />; }
function CustomerRedirect() { const { user } = useContext(AuthContext); return <Navigate to={`/chat/${user?.companySlug || ''}`} replace />; }
