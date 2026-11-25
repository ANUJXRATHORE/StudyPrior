import { summarize } from '../lib/priority';
import { squash } from '../lib/purposes';
import type {
  AppNotification, AskGroup, AskGroupDetail, AskGroupMessage, Contributor, Conversation,
  ContributionType, MessageDeliveryStatus, NewSubjectInput, NewTopicInput, Note, PlanItem, ProfilePatch,
  Rating, RatingInput, Report, Senior, SeniorFeedPage, SeniorProfileData,
  Subject, SubjectDraft, Topic, TopicRelationship, TopicRelationshipType, Unit, User,
} from '../types';
import type { StudyPriorApi, ServerApi, SignUpInput, AdminUser, PendingSubject, ApiMode, Catalog, Metrics, PublishResult } from './api';
import { ApiError } from './api';

const SESSION_KEY = 'studyprior-supabase-session-v1';
type TokenSession = { access_token: string; refresh_token: string; expires_at: number; user?: { id: string; email?: string } };
type Fetcher = (input: string, init?: RequestInit) => Promise<Response>;
const uid = () => crypto.randomUUID();
const norm = (value: string) => squash(value).toLowerCase();
const levelLabel = (value: string | null | undefined) => value === 'JUNIOR' ? 'Junior' : value === 'SENIOR' ? 'Senior' : value === 'CANDIDATE' ? 'Candidate' : null;
const levelCode = (value: string | null | undefined) => value?.toUpperCase() ?? null;
const statusOut: Record<string, PlanItem['status']> = { PLANNED: 'Planned', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' };
const statusIn: Record<string, string> = { Planned: 'PLANNED', 'In Progress': 'IN_PROGRESS', Completed: 'COMPLETED' };
const noRows = (message: string) => new ApiError(404, message);

function parseError(status: number, payload: any): ApiError {
  // Supabase Auth currently returns `msg` and `error_code` for some errors,
  // while PostgREST and older Auth responses use `message` and `code`.
  const msg = payload?.message ?? payload?.msg ?? payload?.error_description ?? payload?.error?.message ?? payload?.hint ?? `Request failed (${status}).`;
  const code = payload?.error_code ?? payload?.error?.code ?? payload?.code;
  return new ApiError(status, code ? `${msg} (${code})` : msg);
}

class SupabaseRest {
  private session: TokenSession | null = null;
  private recoveryPending = false;
  private refreshPromise: Promise<string | null> | null = null;
  constructor(private readonly url: string, private readonly key: string, private readonly fetcher: Fetcher) {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) this.session = JSON.parse(raw) as TokenSession;
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const accessToken = hash.get('access_token');
      const refreshToken = hash.get('refresh_token');
      this.recoveryPending = hash.get('type') === 'recovery' || sessionStorage.getItem('studyprior-supabase-recovery') === '1';
      if (this.recoveryPending) sessionStorage.setItem('studyprior-supabase-recovery', '1');
      if (accessToken && refreshToken) {
        this.setSession({ access_token: accessToken, refresh_token: refreshToken, expires_in: Number(hash.get('expires_in') ?? 3600), user: this.session?.user });
        window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
      }
    } catch { this.session = null; }
  }
  private persist() {
    try {
      if (this.session) localStorage.setItem(SESSION_KEY, JSON.stringify(this.session));
      else localStorage.removeItem(SESSION_KEY);
    } catch { /* Private browsing/storage restrictions do not disable the network session. */ }
  }
  setSession(value: any) {
    if (!value?.access_token || !value?.refresh_token) { this.session = null; this.persist(); return; }
    this.session = { access_token: value.access_token, refresh_token: value.refresh_token, expires_at: Math.floor(Date.now() / 1000) + Number(value.expires_in ?? 3600), user: value.user };
    this.persist();
  }
  clearSession() { this.session = null; this.persist(); this.clearRecovery(); }
  isRecoverySession() { return this.recoveryPending; }
  clearRecovery() { this.recoveryPending = false; try { sessionStorage.removeItem('studyprior-supabase-recovery'); } catch { /* Ignore storage restrictions. */ } }
  async accessToken(): Promise<string | null> {
    if (!this.session) return null;
    if (this.session.expires_at > Math.floor(Date.now() / 1000) + 60) return this.session.access_token;
    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        try {
          const response = await this.fetcher(`${this.url}/auth/v1/token?grant_type=refresh_token`, {
            method: 'POST', headers: { apikey: this.key, 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh_token: this.session?.refresh_token }),
          });
          const payload = await response.json().catch(() => ({}));
          if (!response.ok) { this.clearSession(); return null; }
          this.setSession(payload); return payload.access_token as string;
        } catch { this.clearSession(); return null; }
      })().finally(() => { this.refreshPromise = null; });
    }
    return this.refreshPromise;
  }
  async auth<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
    const token = await this.accessToken();
    const response = await this.fetcher(`${this.url}/auth/v1${path}`, {
      method, headers: { apikey: this.key, 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw parseError(response.status, payload);
    if (payload.access_token && payload.refresh_token) this.setSession(payload);
    return payload as T;
  }
  async legacyLogin(email: string, password: string): Promise<any> {
    const response = await this.fetcher(`${this.url}/functions/v1/studyprior-legacy-login`, {
      method: 'POST',
      headers: { apikey: this.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw parseError(response.status, payload);
    if (!payload.access_token || !payload.refresh_token) throw new ApiError(503, 'Account migration did not return a login session.');
    this.setSession(payload);
    return payload;
  }
  async rest<T>(tableOrRpc: string, query = '', options: { method?: string; body?: unknown; prefer?: string; allowNoContent?: boolean } = {}): Promise<T> {
    const token = await this.accessToken();
    if (!token) throw new ApiError(401, 'Please sign in to continue.');
    const isRpc = tableOrRpc.startsWith('rpc/');
    const path = isRpc ? `/rest/v1/rpc/${tableOrRpc.slice(4)}` : `/rest/v1/${tableOrRpc}`;
    const response = await this.fetcher(`${this.url}${path}${query ? `?${query}` : ''}`, {
      method: options.method ?? 'GET',
      headers: {
        apikey: this.key, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json',
        ...(options.prefer ? { Prefer: options.prefer } : {}),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
    });
    if (response.status === 204 && options.allowNoContent) return undefined as T;
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw parseError(response.status, payload);
    return payload as T;
  }
  async rows<T = any>(table: string, query: string): Promise<T[]> { return this.rest<T[]>(table, query); }
  async one<T = any>(table: string, query: string): Promise<T | null> { const rows = await this.rows<T>(table, query); return rows[0] ?? null; }
  async insert<T = any>(table: string, body: unknown, select = '*'): Promise<T> {
    const q = `select=${encodeURIComponent(select)}`;
    const rows = await this.rest<T[]>(table, q, { method: 'POST', body, prefer: 'return=representation' });
    return Array.isArray(rows) ? rows[0] : rows;
  }
  async upsert<T = any>(table: string, body: unknown, conflict: string, select = '*'): Promise<T> {
    const q = `on_conflict=${encodeURIComponent(conflict)}&select=${encodeURIComponent(select)}`;
    const rows = await this.rest<T[]>(table, q, { method: 'POST', body, prefer: 'resolution=merge-duplicates,return=representation' });
    return Array.isArray(rows) ? rows[0] : rows;
  }
  async update<T = any>(table: string, query: string, body: unknown, select = '*'): Promise<T[]> {
    return this.rest<T[]>(table, `${query}${query ? '&' : ''}select=${encodeURIComponent(select)}`, { method: 'PATCH', body, prefer: 'return=representation' });
  }
  async remove(table: string, query: string): Promise<void> {
    await this.rest(table, query, { method: 'DELETE', allowNoContent: true });
  }
  async meAuth() {
    const token = await this.accessToken();
    if (!token) return null;
    try { return await this.auth<any>('/user', undefined, 'GET'); }
    catch (e) { if (e instanceof ApiError && [401, 403].includes(e.status)) { this.clearSession(); return null; } throw e; }
  }
  async profile(): Promise<any | null> {
    const authUser = await this.meAuth();
    if (!authUser?.id) return null;
    const rows = await this.rows<any>('profiles', `select=*&auth_user_id=eq.${encodeURIComponent(authUser.id)}&limit=1`);
    return rows[0] ?? null;
  }
}

function mapPlan(row: any): PlanItem {
  return { id: row.id, topicId: row.topic_id, target: row.target_date, minutes: row.minutes, status: statusOut[row.status] ?? 'Planned', ...(row.purpose ? { purpose: row.purpose } : {}), ...(row.custom_purpose ? { customPurpose: row.custom_purpose } : {}) };
}
function mapNote(row: any): Note {
  return { id: row.id, title: row.title, body: row.body, ...(row.subject_id ? { subjectId: row.subject_id } : {}), ...(row.topic_id ? { topicId: row.topic_id } : {}), ...(row.plan_id ? { planId: row.plan_id } : {}), createdAt: row.created_at, updatedAt: row.updated_at };
}
function mapNotification(row: any): AppNotification { return { id: row.id, text: row.text, read: !!row.read, to: row.link, at: row.created_at }; }
function mapSubject(row: any, me: any, people: Map<number, any>): Subject {
  const author = people.get(row.created_by);
  return { id: row.id, name: row.name, code: row.code ?? (row.created_by ? 'COMM' : ''), branch: row.department, semester: row.semester, description: row.description, status: row.status, community: row.created_by !== null, ...(row.created_by === me.id ? { ownerId: 'me' } : {}), ...(author && (author.is_public || author.user_id === me.id) ? { author: { id: author.pid, name: author.name, ...(levelLabel(author.account_type) ? { level: levelLabel(author.account_type)! } : {}) } } : {}) };
}
function mapTopic(row: any, people: Map<number, any>, viewerId: number): Topic {
  const author = people.get(row.created_by);
  return { id: row.id, subjectId: row.subject_id, unitId: row.unit_id, name: row.name, description: row.description, ...(row.hours != null ? { hours: Number(row.hours) } : {}), ...(author && (author.is_public || author.user_id === viewerId) ? { author: { id: author.pid, name: author.name, ...(levelLabel(author.account_type) ? { level: levelLabel(author.account_type)! } : {}) } } : {}) };
}
function mapRating(row: any, me: any, people: Map<number, any>): Rating {
  const author = people.get(row.user_id);
  return { id: row.id, topicId: row.topic_id, userId: row.user_id === me.id ? 'me' : (author?.pid ?? String(row.user_id)), importance: row.importance, difficulty: row.difficulty, exam: row.exam, interview: row.interview, importanceReason: row.importance_reason ?? '', advice: row.advice ?? '', mistakes: row.mistakes ?? '', at: String(row.updated_at).slice(0, 10), level: levelLabel(row.account_type ?? row.level) ?? 'Junior', accountType: levelLabel(row.account_type ?? row.level) ?? 'Junior' };
}
function ratingSummary(rows: Rating[]): any {
  const summarizeGroup = (arr: Rating[]) => {
    const s = summarize(arr);
    if (!s) return { sampleCount: 0, priorityScore: null, priorityLabel: null, confidence: { label: 'No ratings yet', sampleCount: 0 }, means: null, message: 'No ratings yet' };
    return { sampleCount: s.n, priorityScore: s.score, priorityLabel: s.level, confidence: { label: s.confidence, sampleCount: s.n }, means: { importance: Number(s.importance.toFixed(2)), difficulty: Number(s.difficulty.toFixed(2)), exam: Number(s.exam.toFixed(2)), interview: Number(s.interview.toFixed(2)) }, message: null };
  };
  return { overall: summarizeGroup(rows), senior: summarizeGroup(rows.filter(x => x.accountType === 'Senior')), junior: summarizeGroup(rows.filter(x => x.accountType === 'Junior')), candidate: summarizeGroup(rows.filter(x => x.accountType === 'Candidate')) };
}

export function createSupabaseAdapters(url: string, key: string, fetcher: Fetcher = (input, init) => window.fetch(input, init)) {
  const sb = new SupabaseRest(url.replace(/\/$/, ''), key, fetcher);
  const getProfile = async () => {
    const p = await sb.profile();
    if (!p) throw new ApiError(401, 'Please sign in to continue.');
    return p;
  };
  const getPeople = async () => sb.rows<any>('profile_directory', 'select=*');

  const getUser = async (): Promise<User> => {
    const me = await getProfile();
    const [savedRows, dayRows] = await Promise.all([
      sb.rows<any>('user_subjects', `select=subject_id&user_id=eq.${me.id}`),
      sb.rows<any>('activity', `select=day&user_id=eq.${me.id}`),
    ]);
    const days = new Set(dayRows.map(x => x.day));
    const today = new Date().toISOString().slice(0, 10);
    let cursor = new Date(today + 'T00:00:00.000Z');
    if (!days.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
    let streak = 0; while (days.has(cursor.toISOString().slice(0, 10))) { streak++; cursor.setUTCDate(cursor.getUTCDate() - 1); }
    return { name: me.name, email: me.email, joined: String(me.created_at).slice(0,10), department: me.department, branch: me.branch ?? '', college: me.college, enrollment: me.enrollment_number ?? '', enrollmentYear: me.enrollment_year ?? 0, graduationYear: me.graduation_year ?? 0, semester: me.semester ?? 0, bio: me.bio ?? '', available: !!me.available, publicProfile: !!me.public_profile, streak, savedSubjectIds: savedRows.map(x => x.subject_id), role: me.role, level: levelLabel(me.account_type ?? me.level) ?? undefined, accountType: levelLabel(me.account_type ?? me.level) ?? undefined, accountTypeSelected: !!me.account_type_selected, theme: me.theme };
  };

  const api: StudyPriorApi = {
    mode: 'api' as ApiMode,
    async getCatalog() {
      const me = await getProfile();
      const [subjects, units, topics, relationships, ratings, peopleRows] = await Promise.all([
        sb.rows<any>('subjects', 'select=*&order=name'), sb.rows<any>('units', 'select=*&order=unit_number'),
        sb.rows<any>('topics', 'select=*&order=name'), sb.rows<any>('topic_relationships', 'select=*&order=created_at'),
        sb.rows<any>('ratings', 'select=*&order=updated_at.desc'), getPeople(),
      ]);
      const people = new Map<number, any>(peopleRows.map(p => [p.user_id, p]));
      const contributorMap = new Map<string, Contributor>();
      for (const row of ratings) {
        const p = people.get(row.user_id);
        if (p && !contributorMap.has(p.pid)) contributorMap.set(p.pid, { id: p.pid, name: p.is_public ? p.name : 'Hidden', level: levelLabel(p.account_type) ?? 'Junior', branch: p.is_public ? (p.branch ?? p.department) : '', public: !!p.is_public });
      }
      const seniorRows = peopleRows.filter(p => p.is_public && p.available && (p.semester ?? 0) >= 3 && p.user_id !== me.id);
      const seniors: Senior[] = seniorRows.map(p => {
        const contributedSubjects = new Set<string>(); let contributions = 0;
        subjects.filter(s => s.created_by === p.user_id && s.status === 'PUBLISHED').forEach(s => { contributedSubjects.add(s.id); contributions++; });
        topics.filter(t => t.created_by === p.user_id && subjects.some(s => s.id === t.subject_id && s.status === 'PUBLISHED')).forEach(t => { contributedSubjects.add(t.subject_id); contributions++; });
        ratings.filter(r => r.user_id === p.user_id && (r.advice?.trim() || r.mistakes?.trim())).forEach(r => contributions++);
        return { id: p.pid, name: p.name, accountType: levelLabel(p.account_type) ?? 'Junior', branch: p.branch ?? p.department, year: `Year ${Math.ceil(p.semester / 2)}`, semester: p.semester, subjects: [...contributedSubjects], contributions, bio: p.bio ?? '', available: !!p.available };
      });
      return {
        subjects: subjects.map(s => mapSubject(s, me, people)), units: units.map(u => ({ id: u.id, subjectId: u.subject_id, name: u.name })),
        topics: topics.map(t => mapTopic(t, people, me.id)),
        relationships: relationships.map(r => ({ id: r.id, subjectId: r.subject_id, sourceTopicId: r.source_topic_id, targetTopicId: r.target_topic_id, type: r.relationship_type, createdAt: r.created_at, isMine: r.created_by === me.id })),
        ratings: ratings.map(r => mapRating(r, me, people)), seniors, contributors: [...contributorMap.values()],
      };
    },
    async publishSubject(input: NewSubjectInput): Promise<PublishResult> {
      const payload = await sb.rest<any>('rpc/studyprior_publish_subject', '', {
        method: 'POST',
        body: {
          _name: input.name,
          _branch: input.branch,
          _semester: input.semester,
          _description: input.description ?? '',
          _topics: input.topics,
        },
      });
      const me = await getProfile();
      const people = await getPeople();
      const peopleMap = new Map(people.map(p => [p.user_id, p]));
      return {
        subject: mapSubject(payload.subject, me, peopleMap),
        units: (payload.units ?? []).map((u: any) => ({ id: u.id, subjectId: u.subject_id, name: u.name })),
        topics: (payload.topics ?? []).map((t: any) => mapTopic(t, peopleMap, me.id)),
      };
    },
    async addTopic(input: NewTopicInput) {
      const payload = await sb.rest<any>('rpc/studyprior_add_topic', '', {
        method: 'POST',
        body: {
          _subject_id: input.subjectId,
          _name: input.name,
          _unit: input.unit,
          _description: input.description ?? '',
          _hours: input.hours ?? null,
        },
      });
      const me = await getProfile();
      const people = await getPeople();
      const peopleMap = new Map(people.map(p => [p.user_id, p]));
      return {
        topic: mapTopic(payload.topic, peopleMap, me.id),
        ...(payload.unit ? { unit: { id: payload.unit.id, subjectId: payload.unit.subject_id, name: payload.unit.name } } : {}),
      };
    },
    async createTopicRelationship(sourceTopicId: string, targetTopicId: string, type: TopicRelationshipType) {
      const row = await sb.rest<any>('rpc/studyprior_add_topic_relationship', '', {
        method: 'POST', body: { _source: sourceTopicId, _target: targetTopicId, _type: type },
      });
      const me = await getProfile();
      return { id: row.id, subjectId: row.subject_id, sourceTopicId: row.source_topic_id,
        targetTopicId: row.target_topic_id, type: row.relationship_type, createdAt: row.created_at,
        isMine: row.created_by === me.id };
    },
    async deleteTopicRelationship(topicId, relationshipId) {
      await sb.remove('topic_relationships', `id=eq.${encodeURIComponent(relationshipId)}&or=(source_topic_id.eq.${encodeURIComponent(topicId)},target_topic_id.eq.${encodeURIComponent(topicId)})`);
    },
    async submitRating(input: RatingInput) {
      const me = await getProfile();
      const row = await sb.rest<any>('rpc/studyprior_save_rating', '', {
        method: 'POST',
        body: {
          _topic_id: input.topicId,
          _importance: input.importance,
          _difficulty: input.difficulty,
          _exam: input.exam,
          _interview: input.interview,
          _importance_reason: input.importanceReason ?? '',
          _advice: input.advice ?? '',
          _mistakes: input.mistakes ?? '',
        },
      });
      return mapRating(row, me, new Map());
    },
    async updateProfile(patch: ProfilePatch) {
      const me = await getProfile(); const changes: Record<string, unknown> = {};
      if (patch.name !== undefined) changes.name = squash(patch.name);
      if (patch.department !== undefined) changes.department = patch.department;
      if (patch.branch !== undefined) changes.branch = patch.branch;
      if (patch.college !== undefined) changes.college = patch.college;
      if (patch.enrollmentYear !== undefined) changes.enrollment_year = patch.enrollmentYear;
      if (patch.graduationYear !== undefined) changes.graduation_year = patch.graduationYear;
      if (patch.bio !== undefined) changes.bio = patch.bio;
      if (patch.available !== undefined) changes.available = patch.available;
      if (patch.publicProfile !== undefined) changes.public_profile = patch.publicProfile;
      if (patch.accountType !== undefined) {
        await sb.rest('rpc/studyprior_confirm_account_type', '', {
          method: 'POST', body: { _account_type: levelCode(patch.accountType) },
        });
      }
      if (Object.keys(changes).length) await sb.update<any>('profiles', `id=eq.${me.id}`, changes, '*');
      const saved = await sb.profile() ?? me;
      const out: Partial<User> = {};
      for (const key of ['name','department','bio','college','enrollmentYear','graduationYear','accountType','accountTypeSelected','available','publicProfile'] as const) { if (key === 'enrollmentYear') (out as any)[key] = saved.enrollment_year; else if (key === 'graduationYear') (out as any)[key] = saved.graduation_year; else if (key === 'accountType') (out as any)[key] = levelLabel(saved.account_type); else if (key === 'accountTypeSelected') (out as any)[key] = saved.account_type_selected; else if (key === 'publicProfile') (out as any)[key] = saved.public_profile; else (out as any)[key] = saved[key === 'available' ? 'available' : key]; }
      out.branch = saved.branch ?? '';
      return out;
    },
    getUser,
    getPlans: async () => (await sb.rows<any>('plans', 'select=*&order=target_date')).map(mapPlan),
    getNotifications: async () => (await sb.rows<any>('notifications', 'select=*&order=created_at.desc&limit=50')).map(mapNotification),
    getConversations: async () => server.getConversations(),
    getReports: async () => (await sb.rows<any>('reports', 'select=*&order=created_at.desc')).map(r => ({ id: r.id, target: `${r.kind}: ${r.target_id}`, reason: r.reason, status: r.status === 'OPEN' ? 'Open' : 'Resolved' })),
  };

  const server: ServerApi = {
    async me() { const me = await sb.profile(); return me ? getUser() : null; },
    async login(email, password) {
      try {
        const payload = await sb.auth<any>('/token?grant_type=password', { email: email.trim().toLowerCase(), password });
        sb.setSession(payload);
      } catch (error) {
        // During legacy migration, Supabase Auth returns HTTP 400 for accounts
        // whose old scrypt password has not yet been migrated. Its response
        // body varies between Auth versions, so do not depend on one message
        // string: attempt the isolated legacy-login endpoint on HTTP 400.
        // That endpoint verifies the old hash server-side and returns only a
        // normal Supabase session after the account has been migrated.
        if (!(error instanceof ApiError) || error.status !== 400) throw error;
        await sb.legacyLogin(email, password);
      }
      return getUser();
    },
    async register(input: SignUpInput) {
      const redirectTo = encodeURIComponent(window.location.origin);
      const payload = await sb.auth<any>(`/signup?redirect_to=${redirectTo}`, { email: input.email.trim().toLowerCase(), password: input.password, data: { name: input.name, department: input.department, branch: input.branch ?? '', college: input.college, enrollmentNumber: input.enrollmentNumber ?? '', enrollmentYear: input.enrollmentYear, graduationYear: input.graduationYear, currentSemester: input.currentSemester, accountType: input.accountType } });
      if (payload.access_token && payload.refresh_token) sb.setSession(payload);
      if (!payload.access_token) throw new ApiError(202, 'Account created. Check your email to confirm the address, then log in.');
      return getUser();
    },
    async logout() { try { await sb.auth('/logout', undefined, 'POST'); } finally { sb.clearSession(); } },
    async changePassword(current, next) { const payload = await sb.accessToken(); if (!payload) throw new ApiError(401, 'Please sign in.'); await sb.auth('/user', { current_password: current, password: next }, 'PUT'); },
    async forgotPassword(email) { const redirectTo = encodeURIComponent(`${window.location.origin}/reset-password`); await sb.auth(`/recover?redirect_to=${redirectTo}`, { email: email.trim().toLowerCase() }); },
    async resetPassword(_token, password) { await sb.auth('/user', { password }, 'PUT'); sb.clearRecovery(); },
    async getState() {
      const me = await getUser();
      const [saved, plans, activityRows, notes, drafts, notifications, conversations] = await Promise.all([
        sb.rows<any>('saved_topics', 'select=topic_id'), api.getPlans(), sb.rows<any>('activity', `select=day&day=gte.${new Date(Date.now()-6*86400000).toISOString().slice(0,10)}&order=day`),
        sb.rows<any>('notes', 'select=*&order=updated_at.desc'), sb.rows<any>('drafts', 'select=*&order=updated_at.desc'), server.getNotifications(), server.getConversations(),
      ]);
      const counts = new Map<string, number>(); (activityRows as any[]).forEach((a: any) => counts.set(a.day, (counts.get(a.day) ?? 0) + 1));
      const activity = [...counts].map(([day,sessions]) => ({ day, sessions }));
      return { user: me, saved: (saved as any[]).map((x: any) => x.topic_id), plans, activity, notes: (notes as any[]).map(mapNote), drafts: (drafts as any[]).map((row: any) => ({ id: row.id, ...(JSON.parse(row.data) as any), updatedAt: row.updated_at })), notifications, conversations };
    },
    async setSavedTopic(id, on) { const me = await getProfile(); if (on) await sb.upsert('saved_topics', { user_id: me.id, topic_id: id }, 'user_id,topic_id'); else await sb.remove('saved_topics', `user_id=eq.${me.id}&topic_id=eq.${encodeURIComponent(id)}`); },
    async setMySubject(id, on) { const me = await getProfile(); if (on) await sb.upsert('user_subjects', { user_id: me.id, subject_id: id }, 'user_id,subject_id'); else await sb.remove('user_subjects', `user_id=eq.${me.id}&subject_id=eq.${encodeURIComponent(id)}`); },
    async createPlan(p) { const me = await getProfile(); const row = await sb.insert<any>('plans', { id: uid(), user_id: me.id, topic_id: p.topicId, target_date: p.target, minutes: p.minutes, status: statusIn[p.status], purpose: p.purpose ?? null, custom_purpose: p.customPurpose ?? null, created_at: new Date().toISOString(), completed_at: p.status === 'Completed' ? new Date().toISOString() : null }); return mapPlan(row); },
    async updatePlan(id, patch) { const me = await getProfile(); const old = await sb.one<any>('plans', `select=*&id=eq.${encodeURIComponent(id)}&user_id=eq.${me.id}`); if (!old) throw noRows('Plan item not found.'); const changes: any = {}; if (patch.target !== undefined) changes.target_date = patch.target; if (patch.minutes !== undefined) changes.minutes = patch.minutes; if (patch.status !== undefined) { changes.status = statusIn[patch.status]; changes.completed_at = patch.status === 'Completed' ? (old.completed_at ?? new Date().toISOString()) : null; } if (patch.purpose !== undefined) { changes.purpose = patch.purpose; changes.custom_purpose = patch.customPurpose ?? null; } const row = (await sb.update<any>('plans', `id=eq.${encodeURIComponent(id)}&user_id=eq.${me.id}`, changes))[0] ?? old; return mapPlan(row); },
    async deletePlan(id) { const me = await getProfile(); await sb.remove('plans', `id=eq.${encodeURIComponent(id)}&user_id=eq.${me.id}`); },
    async saveNote(note) { const me = await getProfile(); const now = new Date().toISOString(); const payload: any = { user_id: me.id, title: note.title, body: note.body, subject_id: note.subjectId ?? null, topic_id: note.topicId ?? null, plan_id: note.planId ?? null, updated_at: now }; if (note.id) { const row = (await sb.update<any>('notes', `id=eq.${encodeURIComponent(note.id)}&user_id=eq.${me.id}`, payload))[0]; if (!row) throw noRows('Note not found.'); return mapNote(row); } const row = await sb.insert<any>('notes', { id: uid(), ...payload, created_at: now }); return mapNote(row); },
    async deleteNote(id) { const me = await getProfile(); await sb.remove('notes', `id=eq.${encodeURIComponent(id)}&user_id=eq.${me.id}`); },
    async saveDraft(draft: SubjectDraft) { const me = await getProfile(); const data = { name: draft.name, branch: draft.branch, semester: draft.semester, description: draft.description, topics: draft.topics }; const row = await sb.upsert<any>('drafts', { id: draft.id, user_id: me.id, data: JSON.stringify(data), updated_at: new Date().toISOString() }, 'user_id,id'); return { id: row.id, ...JSON.parse(row.data), updatedAt: row.updated_at }; },
    async deleteDraft(id) { const me = await getProfile(); await sb.remove('drafts', `user_id=eq.${me.id}&id=eq.${encodeURIComponent(id)}`); },
    async getNotifications() { return api.getNotifications(); },
    async markNotification(id) { await sb.update('notifications', `id=eq.${encodeURIComponent(id)}`, { read: true }); },
    async markAllNotifications() { const me = await getProfile(); await sb.update('notifications', `user_id=eq.${me.id}`, { read: true }); },
    async getConversations() {
      const me = await getProfile();
      const convs = await sb.rows<any>('conversations', `select=*&or=(a_id.eq.${me.id},b_id.eq.${me.id})&order=last_at.desc`);
      const people = await getPeople(); const peopleById = new Map(people.map(p => [p.user_id, p]));
      const result: Conversation[] = [];
      for (const c of convs) {
        const peerId = c.a_id === me.id ? c.b_id : c.a_id; const peer = peopleById.get(peerId);
        const msgs = await sb.rows<any>('messages', `select=*&conversation_id=eq.${encodeURIComponent(c.id)}&order=created_at.asc&limit=100`);
        const incoming = msgs.filter(m => m.sender_id !== me.id && !m.read_at);
        if (incoming.length) await sb.update('messages', `conversation_id=eq.${encodeURIComponent(c.id)}&sender_id=neq.${me.id}&read_at=is.null`, { delivered_at: new Date().toISOString() }, 'id');
        const blockRows = await sb.rows<any>('blocks', `select=blocker_id,blocked_id&or=(and(blocker_id.eq.${me.id},blocked_id.eq.${peerId}),and(blocker_id.eq.${peerId},blocked_id.eq.${me.id}))`);
        result.push({ id: c.id, seniorId: peer?.pid ?? '', draft: '', unread: incoming.length, blocked: blockRows.length > 0, peer: { id: peer?.pid ?? '', name: peer?.name ?? 'Student', level: levelLabel(peer?.account_type) ?? 'Student', branch: peer?.branch ?? peer?.department ?? '' }, messages: msgs.map(m => ({ id: m.id, from: m.sender_id === me.id ? 'me' : 'them', text: m.body, at: m.created_at, ...(m.sender_id === me.id ? { deliveryStatus: m.read_at ? 'SEEN' : m.delivered_at ? 'DELIVERED' : 'SENT' } : {}) })) });
      }
      return result;
    },
    async startConversation(seniorId, text) { const me = await getProfile(); const peer = await sb.one<any>('profile_directory', `select=*&pid=eq.${encodeURIComponent(seniorId)}&limit=1`); if (!peer || !peer.is_public || !peer.available || (peer.semester ?? 0) < 3 || peer.user_id === me.id) throw noRows('This student is not currently available to help.'); const blockers = await sb.rows<any>('blocks', `select=blocker_id,blocked_id&or=(and(blocker_id.eq.${me.id},blocked_id.eq.${peer.user_id}),and(blocker_id.eq.${peer.user_id},blocked_id.eq.${me.id}))`); if (blockers.length) throw new ApiError(403, 'You cannot message this person.'); const a = Math.min(me.id, peer.user_id), b = Math.max(me.id, peer.user_id); let conv = await sb.one<any>('conversations', `select=*&a_id=eq.${a}&b_id=eq.${b}`); if (!conv) conv = await sb.insert<any>('conversations', { id: uid(), a_id: a, b_id: b, created_at: new Date().toISOString(), last_at: new Date().toISOString() }); await sb.insert('messages', { id: uid(), conversation_id: conv.id, sender_id: me.id, body: text.trim(), created_at: new Date().toISOString() });  return (await server.getConversations()).find(c => c.id === conv.id)!; },
    async sendMessage(id, text) { const me = await getProfile(); const conv = await sb.one<any>('conversations', `select=*&id=eq.${encodeURIComponent(id)}`); if (!conv) throw noRows('Conversation not found.'); const peerId = conv.a_id === me.id ? conv.b_id : conv.a_id; const blocks = await sb.rows<any>('blocks', `select=blocker_id&or=(and(blocker_id.eq.${me.id},blocked_id.eq.${peerId}),and(blocker_id.eq.${peerId},blocked_id.eq.${me.id}))`); if (blocks.length) throw new ApiError(403, 'You cannot message this person.'); await sb.insert('messages', { id: uid(), conversation_id: id, sender_id: me.id, body: text.trim(), created_at: new Date().toISOString() });  },
    async markConversationRead(id) { const me = await getProfile(); const now = new Date().toISOString(); await sb.update('messages', `conversation_id=eq.${encodeURIComponent(id)}&sender_id=neq.${me.id}&read_at=is.null`, { read_at: now, delivered_at: now }); await sb.update('notifications', `user_id=eq.${me.id}&ref=eq.${encodeURIComponent(`conv:${id}`)}`, { read: true }); },
    async blockUser(userId) { const me = await getProfile(); const p = await sb.one<any>('profile_directory', `select=user_id&pid=eq.${encodeURIComponent(userId)}`); if (!p) throw noRows('User not found.'); const existing = await sb.one<any>('blocks', `select=blocker_id&blocker_id=eq.${me.id}&blocked_id=eq.${p.user_id}`); if (!existing) await sb.insert('blocks', { blocker_id: me.id, blocked_id: p.user_id, created_at: new Date().toISOString() }); },
    async getBlockedUsers() { const me = await getProfile(); const rows = await sb.rows<any>('blocks', `select=blocked_id&blocker_id=eq.${me.id}`); const people = await getPeople(); const byId = new Map(people.map(p => [p.user_id, p])); return rows.map(r => byId.get(r.blocked_id)).filter(Boolean).map(p => ({ id: p.pid, name: p.name })); },
    async unblockUser(userId) { const me = await getProfile(); const p = await sb.one<any>('profile_directory', `select=user_id&pid=eq.${encodeURIComponent(userId)}`); if (p) await sb.remove('blocks', `blocker_id=eq.${me.id}&blocked_id=eq.${p.user_id}`); },
    async reportMessage(messageId, reason) { const me = await getProfile(); const message = await sb.one<any>('messages', `select=id&id=eq.${encodeURIComponent(messageId)}&limit=1`); if (!message) throw noRows('Message not found.'); await sb.insert('reports', { id: uid(), reporter_id: me.id, kind: 'message', target_id: messageId, reason, created_at: new Date().toISOString() }); },
    async saveTheme(theme) { const me = await getProfile(); await sb.update('profiles', `id=eq.${me.id}`, { theme }); },
    async adminMetrics(): Promise<Metrics> { const [users, subjects, topics, ratings, pending, reports] = await Promise.all([sb.rows<any>('profiles','select=id,role,account_type'),sb.rows<any>('subjects','select=id,status'),sb.rows<any>('topics','select=id,name'),sb.rows<any>('ratings','select=topic_id,importance,difficulty,exam,interview'),sb.rows<any>('subjects','select=id&status=eq.PENDING_REVIEW'),sb.rows<any>('reports','select=id&status=eq.OPEN')]); const byTopic = new Map<string, Rating[]>(); ratings.forEach(r => { const list=byTopic.get(r.topic_id)??[]; list.push({id:'',topicId:r.topic_id,userId:'',importance:r.importance,difficulty:r.difficulty,exam:r.exam,interview:r.interview,advice:'',mistakes:'',at:'',level:'Junior'}); byTopic.set(r.topic_id,list); }); const topTopics = topics.map(t => ({id:t.id,name:t.name,s:summarize(byTopic.get(t.id)??[])})).filter(x=>x.s && x.s.n>=3).sort((a,b)=>(b.s?.score??0)-(a.s?.score??0)).slice(0,5).map(x=>({id:x.id,name:x.name,score:x.s!.score,label:x.s!.level,ratings:x.s!.n})); return { users:users.filter(u=>u.role==='STUDENT').length,juniors:users.filter(u=>u.account_type==='JUNIOR').length,seniors:users.filter(u=>u.account_type==='SENIOR').length,candidates:users.filter(u=>u.account_type==='CANDIDATE').length,admins:users.filter(u=>u.role==='ADMIN').length,subjects:subjects.length,topics:topics.length,ratings:ratings.length,pendingSubjects:pending.length,openReports:reports.length,topTopics }; },
    async adminUsers() { const rows=await sb.rows<any>('profiles','select=*&order=created_at.desc&limit=500'); return rows.map(p=>({id:p.pid,name:p.name,email:p.email,role:p.role,accountType:levelLabel(p.account_type),semester:p.semester,createdAt:p.created_at})); },
    async adminReports() { const rows=await sb.rows<any>('reports','select=*&order=created_at.desc&limit=200'); return rows.map(r=>({id:r.id,target:`${r.kind}: ${r.target_id}`,reason:r.reason,status:r.status==='OPEN'?'Open':'Resolved'})); },
    async adminResolveReport(id) { const me=await getProfile(); await sb.update('reports',`id=eq.${encodeURIComponent(id)}`,{status:'RESOLVED',resolved_by:me.id,resolved_at:new Date().toISOString()}); },
    async adminPending() { const rows=await sb.rows<any>('subjects','select=*,profiles!subjects_created_by_fkey(name)&status=eq.PENDING_REVIEW'); return Promise.all(rows.map(async s=>({id:s.id,name:s.name,branch:s.department,semester:s.semester,owner:s.profiles?.name??'Unknown',topics:(await sb.rows<any>('topics',`select=id&subject_id=eq.${encodeURIComponent(s.id)}`)).length}))); },
    async adminApprove(id) { await sb.update('subjects',`id=eq.${encodeURIComponent(id)}&status=eq.PENDING_REVIEW`,{status:'PUBLISHED'}); },
    async adminReject(id) { await sb.remove('subjects',`id=eq.${encodeURIComponent(id)}&status=eq.PENDING_REVIEW`); },
    async getTopicSummary(id) { const rows=await sb.rows<any>('ratings',`select=*&topic_id=eq.${encodeURIComponent(id)}`); const people=await getPeople(); const byId=new Map(people.map(p=>[p.user_id,p])); const mapped=rows.map(r=>mapRating(r,{id:r.user_id},byId)); return ratingSummary(mapped); },
    async getTopicSummaries() { const rows=await sb.rows<any>('ratings','select=*'); const people=await getPeople(); const byId=new Map(people.map(p=>[p.user_id,p])); const groups=new Map<string,Rating[]>(); rows.forEach(r=>{const list=groups.get(r.topic_id)??[];list.push(mapRating(r,{id:r.user_id},byId));groups.set(r.topic_id,list)}); return Object.fromEntries([...groups].map(([id,items])=>[id,ratingSummary(items)])); },
    async getSeniorProfile(id): Promise<SeniorProfileData> {
      const viewer = await getProfile();
      const profile = await sb.one<any>('profile_directory', `select=*&pid=eq.${encodeURIComponent(id)}&limit=1`);
      if (!profile || (!profile.is_public && profile.user_id !== viewer.id) || (!profile.available && profile.user_id !== viewer.id)) throw noRows('This senior profile is not available.');
      const [publishedSubjects, allSubjects, authoredTopics] = await Promise.all([
        sb.rows<any>('subjects', `select=id,name&created_by=eq.${profile.user_id}&status=eq.PUBLISHED`),
        sb.rows<any>('subjects', `select=id,status&created_by=eq.${profile.user_id}`),
        sb.rows<any>('topics', `select=id,subject_id&created_by=eq.${profile.user_id}`),
      ]);
      const publicSubjectIds = await sb.rows<any>('subjects', 'select=id&status=eq.PUBLISHED');
      const publicSubjectSet = new Set(publicSubjectIds.map(s => s.id));
      const authoredPublicTopics = authoredTopics.filter(t => publicSubjectSet.has(t.subject_id));
      const allPublicTopicIds = publicSubjectIds.length
        ? await sb.rows<any>('topics', 'select=id&subject_id=in.(' + publicSubjectIds.map(s => encodeURIComponent(s.id)).join(',') + ')')
        : [];
      const visibleTopicIds = new Set(allPublicTopicIds.map(t => t.id));
      const authoredRatings = await sb.rows<any>('ratings', `select=id,topic_id,advice,mistakes&user_id=eq.${profile.user_id}`);
      const visibleRatings = authoredRatings.filter(r => visibleTopicIds.has(r.topic_id));
      const helpfulVotesReceived = await sb.rest<number>('rpc/studyprior_senior_helpful_count', '', {
        method: 'POST', body: { _pid: profile.pid },
      });
      const stats = {
        subjectsSubmitted: allSubjects.length,
        subjectsPublished: publishedSubjects.length,
        subjectsPending: allSubjects.filter(s => s.status === 'PENDING_REVIEW').length,
        topicsSubmitted: authoredTopics.length,
        topicsPublished: authoredPublicTopics.length,
        ratingsSubmitted: visibleRatings.length,
        writtenExplanations: visibleRatings.filter(r => r.advice?.trim() || r.mistakes?.trim()).length,
        helpfulVotesReceived,
        totalPublishedContributions: publishedSubjects.length + authoredPublicTopics.length + visibleRatings.filter(r => r.advice?.trim() || r.mistakes?.trim()).length,
      };
      return {
        profile: {
          id: profile.pid, name: profile.name, accountType: levelLabel(profile.account_type) ?? 'Junior',
          branch: profile.branch ?? profile.department, department: profile.department, college: profile.college ?? '',
          semester: profile.semester, year: `Year ${Math.ceil((profile.semester ?? 1) / 2)}`,
          graduationYear: profile.graduation_year ?? 0, bio: profile.bio ?? '', available: profile.available,
          publicProfile: profile.is_public, joined: profile.created_at ? String(profile.created_at).slice(0, 10) : '',
          isOwnProfile: profile.user_id === viewer.id, subjects: publishedSubjects,
        },
        stats,
      };
    },
    async getSeniorFeed(id, offset=0, limit=20): Promise<SeniorFeedPage> {
      const [profile, viewer] = await Promise.all([
        sb.one<any>('profile_directory', `select=*&pid=eq.${encodeURIComponent(id)}&limit=1`),
        getProfile(),
      ]);
      if (!profile || (!profile.is_public && profile.user_id !== viewer.id) || (!profile.available && profile.user_id !== viewer.id)) throw noRows('This senior feed is not available.');
      const [subjects, allTopics, ratings] = await Promise.all([
        sb.rows<any>('subjects', `select=*&created_by=eq.${profile.user_id}&status=eq.PUBLISHED`),
        sb.rows<any>('topics', `select=*&created_by=eq.${profile.user_id}`),
        sb.rows<any>('ratings', `select=*&user_id=eq.${profile.user_id}`),
      ]);
      const publicSubjects = await sb.rows<any>('subjects', 'select=id&status=eq.PUBLISHED');
      const publicSubjectIds = new Set(publicSubjects.map(s => s.id));
      const topics = allTopics.filter(t => publicSubjectIds.has(t.subject_id));
      const topicMap = new Map(topics.map(t => [t.id, t]));
      const items: any[] = [];
      subjects.forEach(s => items.push({ id:s.id,type:'subject',title:s.name,body:s.description??'',subtitle:'Published subject',subjectId:s.id,createdAt:s.created_at,helpfulCount:0,isHelpful:false }));
      topics.forEach(t => items.push({ id:t.id,type:'topic',title:t.name,body:t.description??'',subtitle:'Topic contribution',subjectId:t.subject_id,topicId:t.id,createdAt:t.created_at,helpfulCount:0,isHelpful:false }));
      ratings.filter(r => topicMap.has(r.topic_id) && (r.advice?.trim() || r.mistakes?.trim())).forEach(r => items.push({ id:r.id,type:'rating',title:'Written feedback',body:r.advice||r.mistakes,subtitle:'Written feedback',subjectId:topicMap.get(r.topic_id).subject_id,topicId:r.topic_id,createdAt:r.updated_at,helpfulCount:0,isHelpful:false,advice:r.advice,mistakes:r.mistakes,ratings:{importance:r.importance,difficulty:r.difficulty,exam:r.exam,interview:r.interview} }));
      items.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
      const withStats = await Promise.all(items.map(async item => {
        const contribution = await sb.rest<{ helpfulCount: number; isHelpful: boolean }>('rpc/studyprior_contribution_stats', '', {
          method: 'POST', body: { _type: item.type, _id: item.id },
        });
        return { ...item, helpfulCount: contribution.helpfulCount, isHelpful: contribution.isHelpful };
      }));
      return { items:withStats.slice(offset,offset+limit),total:withStats.length,offset,limit,hasMore:offset+limit<withStats.length };
    },
    async setContributionHelpful(type: ContributionType, id: string, on: boolean) {
      const result = await sb.rest<any>('rpc/studyprior_toggle_helpful', '', {
        method: 'POST', body: { _type: type, _id: id, _on: on },
      });
      return result as { helpful: boolean; helpfulCount: number; isHelpful: boolean };
    },
    async askEveryone(input) {
      const result = await sb.rest<any>('rpc/studyprior_ask_everyone', '', {
        method: 'POST', body: { _text: input.text.trim(), _mode: input.mode },
      });
      return result as { mode: 'PRIVATE' | 'GROUP'; deliveredTo: number; conversationIds?: string[]; groupId?: string };
    },
    async getAskGroups(): Promise<AskGroup[]> {
      const me = await getProfile();
      const members = await sb.rows<any>('ask_group_members', `select=*&user_id=eq.${me.id}`);
      if (!members.length) return [];
      const groupIds = members.map(m => m.group_id);
      const [groups, allMembers, messages, people] = await Promise.all([
        sb.rows<any>('ask_groups', `select=*&id=in.(${groupIds.map(encodeURIComponent).join(',')})`),
        sb.rows<any>('ask_group_members', `select=*&group_id=in.(${groupIds.map(encodeURIComponent).join(',')})`),
        sb.rows<any>('ask_group_messages', `select=*&group_id=in.(${groupIds.map(encodeURIComponent).join(',')})&order=created_at.desc`),
        getPeople(),
      ]);
      const byId = new Map(people.map(p => [p.user_id, p]));
      return members.flatMap(m => {
        const g = groups.find(x => x.id === m.group_id);
        if (!g) return [];
        const asker: any = byId.get(g.asker_id);
        const unread = messages.filter(x => x.group_id === g.id && x.sender_id !== me.id && (!m.last_read_at || x.created_at > m.last_read_at)).length;
        return [{ id: g.id, question: g.question, createdAt: g.created_at, lastAt: g.last_at,
          asker: { id: asker?.pid ?? '', name: asker?.name ?? 'Student' }, memberType: m.member_type,
          memberCount: allMembers.filter(x => x.group_id === g.id).length, unread }];
      }).sort((a,b) => b.lastAt.localeCompare(a.lastAt));
    },
    async getAskGroup(id): Promise<AskGroupDetail> {
      const [g, members, messages, people, me] = await Promise.all([
        sb.one<any>('ask_groups', `select=*&id=eq.${encodeURIComponent(id)}&limit=1`),
        sb.rows<any>('ask_group_members', `select=*&group_id=eq.${encodeURIComponent(id)}`),
        sb.rows<any>('ask_group_messages', `select=*&group_id=eq.${encodeURIComponent(id)}&order=created_at.asc`),
        getPeople(), getProfile(),
      ]);
      if (!g) throw noRows('Discussion not found.');
      const byId = new Map(people.map(p => [p.user_id, p]));
      const asker: any = byId.get(g.asker_id);
      const own = members.find(m => m.user_id === me.id);
      if (!own) throw noRows('Discussion not found.');
      const messageIds = messages.filter(m => m.sender_id !== me.id).map(m => m.id);
      if (messageIds.length) {
        await sb.update('ask_group_message_receipts', `recipient_id=eq.${me.id}&delivered_at=is.null&message_id=in.(${messageIds.map(encodeURIComponent).join(',')})`, { delivered_at: new Date().toISOString() });
      }
      const allMessageIds = messages.map(m => m.id);
      const receipts = allMessageIds.length
        ? await sb.rows<any>('ask_group_message_receipts', `select=*&message_id=in.(${allMessageIds.map(encodeURIComponent).join(',')})`)
        : [];
      return {
        id: g.id, question: g.question, createdAt: g.created_at, lastAt: g.last_at,
        asker: { id: asker?.pid ?? '', name: asker?.name ?? 'Student' },
        members: members.map(m => {
          const p: any = byId.get(m.user_id);
          return { id: p?.pid ?? '', name: p?.name ?? 'Student', accountType: levelLabel(p?.account_type) ?? 'Junior', semester: p?.semester ?? 1, memberType: m.member_type };
        }),
        messages: messages.map(m => {
          const p: any = byId.get(m.sender_id);
          const rs = receipts.filter(r => r.message_id === m.id);
          const deliveredCount = rs.filter(r => r.delivered_at).length;
          const seenCount = rs.filter(r => r.read_at).length;
          let deliveryStatus: MessageDeliveryStatus | undefined;
          if (m.sender_id === me.id && rs.length) {
            if (seenCount === rs.length) deliveryStatus = 'SEEN';
            else if (seenCount > 0) deliveryStatus = 'PARTIAL_SEEN';
            else if (deliveredCount === rs.length) deliveryStatus = 'DELIVERED';
            else if (deliveredCount > 0) deliveryStatus = 'PARTIAL_DELIVERED';
            else deliveryStatus = 'SENT';
          }
          return { id: m.id, senderId: p?.pid ?? '', senderName: p?.name ?? 'Student', mine: m.sender_id === me.id,
            text: m.body, at: m.created_at, ...(deliveryStatus ? { deliveryStatus, recipientCount: rs.length, deliveredCount, seenCount } : {}) };
        }),
        memberType: own.member_type,
      };
    },
    async sendAskGroupMessage(id, text) {
      const me = await getProfile();
      const row = await sb.insert<any>('ask_group_messages', { id: uid(), group_id: id, sender_id: me.id, body: text.trim(), created_at: new Date().toISOString() });
      const p = await sb.one<any>('profile_directory', `select=*&user_id=eq.${me.id}`);
      return { id: row.id, senderId: p?.pid ?? '', senderName: p?.name ?? '', mine: true, text: row.body, at: row.created_at };
    },
    async markAskGroupRead(id) {
      const me = await getProfile();
      const now = new Date().toISOString();
      await sb.update('ask_group_members', `group_id=eq.${encodeURIComponent(id)}&user_id=eq.${me.id}`, { last_read_at: now });
      const messages = await sb.rows<any>('ask_group_messages', `select=id&group_id=eq.${encodeURIComponent(id)}&sender_id=neq.${me.id}`);
      if (messages.length) {
        await sb.update('ask_group_message_receipts', `recipient_id=eq.${me.id}&message_id=in.(${messages.map(m => encodeURIComponent(m.id)).join(',')})`, { delivered_at: now, read_at: now });
      }
      await sb.update('notifications', `user_id=eq.${me.id}&ref=eq.${encodeURIComponent(`ask-group:${id}`)}`, { read: true });
    },
  };
  return { api, server, client: sb, isRecoverySession: () => sb.isRecoverySession() };
}