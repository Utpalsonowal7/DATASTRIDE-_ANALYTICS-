import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent, ReactNode } from 'react';
import { api, ApiClientError } from './api';
import type { Permission, Role, User, WorkspaceDocument } from './api';

type Session = { user: User };
type View = 'all' | 'mine' | 'shared';
type Notice = { message: string; kind: 'success' | 'error' };

const demoAccounts = [
  { name: 'Alice', role: 'Admin' as Role, email: 'alice@example.com', password: 'AliceDemo!2026', initials: 'AL', color: 'mint' },
  { name: 'Bob', role: 'Editor' as Role, email: 'bob@example.com', password: 'BobDemo!2026', initials: 'BO', color: 'blue' },
  { name: 'Charlie', role: 'Editor' as Role, email: 'charlie@example.com', password: 'CharlieDemo!2026', initials: 'CH', color: 'orange' },
  { name: 'David', role: 'Viewer' as Role, email: 'david@example.com', password: 'DavidDemo!2026', initials: 'DA', color: 'violet' },
];

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const shapes: Record<string, ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.4" /><rect x="14" y="3" width="7" height="7" rx="1.4" /><rect x="3" y="14" width="7" height="7" rx="1.4" /><rect x="14" y="14" width="7" height="7" rx="1.4" /></>,
    folder: <><path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h4l2 2h7A2.5 2.5 0 0 1 21 9.5v7a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 16.5z" /><path d="M3 10h18" /></>,
    share: <><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4 4" /></>,
    upload: <><path d="M12 16V4m-4 4 4-4 4 4" /><path d="M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></>,
    download: <><path d="M12 4v12m-4-4 4 4 4-4" /><path d="M5 16v3a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" /></>,
    chevron: <path d="m9 18 6-6-6-6" />,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z" /><path d="m9 12 2 2 4-4" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8m-8 4h8" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    logout: <><path d="M10 17l5-5-5-5m5 5H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>,
    plus: <><path d="M12 5v14m-7-7h14" /></>,
    chevrons: <><path d="m8 9 4-4 4 4M8 15l4 4 4-4" /></>,
    alert: <><path d="M10.3 3.9 2.2 18a2 2 0 0 0 1.7 3h16.2a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4m0 4h.01" /></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name] ?? shapes.file}</svg>;
}


function initials(name: string) {
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function roleClass(role: Role) {
  return role.toLowerCase();
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(value));
}

function idOf(value: string | { _id?: string; id?: string }) {
  return typeof value === 'string' ? value : value.id || value._id || '';
}

