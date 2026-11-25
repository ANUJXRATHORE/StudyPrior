import { yearLabel } from './domain/academic.mjs';
import { computeStreak } from './domain/streak.mjs';

export const today = () => new Date().toISOString().slice(0, 10);
export const levelLabel = l => (l === 'SENIOR' ? 'Senior' : l === 'JUNIOR' ? 'Junior' : l === 'CANDIDATE' ? 'Candidate' : null);
export const STATUS_OUT = { PLANNED: 'Planned', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' };
export const STATUS_IN = Object.fromEntries(Object.entries(STATUS_OUT).map(([k, v]) => [v, k]));
export const q = { all: (db, sql, ...p) => db.prepare(sql).all(...p), get: (db, sql, ...p) => db.prepare(sql).get(...p), run: (db, sql, ...p) => db.prepare(sql).run(...p) };
export const streakOf = (db, userId) => computeStreak(q.all(db, 'SELECT DISTINCT day FROM activity WHERE user_id = ?', userId).map(r => r.day), today());

/** The only shape in which a user leaves the server (allow-list). Admins have no semester or level. */
export function userDto(db, u) {
  return { id: u.pid, name: u.name, email: u.email, joined: u.created_at.slice(0, 10), department: u.department, branch: u.branch ?? '', college: u.college, enrollment: u.enrollment_number ?? '',
    enrollmentYear: u.enrollment_year ?? 0, graduationYear: u.graduation_year ?? 0, semester: u.semester ?? 0, bio: u.bio, available: !!u.available, publicProfile: !!u.public_profile,
    streak: streakOf(db, u.id), savedSubjectIds: q.all(db, 'SELECT subject_id FROM user_subjects WHERE user_id = ?', u.id).map(r => r.subject_id), role: u.role, level: levelLabel(u.account_type ?? u.level), accountType: levelLabel(u.account_type ?? u.level), accountTypeSelected: !!u.account_type_selected, theme: u.theme };
}
const authorFor = (row, viewerId) => row?.author_pid && (row.author_public_profile || Number(row.author_user_id) === Number(viewerId))
  ? { id: row.author_pid, name: row.author_name, ...(levelLabel(row.author_level) ? { level: levelLabel(row.author_level) } : {}) } : undefined;
export const subjectDto = (s, viewerId, author = authorFor(s, viewerId)) => ({ id: s.id, name: s.name, code: s.code ?? (s.created_by ? 'COMM' : ''), branch: s.department, semester: s.semester, status: s.status, description: s.description,
  community: s.created_by !== null, ...(s.created_by === viewerId ? { ownerId: 'me' } : {}), ...(author ? { author } : {}) });
export const unitDto = u => ({ id: u.id, subjectId: u.subject_id, name: u.name });
export const topicDto = (t, author = authorFor(t, undefined)) => ({ id: t.id, unitId: t.unit_id, subjectId: t.subject_id, name: t.name, description: t.description, ...(t.hours !== null ? { hours: t.hours } : {}), ...(author ? { author } : {}) });
export const ratingDto = (r, viewerId) => ({ id: r.id, topicId: r.topic_id, userId: r.pid, isMine: r.user_id === viewerId, importance: r.importance, difficulty: r.difficulty, exam: r.exam, interview: r.interview, importanceReason: r.importance_reason ?? '', advice: r.advice, mistakes: r.mistakes, at: r.updated_at.slice(0, 10), level: levelLabel(r.account_type ?? r.level), accountType: levelLabel(r.account_type ?? r.level) });
export const planDto = p => ({ id: p.id, topicId: p.topic_id, target: p.target_date, minutes: p.minutes, status: STATUS_OUT[p.status], ...(p.purpose ? { purpose: p.purpose } : {}), ...(p.custom_purpose ? { customPurpose: p.custom_purpose } : {}) });
export const noteDto = n => ({ id: n.id, title: n.title, body: n.body, ...(n.subject_id ? { subjectId: n.subject_id } : {}), ...(n.topic_id ? { topicId: n.topic_id } : {}), ...(n.plan_id ? { planId: n.plan_id } : {}), createdAt: n.created_at, updatedAt: n.updated_at });
export const notificationDto = n => ({ id: n.id, text: n.text, read: !!n.read, to: n.link, at: n.created_at });
export const seniorDto = (db, u) => ({ id: u.pid, name: u.name, accountType: levelLabel(u.account_type ?? u.level) ?? 'Junior', branch: u.branch ?? u.department, year: yearLabel(u.semester), semester: u.semester,
  // Directory subjects represent actual published contribution areas, not merely subjects the senior saved for personal study.
  subjects: q.all(db, `SELECT DISTINCT subject_id FROM (
    SELECT id subject_id FROM subjects WHERE created_by=? AND status='PUBLISHED'
    UNION SELECT t.subject_id FROM topics t JOIN subjects s ON s.id=t.subject_id WHERE t.created_by=? AND s.status='PUBLISHED'
  ) ORDER BY subject_id`, u.id, u.id).map(r => r.subject_id),
  // Count real, public academic contributions rather than only ratings. Detailed counts are returned by /seniors/:pid.
  contributions: Number(q.get(db, `SELECT
    (SELECT count(*) FROM subjects WHERE created_by=? AND status='PUBLISHED') +
    (SELECT count(*) FROM topics t JOIN subjects s ON s.id=t.subject_id WHERE t.created_by=? AND s.status='PUBLISHED') +
    (SELECT count(*) FROM ratings r JOIN topics t ON t.id=r.topic_id JOIN subjects s ON s.id=t.subject_id WHERE r.user_id=? AND s.status='PUBLISHED' AND (length(trim(r.advice))>0 OR length(trim(r.mistakes))>0)) c`, u.id, u.id, u.id).c), bio: u.bio, available: !!u.available });
/**
 * Batch version of seniorDto for catalog responses.
 * Uses one SQL statement for the full eligible directory instead of querying
 * every senior's subjects and contribution counts separately.
 */
export function seniorDtos(db, users, viewerId, minSemester = 3) {
  if (!Array.isArray(users) || users.length === 0) return [];

  const ids = users.map(user => user.id);
  const placeholders = ids.map(() => '?').join(', ');
  const rows = q.all(db, `
    WITH eligible_seniors AS (
      SELECT id, pid, name, account_type, level, branch, department,
             semester, bio, available
      FROM users
      WHERE id IN (${placeholders})
        AND role = 'STUDENT'
        AND semester >= ?
        AND available = 1
        AND public_profile = 1
        AND id <> ?
    ),
    published_subjects AS (
      SELECT s.created_by AS user_id, s.id AS subject_id
      FROM subjects s
      JOIN eligible_seniors e ON e.id = s.created_by
      WHERE s.status = 'PUBLISHED'
      UNION
      SELECT t.created_by AS user_id, t.subject_id
      FROM topics t
      JOIN subjects s ON s.id = t.subject_id
      JOIN eligible_seniors e ON e.id = t.created_by
      WHERE s.status = 'PUBLISHED'
    ),
    published_contributions AS (
      SELECT s.created_by AS user_id
      FROM subjects s
      JOIN eligible_seniors e ON e.id = s.created_by
      WHERE s.status = 'PUBLISHED'
      UNION ALL
      SELECT t.created_by AS user_id
      FROM topics t
      JOIN subjects s ON s.id = t.subject_id
      JOIN eligible_seniors e ON e.id = t.created_by
      WHERE s.status = 'PUBLISHED'
      UNION ALL
      SELECT r.user_id
      FROM ratings r
      JOIN topics t ON t.id = r.topic_id
      JOIN subjects s ON s.id = t.subject_id
      JOIN eligible_seniors e ON e.id = r.user_id
      WHERE s.status = 'PUBLISHED'
        AND (length(trim(r.advice)) > 0 OR length(trim(r.mistakes)) > 0)
    ),
    contribution_counts AS (
      SELECT user_id, COUNT(*) AS total
      FROM published_contributions
      GROUP BY user_id
    )
    SELECT e.id AS user_id, e.pid, e.name, e.account_type, e.level,
           e.branch, e.department, e.semester, e.bio, e.available,
           ps.subject_id,
           COALESCE(cc.total, 0) AS contributions
    FROM eligible_seniors e
    LEFT JOIN published_subjects ps ON ps.user_id = e.id
    LEFT JOIN contribution_counts cc ON cc.user_id = e.id
    ORDER BY e.name, ps.subject_id
  `, ...ids, minSemester, viewerId);

  const byId = new Map();
  for (const row of rows) {
    let item = byId.get(row.user_id);
    if (!item) {
      item = {
        id: row.pid,
        name: row.name,
        accountType: levelLabel(row.account_type ?? row.level) ?? 'Junior',
        branch: row.branch ?? row.department,
        year: yearLabel(row.semester),
        semester: row.semester,
        subjects: [],
        contributions: Number(row.contributions ?? 0),
        bio: row.bio,
        available: !!row.available
      };
      byId.set(row.user_id, item);
    }
    if (row.subject_id !== null && row.subject_id !== undefined) {
      item.subjects.push(row.subject_id);
    }
  }
  return [...byId.values()];
}

export const contributorDto = u => ({ id: u.pid, name: u.public_profile ? u.name : 'Hidden', level: levelLabel(u.account_type ?? u.level) ?? 'Junior', branch: u.public_profile ? (u.branch ?? u.department) : '', public: !!u.public_profile });