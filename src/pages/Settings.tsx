import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, ChevronRight, LockKeyhole, Palette, ShieldCheck, UserRound, Users, Info, Unlock, RefreshCw, LogOut } from 'lucide-react';
import { useStore } from '../context/Store';
import { server } from '../services';
import { Badge, Card, Empty, Modal, PageHeader, Spinner } from '../components/ui';

type BlockedUser = { id: string; name: string };

function SettingRow({ icon: Icon, title, description, to }: { icon: typeof UserRound; title: string; description: string; to: string }) {
  return <Link className="settings-row" to={to}><span className="settings-icon"><Icon size={19}/></span><span className="settings-row-copy"><strong>{title}</strong><small>{description}</small></span><ChevronRight size={18}/></Link>;
}

export default function Settings() {
  const s = useStore();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [confirmUnblock, setConfirmUnblock] = useState<BlockedUser | null>(null);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    if (!server) { setLoading(false); return; }
    setLoading(true);
    server.getBlockedUsers().then(rows => { if (active) { setBlocked(rows); setError(''); } })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : 'Could not load blocked users.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [reloadKey]);

  const confirmLogout = async () => {
    if (logoutBusy) return;
    setLogoutBusy(true);
    try {
      await s.signOut();
      s.notify(s.mode === 'demo' ? 'Signed out (demo: no real session)' : 'Signed out');
      setLogoutOpen(false);
      navigate('/login', { replace: true });
    } finally { setLogoutBusy(false); }
  };

  const unblock = async (u: BlockedUser) => {
    if (!server || busyId) return;
    setBusyId(u.id); setError('');
    try {
      await server.unblockUser(u.id);
      setBlocked(rows => rows.filter(x => x.id !== u.id));
      setConfirmUnblock(null);
      s.notify(`${u.name} unblocked`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not unblock this user.'); }
    finally { setBusyId(''); }
  };

  return <div className="settings-page">
    <PageHeader back="/" title="Settings" sub="Manage your account, privacy and StudyPrior preferences."/>
    <Card className="settings-card">
      <h2 className="h-sm">Account</h2>
      <SettingRow icon={BookOpen} title="Edit profile & password" description="Update your profile or change your password" to="/profile/edit"/>
    </Card>
    <Card className="settings-card">
      <h2 className="h-sm">Privacy & security</h2>
      <div className="settings-row settings-row-static"><span className="settings-icon"><ShieldCheck size={19}/></span><span className="settings-row-copy"><strong>Blocked users</strong><small>Review accounts you've blocked and restore messaging access</small></span><Badge>{blocked.length}</Badge></div>
      {loading ? <Spinner label="Loading blocked users"/> : error ? <p className="err" role="alert">{error}</p> : blocked.length ? <div className="blocked-list">{blocked.map(u => <div className="blocked-user" key={u.id}><span><strong>{u.name}</strong><small className="muted">Messaging blocked</small></span><button className="btn outline small" type="button" disabled={!!busyId} onClick={() => { setError(''); setConfirmUnblock(u); }}><Unlock size={14}/>Unblock</button></div>)}</div> : <Empty title="No blocked users" hint="Accounts you block will appear here. You can unblock them at any time."/>}
      {server && <button type="button" className="btn ghost small" onClick={() => setReloadKey(x => x + 1)} disabled={loading}><RefreshCw size={14}/> Refresh blocked list</button>}
    </Card>
    <Card className="settings-card">
      <h2 className="h-sm">Preferences</h2>
      <div className="settings-row settings-row-static"><span className="settings-icon"><Palette size={19}/></span><span className="settings-row-copy"><strong>Appearance</strong><small>Choose the app theme</small></span></div>
      <div className="theme-choice" role="group" aria-label="Appearance">
        <button type="button" className={s.theme === 'light' ? 'selected' : ''} aria-pressed={s.theme === 'light'} onClick={() => s.setTheme('light')}>Light</button>
        <button type="button" className={s.theme === 'dark' ? 'selected' : ''} aria-pressed={s.theme === 'dark'} onClick={() => s.setTheme('dark')}>Dark</button>
      </div>
      <SettingRow icon={Bell} title="Notifications" description={`${s.notes.filter(n => !n.read).length} unread notifications`} to="/notifications"/>
    </Card>
    <Card className="settings-card">
      <h2 className="h-sm">Social & connections</h2>
      <SettingRow icon={Users} title="Connect & Ask" description="Find available student helpers and shared discussions" to="/seniors"/>
      <SettingRow icon={LockKeyhole} title="Messages & conversations" description="Manage your existing private conversations" to="/messages"/>
    </Card>
    <Card className="settings-card">
      <h2 className="h-sm">About StudyPrior</h2>
      <div className="settings-row settings-row-static"><span className="settings-icon"><Info size={19}/></span><span className="settings-row-copy"><strong>StudyPrior</strong><small>Academic topic prioritization · Local development build</small></span></div>
      <p className="muted small">A student-focused project developed at Madhav Institute of Technology & Science, Gwalior.</p>
    </Card>
    <Card className="settings-card settings-logout-card">
      <button className="settings-logout-trigger" type="button" onClick={() => setLogoutOpen(true)}><LogOut size={17}/> Log out</button>
    </Card>
    <Modal open={logoutOpen} title="Confirm Logout" onClose={() => { if (!logoutBusy) setLogoutOpen(false); }}>
      <div className="logout-confirm">
        <p>Do you really want to end your current session?</p>
        <button className="logout-confirm-yes" type="button" disabled={logoutBusy} onClick={() => void confirmLogout()}>{logoutBusy ? 'Logging Out…' : 'Yes, Log Out'}</button>
        <button className="logout-confirm-no" type="button" disabled={logoutBusy} onClick={() => setLogoutOpen(false)}>No, Stay Logged In</button>
      </div>
    </Modal>

    <Modal
      open={!!confirmUnblock}
      title="Confirm Unblock"
      onClose={() => { if (!busyId) { setConfirmUnblock(null); setError(''); } }}
    >
      {confirmUnblock && <div className="unblock-confirm">
        <p>Are you sure you want to unblock <strong>{confirmUnblock.name}</strong>? This will restore messaging between you and this account.</p>
        {error && <p className="err" role="alert">{error}</p>}
        <div className="unblock-confirm-actions">
          <button className="btn outline" type="button" disabled={!!busyId} onClick={() => { setConfirmUnblock(null); setError(''); }}>No, Keep Blocked</button>
          <button className="btn danger" type="button" disabled={!!busyId} onClick={() => void unblock(confirmUnblock)}>{busyId === confirmUnblock.id ? 'Unblocking…' : 'Yes, Unblock'}</button>
        </div>
      </div>}
    </Modal>
  </div>;
}