function Login({ onLogin }: { onLogin: (email: string, password: string) => Promise<void> }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setPending(true);
    try {
      await onLogin(email.trim(), password);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Sign in failed. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="login-screen">
      <section className="login-story">
        <div className="brand brand-light"><span className="brand-mark"><span /><span /><span /></span><span>datastride</span></div>
        <div className="story-content">
          <div className="overline"><span className="live-dot" /> PRIVATE BY DESIGN</div>
          <h1>Good work<br />deserves a <em>safe</em><br />place to land.</h1>
          <p>One calm, secure space for the documents your team depends on.</p>
        </div>
        <div className="story-footer"><span><Icon name="shield" size={16} /> Protected workspace</span><span>EST. 2026</span></div>
        <div className="story-orbit orbit-one" /><div className="story-orbit orbit-two" /><div className="story-spark">✳</div>
      </section>
      <section className="login-panel">
        <div className="login-mobile-brand brand"><span className="brand-mark"><span /><span /><span /></span><span>datastride</span></div>
        <div className="login-card">
          <div className="login-kicker">WELCOME BACK</div>
          <h2>Sign in to your<br />workspace</h2>
          <p className="login-copy">Use your team account to continue.</p>
          <form onSubmit={submit} className="login-form">
            <label htmlFor="email">Work email</label>
            <div className="input-wrap"><span className="input-prefix">@</span><input id="email" type="email" autoComplete="username" placeholder="you@company.com" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
            <div className="password-label"><label htmlFor="password">Password</label><span>DEMO WORKSPACE</span></div>
            <input className="password-input" id="password" type="password" autoComplete="current-password" placeholder="Enter your password" required value={password} onChange={(event) => setPassword(event.target.value)} />
            {error && <div className="form-error"><Icon name="alert" size={16} />{error}</div>}
            <button className="button button-primary login-submit" type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'} <Icon name="chevron" size={17} /></button>
          </form>
          <div className="demo-divider"><span /> <small>TRY A DEMO ACCOUNT</small> <span /></div>
          <div className="demo-accounts">
            {demoAccounts.map((account) => <button key={account.email} className="demo-account" type="button" onClick={() => { setEmail(account.email); setPassword(account.password); setError(''); }}>
              <span className={`avatar avatar-${account.color}`}>{account.initials}</span><span className="demo-account-copy"><b>{account.name}</b><small>{account.role}</small></span><Icon name="chevron" size={16} />
            </button>)}
          </div>
          <div className="login-secure"><Icon name="lock" size={14} /> Your files stay private and encrypted in transit.</div>
        </div>
        <div className="login-panel-footer">© 2026 DATASTRIDE ANALYTICS <span>HELP CENTER</span></div>
      </section>
    </main>
  );
}

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [documents, setDocuments] = useState<WorkspaceDocument[]>([]);
  const [people, setPeople] = useState<User[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [peopleError, setPeopleError] = useState('');
  const [activeView, setActiveView] = useState<View>('all');
  const [search, setSearch] = useState('');
  const [fileType, setFileType] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState<Notice | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<WorkspaceDocument | null>(null);
  const [shareDocument, setShareDocument] = useState<WorkspaceDocument | null>(null);
  const [uploading, setUploading] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    api.currentUser()
      .then((user) => { if (!cancelled) setSession({ user }); })
      .catch(() => { if (!cancelled) setSession(null); })
      .finally(() => { if (!cancelled) setCheckingSession(false); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError('');
      api.listDocuments(search, fileType)
        .then((items) => { if (!cancelled) setDocuments(items); })
        .catch((reason: unknown) => {
          if (cancelled) return;
          if (reason instanceof ApiClientError && reason.status === 401) {
            void api.logout().catch(() => undefined);
            setSession(null);
            return;
          }
          setError(reason instanceof Error ? reason.message : 'Could not load documents.');
        })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 160);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [session, search, fileType]);

  useEffect(() => {
    if (!session || session.user.role === 'Viewer') {
      setPeople([]);
      setPeopleError('');
      setPeopleLoading(false);
      return;
    }
    let cancelled = false;
    setPeopleLoading(true);
    setPeopleError('');
    api.directory()
      .then((items) => { if (!cancelled) setPeople(items); })
      .catch((reason: unknown) => {
        if (!cancelled) setPeopleError(reason instanceof Error ? reason.message : 'Could not load workspace users.');
      })
      .finally(() => { if (!cancelled) setPeopleLoading(false); });
    return () => { cancelled = true; };
  }, [session]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  async function signIn(email: string, password: string) {
    const result = await api.login(email, password);
    const nextSession = { user: result.user };
    setDocuments([]);
    setSession(nextSession);
    setActiveView('all');
  }

  async function reloadPeople() {
    if (!session || session.user.role === 'Viewer') return;
    setPeopleLoading(true);
    setPeopleError('');
    try { setPeople(await api.directory()); }
    catch (reason) { setPeopleError(reason instanceof Error ? reason.message : 'Could not load workspace users.'); }
    finally { setPeopleLoading(false); }
  }

  function signOut() {
    void api.logout().catch(() => undefined);
    setSession(null);
    setDocuments([]);
    setPeople([]);
    setSearch('');
    setFileType('all');
  }

  async function reloadDocuments() {
    if (!session) return;
    const items = await api.listDocuments(search, fileType);
    setDocuments(items);
  }

  async function handleUpload(file: File) {
    if (!session) return;
    setUploading(true);
    try {
      await api.upload(file);
      await reloadDocuments();
      setUploadOpen(false);
      setNotice({ message: `${file.name} uploaded successfully`, kind: 'success' });
    } catch (reason) {
      setNotice({ message: reason instanceof Error ? reason.message : 'Upload failed.', kind: 'error' });
    } finally {
      setUploading(false);
    }
  }

  async function openDocument(document: WorkspaceDocument) {
    if (!session) return;
    try {
      setSelectedDocument(await api.getDocument(document.id));
    } catch (reason) {
      setNotice({ message: reason instanceof Error ? reason.message : 'Could not open this document.', kind: 'error' });
      if (reason instanceof ApiClientError && reason.status === 401) signOut();
    }
  }

  async function downloadDocument(document: WorkspaceDocument) {
    if (!session) return;
    try {
      const blob = await api.download(document);
      const url = URL.createObjectURL(blob);
      const anchor = window.document.createElement('a');
      anchor.href = url;
      anchor.download = document.filename;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (reason) {
      setNotice({ message: reason instanceof Error ? reason.message : 'Download failed.', kind: 'error' });
      if (reason instanceof ApiClientError && reason.status === 401) signOut();
    }
  }

  async function saveShare(userId: string, permission: Permission) {
    if (!session || !shareDocument) return;
    const updated = await api.share(shareDocument.id, userId, permission);
    setShareDocument(updated);
    setNotice({ message: 'Document access updated', kind: 'success' });
    try { await reloadDocuments(); } catch { /* The share update already succeeded. */ }
  }

  async function revokeShare(userId: string) {
    if (!session || !shareDocument) return;
    const updated = await api.revoke(shareDocument.id, userId);
    setShareDocument(updated);
    setNotice({ message: 'Access removed', kind: 'success' });
    try { await reloadDocuments(); } catch { /* The revocation already succeeded. */ }
  }

  if (checkingSession) return <div className="auth-loading"><span className="brand"><span className="brand-mark"><span /><span /><span /></span><span>datastride</span></span><span className="spinner" /></div>;
  if (!session) return <Login onLogin={signIn} />;

  const user = session.user;
  const myDocuments = documents.filter((document) => document.uploadedBy === user.id);
  const sharedDocuments = documents.filter((document) => document.uploadedBy !== user.id && document.sharedWith.some((grant) => idOf(grant.user) === user.id));
  const visibleDocuments = activeView === 'mine' ? myDocuments : activeView === 'shared' ? sharedDocuments : documents;
  const sharedCount = documents.filter((document) => document.sharedWith.length > 0).length;
  const ownerNames = new Map(people.map((person) => [person.id, person.name]));
  const canUpload = user.role === 'Admin' || user.role === 'Editor';
  const canShare = (document: WorkspaceDocument) => user.role === 'Admin' || (user.role === 'Editor' && document.uploadedBy === user.id);
  const pageTitle = activeView === 'mine' ? 'My documents' : activeView === 'shared' ? 'Shared with me' : 'All documents';

  return (
    <div className="workspace-shell">
      <aside className="sidebar">
        <div className="brand brand-sidebar"><span className="brand-mark"><span /><span /><span /></span><span>datastride</span></div>
        <div className="workspace-switcher"><span className="workspace-symbol">D</span><span className="workspace-switch-copy"><small>WORKSPACE</small><b>DataStride Analytics</b></span><Icon name="chevrons" size={15} /></div>
        <div className="side-label">LIBRARY</div>
        <nav className="side-nav" aria-label="Document views">
          <button className={activeView === 'all' ? 'side-link selected' : 'side-link'} onClick={() => setActiveView('all')}><Icon name="grid" size={18} /><span>All documents</span><span className="side-count">{documents.length}</span></button>
          <button className={activeView === 'mine' ? 'side-link selected' : 'side-link'} onClick={() => setActiveView('mine')}><Icon name="folder" size={18} /><span>My documents</span></button>
          <button className={activeView === 'shared' ? 'side-link selected' : 'side-link'} onClick={() => setActiveView('shared')}><Icon name="share" size={18} /><span>Shared with me</span><span className="side-count">{sharedDocuments.length}</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="storage-card"><div className="storage-top"><span className="storage-lock"><Icon name="lock" size={15} /></span><span>YOUR WORKSPACE</span></div><p>Documents stay private until you decide to share them.</p><div className="storage-line"><span /></div><small><b>{documents.length}</b> visible document{documents.length === 1 ? '' : 's'} <span>·</span> secured</small></div>
          <button className="help-link" type="button" onClick={() => setNotice({ message: 'For access or upload help, contact your workspace administrator.', kind: 'success' })}><span className="help-mark">?</span> Help & support <span className="help-shortcut">↗</span></button>
          <div className="profile-block"><span className={`avatar avatar-profile ${roleClass(user.role)}`}>{initials(user.name)}</span><span className="profile-copy"><b>{user.name}</b><small>{user.role} account</small></span><button className="icon-button profile-menu" onClick={signOut} title="Sign out" aria-label="Sign out"><Icon name="logout" size={18} /></button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar"><div className="crumbs"><span>Workspace</span><Icon name="chevron" size={14} /><b>{pageTitle}</b></div><div className="topbar-right"><span className="secure-pill"><span className="secure-dot" /> PRIVATE WORKSPACE</span><span className="topbar-divider" /><span className="top-avatar" title={`${user.name} · ${user.role}`}>{initials(user.name)}</span></div></header>
        <div className="page-content">
          <section className="welcome-row">
            <div><div className="section-eyebrow">DOCUMENT LIBRARY <span>·</span> {new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()).toUpperCase()}</div><h1>{pageTitle}<span className="title-period">.</span></h1><p className="welcome-subtitle">Everything your team needs, right where it belongs.</p></div>
            {canUpload && <button className="button button-primary upload-main" onClick={() => setUploadOpen(true)}><Icon name="plus" size={19} /> Upload document</button>}
          </section>

          <section className="stats-grid" aria-label="Document summary">
            <div className="stat-card"><span className="stat-icon stat-icon-green"><Icon name="file" size={19} /></span><span className="stat-label">VISIBLE TO YOU</span><b>{documents.length.toString().padStart(2, '0')}</b><small>documents in your library</small></div>
            <div className="stat-card"><span className="stat-icon stat-icon-blue"><Icon name="share" size={19} /></span><span className="stat-label">SHARED WITH YOU</span><b>{sharedDocuments.length.toString().padStart(2, '0')}</b><small>from your workspace</small></div>
            <div className="stat-card stat-card-wide"><div className="stat-wide-copy"><span className="stat-label">ACCESS LEVEL</span><b>{user.role}<span className={`role-dot ${roleClass(user.role)}`} /></b><small>{user.role === 'Admin' ? 'You have full workspace access' : user.role === 'Editor' ? 'You can upload and manage your files' : 'You can view files shared with you'}</small></div><div className="access-seal"><Icon name="shield" size={22} /><span>ROLE<br />VERIFIED</span></div></div>
          </section>

          <section className="library-section">
            <div className="library-header"><div><div className="library-kicker">YOUR FILES</div><h2>{pageTitle} <span>{visibleDocuments.length}</span></h2></div><div className="library-tools"><label className="search-box"><Icon name="search" size={18} /><input ref={searchRef} aria-label="Search filenames" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by filename" /><kbd>⌘ K</kbd></label><label className="select-wrap"><span className="sr-only">Filter by file type</span><select value={fileType} onChange={(event) => setFileType(event.target.value)}><option value="all">All file types</option><option value="pdf">PDF</option><option value="csv">CSV</option><option value="txt">TXT</option></select><Icon name="chevrons" size={14} /></label></div></div>
            <div className="file-list">
              <div className="file-list-heading"><span>NAME</span><span>OWNER</span><span>LAST UPDATED</span><span>FILE SIZE</span><span>ACCESS</span><span /></div>
              {loading ? <div className="list-message"><span className="spinner" /> Loading your documents…</div> : error ? <div className="list-message list-error"><Icon name="alert" size={18} />{error}<button onClick={reloadDocuments}>Try again</button></div> : visibleDocuments.length === 0 ? <div className="empty-state"><div className="empty-illustration"><span className="empty-sheet"><Icon name="file" size={31} /></span><span className="empty-spark empty-spark-one">✳</span><span className="empty-spark empty-spark-two">✦</span></div><h3>{search || activeView !== 'all' || fileType !== 'all' ? 'No documents found' : 'A little room to get started'}</h3><p>{search || activeView !== 'all' || fileType !== 'all' ? 'Try another search or change the file type filter.' : canUpload ? 'Upload your first file to start building a thoughtful workspace.' : 'When someone shares a document with you, it will appear here.'}</p>{canUpload && !search && activeView !== 'shared' && <button className="button button-secondary" onClick={() => setUploadOpen(true)}><Icon name="upload" size={17} /> Upload a document</button>}</div> : visibleDocuments.map((document) => {
                const isOwner = document.uploadedBy === user.id;
                const ownerName = ownerNames.get(document.uploadedBy) || (isOwner ? 'You' : 'Workspace member');
                const grantCount = document.sharedWith.length;
                return <div className="file-row" key={document.id}>
                  <div className="file-name-cell"><span className={`file-type-icon file-${document.fileType}`}><span>{document.fileType.toUpperCase()}</span></span><button className="file-title-button" onClick={() => void openDocument(document)}><b>{document.filename}</b><small>{document.fileType.toUpperCase()} <span>·</span> Updated {formatDate(document.updatedAt)}</small></button></div>
                  <div className="file-owner"><span className={`mini-avatar avatar-${isOwner ? 'mint' : 'blue'}`}>{initials(ownerName)}</span>{ownerName}</div>
                  <div className="file-date">{formatDate(document.updatedAt)}</div>
                  <div className="file-size">{formatBytes(document.size)}</div>
                  <div><span className={`access-tag ${grantCount ? 'access-shared' : 'access-private'}`}><span />{grantCount ? `Shared · ${grantCount}` : 'Private'}</span></div>
                  <div className="row-actions"><button className="row-action" title="Download" aria-label={`Download ${document.filename}`} onClick={() => void downloadDocument(document)}><Icon name="download" size={17} /></button>{canShare(document) && <button className="row-action" title="Manage sharing" aria-label={`Manage sharing for ${document.filename}`} onClick={() => setShareDocument(document)}><Icon name="share" size={17} /></button>}</div>
                </div>;
              })}
            </div>
            <div className="library-footer"><span><Icon name="lock" size={13} /> Access is checked securely for every request</span><span>{visibleDocuments.length} item{visibleDocuments.length === 1 ? '' : 's'} <span className="footer-divider">·</span> {sharedCount} shared</span></div>
          </section>
          <footer className="page-footer"><span>© 2026 DATASTRIDE ANALYTICS</span><span>SECURE DOCUMENT WORKSPACE <span className="footer-green">●</span></span></footer>
        </div>
      </main>

      {uploadOpen && <UploadDialog onClose={() => setUploadOpen(false)} onUpload={handleUpload} busy={uploading} />}
      {selectedDocument && <DocumentDialog document={selectedDocument} user={user} ownerName={ownerNames.get(selectedDocument.uploadedBy) || 'Workspace member'} onClose={() => setSelectedDocument(null)} onDownload={() => void downloadDocument(selectedDocument)} onShare={() => { setShareDocument(selectedDocument); setSelectedDocument(null); }} canShare={canShare(selectedDocument)} />}
      {shareDocument && <ShareDialog document={shareDocument} currentUser={user} people={people} peopleLoading={peopleLoading} peopleError={peopleError} onRetryDirectory={() => void reloadPeople()} onClose={() => setShareDocument(null)} onSave={saveShare} onRevoke={revokeShare} />}
      {notice && <div className={`toast toast-${notice.kind}`} role="status"><span className="toast-icon"><Icon name={notice.kind === 'success' ? 'check' : 'alert'} size={16} /></span>{notice.message}<button onClick={() => setNotice(null)} aria-label="Dismiss"><Icon name="close" size={15} /></button></div>}
    </div>
  );
}

function UploadDialog({ onClose, onUpload, busy }: { onClose: () => void; onUpload: (file: File) => Promise<void>; busy: boolean }) {
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  async function choose(file?: File) {
    if (!file) return;
    setError('');
    if (!/\.(pdf|csv|txt)$/i.test(file.name)) { setError('Choose a PDF, CSV, or TXT file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setError('This file is larger than the 5 MB limit.'); return; }
    await onUpload(file);
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    void choose(event.target.files?.[0]);
    event.target.value = '';
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void choose(event.dataTransfer.files[0]);
  }

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <section className="modal upload-modal" role="dialog" aria-modal="true" aria-labelledby="upload-title">
      <div className="modal-heading"><div><span className="modal-eyebrow">ADD TO WORKSPACE</span><h2 id="upload-title">Upload a document</h2></div><button className="icon-button" onClick={onClose} aria-label="Close" disabled={busy}><Icon name="close" /></button></div>
      <p className="modal-copy">Your document stays private until you share it with someone.</p>
      <div className={`drop-zone ${dragging ? 'drop-zone-active' : ''}`} onDragOver={(event) => { event.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop} onClick={() => inputRef.current?.click()} role="button" tabIndex={0} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') inputRef.current?.click(); }}>
        <input ref={inputRef} type="file" accept=".pdf,.csv,.txt,application/pdf,text/csv,text/plain" onChange={onFileChange} hidden />
        <span className="drop-icon"><Icon name="upload" size={23} /></span><b>Drop your file here, or <span>browse</span></b><small>PDF, CSV, or TXT · Up to 5 MB</small>
      </div>
      {error && <div className="form-error upload-error"><Icon name="alert" size={16} />{error}</div>}
      {busy && <div className="upload-progress"><span className="spinner" /> Uploading securely…</div>}
      <div className="modal-footnote"><Icon name="lock" size={14} /> Stored privately on your workspace server</div>
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose} disabled={busy}>Cancel</button></div>
    </section>
  </div>;
}

function DocumentDialog({ document, user, ownerName, onClose, onDownload, onShare, canShare }: { document: WorkspaceDocument; user: User; ownerName: string; onClose: () => void; onDownload: () => void; onShare: () => void; canShare: boolean }) {
  const owner = document.uploadedBy === user.id;
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title">
      <div className="modal-heading"><div><span className="modal-eyebrow">DOCUMENT DETAILS</span><h2 id="detail-title">File information</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
      <div className="detail-file"><span className={`file-type-icon file-${document.fileType}`}><span>{document.fileType.toUpperCase()}</span></span><div><b>{document.filename}</b><small>{document.fileType.toUpperCase()} <span>·</span> {formatBytes(document.size)}</small></div></div>
      <div className="detail-grid"><div><small>OWNER</small><b>{owner ? 'You' : ownerName}</b></div><div><small>ACCESS</small><b>{document.sharedWith.length ? `Shared with ${document.sharedWith.length}` : 'Private'}</b></div><div><small>CREATED</small><b>{formatDate(document.createdAt)}</b></div><div><small>LAST UPDATED</small><b>{formatDate(document.updatedAt)}</b></div></div>
      <div className="detail-notice"><Icon name="shield" size={17} /><span>Only people with permission can access this file. Access is verified by the server.</span></div>
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose}>Close</button>{canShare && <button className="button button-secondary" onClick={onShare}><Icon name="share" size={16} /> Manage access</button>}<button className="button button-primary" onClick={onDownload}><Icon name="download" size={16} /> Download</button></div>
    </section>
  </div>;
}

function ShareDialog({ document, currentUser, people, peopleLoading, peopleError, onRetryDirectory, onClose, onSave, onRevoke }: { document: WorkspaceDocument; currentUser: User; people: User[]; peopleLoading: boolean; peopleError: string; onRetryDirectory: () => void; onClose: () => void; onSave: (userId: string, permission: Permission) => Promise<void>; onRevoke: (userId: string) => Promise<void> }) {
  const [selectedUser, setSelectedUser] = useState('');
  const [permission, setPermission] = useState<Permission>(currentUser.role === 'Editor' ? 'view' : 'view');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const peopleById = new Map(people.map((person) => [person.id, person]));
  const ownerName = document.uploadedBy === currentUser.id ? `${currentUser.name} (you)` : peopleById.get(document.uploadedBy)?.name || 'Document owner';
  const grants = document.sharedWith || [];
  const candidates = people.filter((person) => person.id !== currentUser.id && person.id !== document.uploadedBy);

  async function addShare(event: FormEvent) {
    event.preventDefault();
    if (!selectedUser) { setError('Choose a person first.'); return; }
    setBusy(true);
    setError('');
    try { await onSave(selectedUser, permission); setSelectedUser(''); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update access.'); }
    finally { setBusy(false); }
  }

  async function removeShare(userId: string) {
    setBusy(true);
    setError('');
    try { await onRevoke(userId); }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not remove access.'); }
    finally { setBusy(false); }
  }

  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) onClose(); }}>
    <section className="modal share-modal" role="dialog" aria-modal="true" aria-labelledby="share-title">
      <div className="modal-heading"><div><span className="modal-eyebrow">DOCUMENT PERMISSIONS</span><h2 id="share-title">Manage access</h2></div><button className="icon-button" onClick={onClose} aria-label="Close" disabled={busy}><Icon name="close" /></button></div>
      <div className="share-document"><span className={`file-type-icon file-${document.fileType}`}><span>{document.fileType.toUpperCase()}</span></span><div><b>{document.filename}</b><small>Owner: {ownerName}</small></div></div>
      <form onSubmit={addShare} className="share-form"><label htmlFor="share-person">Add a person</label><div className="share-form-row"><select id="share-person" value={selectedUser} disabled={peopleLoading || candidates.length === 0} onChange={(event) => { const nextUser = event.target.value; setSelectedUser(nextUser); if (peopleById.get(nextUser)?.role === 'Viewer') setPermission('view'); }}><option value="">{peopleLoading ? 'Loading teammates…' : 'Choose a teammate…'}</option>{candidates.map((person) => <option key={person.id} value={person.id} disabled={permission === 'edit' && person.role === 'Viewer'}>{person.name} · {person.role}</option>)}</select><select aria-label="Permission level" value={permission} onChange={(event) => setPermission(event.target.value as Permission)} disabled={currentUser.role === 'Editor'}><option value="view">Can view</option>{currentUser.role === 'Admin' && <option value="edit">Can edit</option>}</select><button className="button button-primary share-add" type="submit" disabled={busy || peopleLoading || !selectedUser}><Icon name="plus" size={16} /> Add</button></div>{peopleError ? <div className="directory-error">{peopleError}<button type="button" onClick={onRetryDirectory}>Retry</button></div> : !peopleLoading && candidates.length === 0 ? <p className="share-help">No other workspace accounts are available to share with yet.</p> : <p className="share-help">{currentUser.role === 'Editor' ? 'Editors can share their own documents with view access.' : 'Viewers cannot be given edit access.'}</p>}</form>
      <div className="grant-heading"><span>PEOPLE WITH ACCESS</span><b>{grants.length + 1}</b></div>
      <div className="grant-list"><div className="grant-row"><span className="avatar avatar-owner">{initials(ownerName)}</span><span className="grant-person"><b>{ownerName}</b><small>Owner</small></span><span className="grant-permission owner-permission">Full access</span></div>{grants.map((grant) => {
        const userId = idOf(grant.user);
        const person = peopleById.get(userId);
        return <div className="grant-row" key={userId}><span className="avatar avatar-grant">{initials(person?.name || 'User')}</span><span className="grant-person"><b>{person?.name || 'Workspace member'}</b><small>{person?.email || userId}</small></span><span className={`grant-permission ${grant.permission}`}>{grant.permission === 'edit' ? 'Can edit' : 'Can view'}</span><button className="grant-remove" disabled={busy} onClick={() => void removeShare(userId)} title="Remove access" aria-label={`Remove access for ${person?.name || 'user'}`}><Icon name="close" size={15} /></button></div>;
      })}{grants.length === 0 && <div className="grant-empty">No one else has access yet.</div>}</div>
      {error && <div className="form-error share-error"><Icon name="alert" size={15} />{error}</div>}
      <div className="modal-actions"><button className="button button-quiet" onClick={onClose} disabled={busy}>Done</button></div>
    </section>
  </div>;
}

export default App;
