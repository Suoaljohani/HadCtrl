"use client";
// Data access for the website: the same tables (RLS-scoped SELECTs) and RPCs as
// the iOS app (docs/API_CONTRACTS.md). Every write is an RPC that checks identity,
// membership, expected version and request_id on the server; the browser never
// decides authorization and never holds a secret key.

import { supabase } from "./supabase/client";
import {
  ACHIEVEMENT_COLUMNS, GOAL_COLUMNS, REPORT_COLUMNS, TASK_COLUMNS,
  type Achievement, type Goal, type IndicatorRow, type IndicatorVersion, type Measurement, type Notification,
  type Pair, type Period, type Report, type Snapshot, type Task, type TaskTransition, type UserContext, type DeptRole, type OrgRole,
} from "./domain";

export class ApiError extends Error {
  constructor(public code: string, public detail: Record<string, unknown> | null, message: string) { super(message); }
  get title(): Pair {
    switch (this.code) {
      case "HC_VERSION_CONFLICT": return ["تغيّر السجل منذ فتحه — حدّث الصفحة ثم أعد المحاولة", "This record changed since you opened it — refresh and try again"];
      case "HC_FORBIDDEN": return ["لا تملك صلاحية هذا الإجراء", "You don't have permission for this action"];
      case "HC_NOT_FOUND": return ["السجل غير متاح لك", "This record isn't available to you"];
      case "HC_VALIDATION_FAILED": return ["تحقق من الحقول المطلوبة", "Check the required fields"];
      case "HC_PERIOD_FROZEN": return ["الفترة مقفلة ولا تقبل تعديلًا", "The period is closed for changes"];
      case "HC_MEMBERSHIP_INACTIVE": return ["عضويتك غير نشطة", "Your membership is inactive"];
      case "HC_AUTH_REQUIRED": return ["انتهت الجلسة — سجّل الدخول مجددًا", "Your session ended — sign in again"];
      case "HC_IMMUTABLE": return ["لا يمكن تعديل سجل معتمد", "An approved record can't be changed"];
      case "HC_ATTACHMENT_INCOMPLETE": return ["المرفقات غير مكتملة", "Attachments are incomplete"];
      case "network": return ["تعذر الاتصال بالخادم", "Couldn't reach the server"];
      default: return ["حدث خطأ غير متوقع", "Something went wrong"];
    }
  }
}

type PgError = { code?: string; message?: string; details?: string | null };

function toApiError(e: PgError | null | undefined): ApiError {
  const msg = e?.message ?? "";
  if (/^HC_[A-Z_]+$/.test(msg)) {
    let detail: Record<string, unknown> | null = null;
    try { detail = e?.details ? JSON.parse(e.details) : null; } catch { /* plain text */ }
    return new ApiError(msg, detail, msg);
  }
  if (e?.code === "PGRST301" || /JWT/i.test(msg)) return new ApiError("HC_AUTH_REQUIRED", null, msg);
  if (/fetch|network/i.test(msg)) return new ApiError("network", null, msg);
  return new ApiError(e?.code ?? "unknown", null, msg || "unknown");
}

async function rpc<T>(fn: string, params?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase().rpc(fn, params);
  if (error) throw toApiError(error);
  return data as T;
}

async function rows<T>(q: PromiseLike<{ data: unknown; error: PgError | null }>): Promise<T[]> {
  const { data, error } = await q;
  if (error) throw toApiError(error);
  return (data ?? []) as T[];
}

export const newRequestId = () => crypto.randomUUID();

// MARK: Session & context

type MyContextDTO = {
  user_id: string;
  profile: { display_name: string; job_title: string | null; must_change_password: boolean | null } | null;
  organizations: {
    organization_id: string; name_ar: string; timezone: string; is_demo: boolean; roles: string[];
    departments: { department_id: string; name_ar: string; code: string; roles: string[] }[];
  }[];
};

export async function myContext(): Promise<UserContext | null> {
  const dto = await rpc<MyContextDTO>("my_context");
  const org = dto.organizations?.[0];
  if (!org) return null;
  return {
    userId: dto.user_id,
    displayName: dto.profile?.display_name ?? "",
    jobTitle: dto.profile?.job_title ?? null,
    mustChangePassword: dto.profile?.must_change_password ?? false,
    organizationId: org.organization_id,
    organizationName: org.name_ar,
    timezone: org.timezone,
    isDemo: org.is_demo,
    orgRoles: org.roles as OrgRole[],
    departments: org.departments.map((d) => ({ id: d.department_id, nameAr: d.name_ar, code: d.code, roles: d.roles as DeptRole[] })),
  };
}

export async function signIn(email: string, password: string) {
  const { error } = await supabase().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw new ApiError(error.status === 400 ? "auth_invalid" : "network", null, error.message);
}

export async function changePassword(password: string) {
  const { error } = await supabase().auth.updateUser({ password });
  if (error) throw new ApiError("HC_VALIDATION_FAILED", null, error.message);
  await rpc("mark_password_changed");
}

export async function signOut() { await supabase().auth.signOut(); }

// MARK: Reference data

export type Department = { id: string; code: string; name_ar: string; category: string; archived_at: string | null };
export type Membership = { department_id: string; user_id: string; role: string; is_primary: boolean };

export const departments = () =>
  rows<Department>(supabase().from("departments").select("id,code,name_ar,category,archived_at").order("name_ar"));
export const memberships = () =>
  rows<Membership>(supabase().from("department_memberships").select("department_id,user_id,role,is_primary"));
export async function displayNames(ids: string[]): Promise<Record<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return {};
  const list = await rows<{ user_id: string; display_name: string }>(
    supabase().from("profiles").select("user_id,display_name").in("user_id", unique));
  return Object.fromEntries(list.map((p) => [p.user_id, p.display_name]));
}
export const periods = () =>
  rows<Period & { start_date: string; end_date: string }>(
    supabase().from("reporting_periods").select("id,type,start_date,end_date,state").order("start_date", { ascending: false }).limit(24),
  ).then((list) => list.map((p) => ({ id: p.id, type: p.type, start: p.start_date, end: p.end_date, state: p.state })));

// MARK: Dashboard

export const dashboard = (periodId: string) => rpc<Snapshot>("dashboard_snapshot", { p_period_id: periodId });

// MARK: Tasks

export const tasks = () => rows<Task>(supabase().from("tasks").select(TASK_COLUMNS).order("due_at", { ascending: true, nullsFirst: false }).limit(500));
export async function task(id: string): Promise<Task | null> {
  const list = await rows<Task>(supabase().from("tasks").select(TASK_COLUMNS).eq("id", id).limit(1));
  return list[0] ?? null;
}
export type TaskEvent = { id: number; event: string; actor_id: string | null; note: string | null; created_at: string; from_status: string | null; to_status: string | null };
export async function taskEvents(id: string): Promise<TaskEvent[]> {
  try {
    return await rows<TaskEvent>(supabase().from("task_events").select("id,event,actor_id,note,created_at,from_status,to_status").eq("task_id", id).order("created_at", { ascending: false }).limit(50));
  } catch { return []; }   // history is optional on older servers
}
export const transitionTask = (p: { taskId: string; version: number; transition: TaskTransition; note: string | null; requestId: string; newAssigneeId?: string | null }) =>
  rpc("transition_task", {
    p_task_id: p.taskId, p_expected_version: p.version, p_transition: p.transition, p_request_id: p.requestId, p_note: p.note,
    ...(p.newAssigneeId ? { p_new_assignee_id: p.newAssigneeId } : {}),
  });
export const createTask = (p: { departmentId: string; title: string; description: string; assigneeId: string | null; dueDate: string; priority: string; requestId: string }) =>
  rpc<{ task_id: string }>("create_task", {
    p_department_id: p.departmentId, p_title: p.title, p_request_id: p.requestId, p_assignee_id: p.assigneeId,
    p_due_date: p.dueDate, p_description: p.description, p_priority: p.priority,
  });

// MARK: Reports

export type ReportField = { key: string; label: string; required: boolean };
export type ReportRevision = { id: string; revision: number; state: string; content: Record<string, string>; version: number; submitted_at: string | null };
export type ReportReview = { id: string; revision_id: string; reviewer_id: string; decision: string; note: string | null; decided_at: string };

async function templateInfo(versionIds: string[]) {
  const ids = [...new Set(versionIds)];
  if (!ids.length) return {} as Record<string, { name: string; fields: ReportField[] }>;
  const versions = await rows<{ id: string; template_id: string; field_schema: { fields?: { key: string; label?: string; required?: boolean }[] } | null; required_fields: string[] | null }>(
    supabase().from("report_template_versions").select("id,template_id,field_schema,required_fields").in("id", ids));
  const templates = await rows<{ id: string; name_ar: string }>(
    supabase().from("report_templates").select("id,name_ar").in("id", [...new Set(versions.map((v) => v.template_id))]));
  const names = Object.fromEntries(templates.map((t) => [t.id, t.name_ar]));
  return Object.fromEntries(versions.map((v) => {
    const req = v.required_fields ?? [];
    const fields: ReportField[] = (v.field_schema?.fields ?? []).map((f) => ({ key: f.key, label: f.label ?? f.key, required: f.required ?? req.includes(f.key) }));
    for (const k of req) if (!fields.some((f) => f.key === k)) fields.push({ key: k, label: k, required: true });
    return [v.id, { name: names[v.template_id] ?? "—", fields }];
  }));
}

export async function reports(periodId: string) {
  const list = await rows<Report>(supabase().from("report_instances").select(REPORT_COLUMNS).eq("period_id", periodId).order("due_at").order("id").limit(200));
  const info = await templateInfo(list.map((r) => r.template_version_id));
  return list.map((r) => ({ ...r, templateName: info[r.template_version_id]?.name ?? "—" }));
}

export async function report(id: string) {
  const list = await rows<Report>(supabase().from("report_instances").select(REPORT_COLUMNS).eq("id", id).limit(1));
  const r = list[0];
  if (!r) return null;
  const info = (await templateInfo([r.template_version_id]))[r.template_version_id];
  const revisions = await rows<ReportRevision>(supabase().from("report_revisions").select("id,revision,state,content,version,submitted_at").eq("report_id", id).order("revision", { ascending: false }));
  const reviews = revisions.length
    ? await rows<ReportReview>(supabase().from("report_reviews").select("id,revision_id,reviewer_id,decision,note,decided_at").in("revision_id", revisions.map((v) => v.id)).order("decided_at", { ascending: false }))
    : [];
  const names = await displayNames(reviews.map((v) => v.reviewer_id));
  return { report: r, templateName: info?.name ?? "—", fields: info?.fields ?? [], revisions, reviews, names };
}

export const decideReport = (p: { reportId: string; revisionId: string; decision: "approved" | "returned"; version: number; note: string | null; requestId: string }) =>
  rpc("decide_report", { p_report_id: p.reportId, p_revision_id: p.revisionId, p_decision: p.decision, p_expected_version: p.version, p_request_id: p.requestId, p_note: p.note });

// MARK: Indicators

const VERSION_COLUMNS = "id,definition_id,revision,measurement_type,unit,direction,target,weight,valid_from,approved_at";
const MEASUREMENT_COLUMNS = "id,definition_version_id,revision,status,value,numerator,denominator,not_applicable_reason,source_note,entered_by,submitted_at,approved_at,version";

export async function indicators(period: Period): Promise<IndicatorRow[]> {
  const defs = await rows<{ id: string; department_id: string; code: string; title: string; description: string }>(
    supabase().from("indicator_definitions").select("id,department_id,code,title,description").eq("active", true).order("code").limit(200));
  if (!defs.length) return [];
  const versions = await rows<IndicatorVersion>(supabase().from("indicator_definition_versions").select(VERSION_COLUMNS).in("definition_id", defs.map((d) => d.id)));
  const periodEnd = period.end;
  // Applicable version: the latest approved one valid on or before the period end (IndicatorMath.applicableVersion).
  const applicable: Record<string, IndicatorVersion> = {};
  for (const v of versions) {
    if (!v.approved_at || v.valid_from.slice(0, 10) > periodEnd) continue;
    const cur = applicable[v.definition_id];
    if (!cur || v.valid_from > cur.valid_from) applicable[v.definition_id] = v;
  }
  const vids = Object.values(applicable).map((v) => v.id);
  const ms = vids.length
    ? await rows<Measurement>(supabase().from("indicator_measurements").select(MEASUREMENT_COLUMNS).eq("period_id", period.id).in("definition_version_id", vids).order("revision", { ascending: false }))
    : [];
  return defs.map((d) => {
    const v = applicable[d.id] ?? null;
    const mine = v ? ms.filter((m) => m.definition_version_id === v.id) : [];
    return {
      ...d, version: v,
      approved: mine.find((m) => m.status === "approved") ?? null,
      latest: mine[0] ?? null,
      pending: mine.find((m) => m.status === "submitted") ?? null,
    };
  });
}

export const decideMeasurement = (p: { measurementId: string; approve: boolean; version: number; note: string | null; requestId: string }) =>
  rpc("decide_measurement", { p_measurement_id: p.measurementId, p_decision: p.approve ? "approved" : "returned", p_expected_version: p.version, p_request_id: p.requestId, p_note: p.note });

// MARK: Goals

export const goals = () => rows<Goal>(supabase().from("goals").select(GOAL_COLUMNS).order("due_at", { ascending: true }).limit(300));
export async function goal(id: string) {
  const list = await rows<Goal>(supabase().from("goals").select(GOAL_COLUMNS).eq("id", id).limit(1));
  return list[0] ?? null;
}
export type GoalVersion = { id: string; goal_id: string; unit: string; baseline: number | null; target_value: number | null; approved_at: string | null };
export type Milestone = { id: string; goal_version_id: string; ordinal: number; title: string; completion_criterion: string | null; weight: number | null; completed_at: string | null; approved_by: string | null };
export async function goalDetail(id: string) {
  const list = await rows<Goal & { current_version_id: string | null; cancel_reason: string | null }>(
    supabase().from("goals").select(GOAL_COLUMNS + ",current_version_id,cancel_reason").eq("id", id).limit(1));
  const g = list[0];
  if (!g) return null;
  let version: GoalVersion | null = null;
  let milestones: Milestone[] = [];
  if (g.current_version_id) {
    version = (await rows<GoalVersion>(supabase().from("goal_versions").select("id,goal_id,unit,baseline,target_value,approved_at").eq("id", g.current_version_id).limit(1)))[0] ?? null;
    milestones = await rows<Milestone>(supabase().from("goal_milestones").select("id,goal_version_id,ordinal,title,completion_criterion,weight,completed_at,approved_by").eq("goal_version_id", g.current_version_id).order("ordinal"));
  }
  return { goal: g, version, milestones };
}
export type GoalDecision = "activate" | "return" | "complete" | "reject_completion" | "cancel";
export const decideGoal = (p: { goalId: string; decision: GoalDecision; version: number; note: string | null; requestId: string }) =>
  rpc("decide_goal", { p_goal_id: p.goalId, p_decision: p.decision, p_expected_version: p.version, p_request_id: p.requestId, p_note: p.note });

// MARK: Achievements

export const achievements = (periodId: string | null) => {
  let q = supabase().from("achievements").select(ACHIEVEMENT_COLUMNS);
  if (periodId) q = q.eq("period_id", periodId);
  return rows<Achievement>(q.order("created_at", { ascending: false }).limit(300));
};
export async function achievement(id: string) {
  const list = await rows<Achievement>(supabase().from("achievements").select(ACHIEVEMENT_COLUMNS).eq("id", id).limit(1));
  return list[0] ?? null;
}
export const decideAchievement = (p: { id: string; decision: "approved" | "returned" | "rejected"; version: number; note: string | null; requestId: string }) =>
  rpc("decide_achievement", { p_achievement_id: p.id, p_decision: p.decision, p_expected_version: p.version, p_request_id: p.requestId, p_note: p.note });

// MARK: Notifications

export const notifications = () =>
  rows<Notification>(supabase().from("notifications").select("id,event_type,entity_type,entity_id,read_at,created_at").order("created_at", { ascending: false }).limit(100));
export const markRead = (id: string) => rpc("mark_notification_read", { p_notification_id: id });
export const markAllRead = () => rpc("mark_all_notifications_read");

// MARK: Search (API-19; falls back to RLS-readable lists when the RPC is not deployed)

export type SearchHit = { id: string; title: string; subtitle: string; status: string | null; department_id?: string; period_id?: string };
export type SearchResults = Record<"departments" | "goals" | "tasks" | "reports" | "achievements" | "indicators", SearchHit[]>;

const normalizeAr = (s: string) =>
  s.replace(/[ً-ْٰـ]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").toLowerCase();

export async function search(query: string, periodId: string | null): Promise<SearchResults> {
  const { data, error } = await supabase().rpc("search_records", { p_query: query, p_period_id: periodId });
  if (!error) return data as SearchResults;
  if (error.code !== "PGRST202") throw toApiError(error);
  // Fallback: filter lists the caller can already read (RLS), same normalization.
  const q = normalizeAr(query.trim());
  const [ds, ts, gs, as] = await Promise.all([departments(), tasks(), goals(), achievements(periodId)]);
  const deptName = Object.fromEntries(ds.map((d) => [d.id, d.name_ar]));
  const hit = (s: string) => normalizeAr(s).includes(q);
  return {
    departments: ds.filter((d) => hit(d.name_ar) || d.code.toLowerCase().includes(q)).slice(0, 8).map((d) => ({ id: d.id, title: d.name_ar, subtitle: d.code, status: d.archived_at ? "archived" : "active" })),
    tasks: ts.filter((t) => hit(t.title)).slice(0, 8).map((t) => ({ id: t.id, title: t.title, subtitle: deptName[t.department_id] ?? "", status: t.status })),
    goals: gs.filter((g) => hit(g.title)).slice(0, 8).map((g) => ({ id: g.id, title: g.title, subtitle: deptName[g.department_id] ?? "", status: g.lifecycle })),
    achievements: as.filter((a) => hit(a.title)).slice(0, 8).map((a) => ({ id: a.id, title: a.title, subtitle: deptName[a.department_id] ?? "", status: a.status })),
    reports: [], indicators: [],
  };
}

// MARK: Handwritten signatures (API-18; optional until migration 001800 is applied)

let signaturesAvailable: boolean | null = null;
export async function signaturesEnabled(): Promise<boolean> {
  if (signaturesAvailable !== null) return signaturesAvailable;
  const { error } = await supabase().from("approval_signatures").select("id").limit(1);
  signaturesAvailable = !error || !(error.code === "PGRST205" || error.code === "42P01");
  return signaturesAvailable;
}

export async function sign(png: Blob, entityType: string, entityId: string, purpose: "approve" | "activate" | "complete", requestId: string) {
  const prepared = await rpc<{ id: string; path: string }>("prepare_signature", { p_entity_type: entityType, p_entity_id: entityId, p_purpose: purpose, p_request_id: requestId });
  const { error } = await supabase().storage.from("hadctrl-signatures").upload(prepared.path, png, { contentType: "image/png", upsert: false });
  if (error && !/duplicate|already exists/i.test(error.message)) throw new ApiError("network", null, error.message);
  // Same derived request id as the iOS app (a stable second key for the finalize step).
  await rpc("finalize_signature", { p_signature_id: prepared.id, p_request_id: derivedId(requestId, "s") });
}

/** Same as SupabaseAttachmentsRepository.derivedID: the last UUID byte XOR the suffix's ASCII code. */
function derivedId(base: string, suffix: string): string {
  const last = parseInt(base.slice(-2), 16) ^ suffix.charCodeAt(0);
  return base.slice(0, -2) + last.toString(16).padStart(2, "0");
}

// MARK: Department work: report drafts, indicator readings, achievements, goal completion

export const saveReportDraft = (p: { reportId: string; content: Record<string, string>; revisionVersion: number | null; requestId: string }) =>
  rpc<{ revision_id: string; revision: number; revision_version: number; report: { report_id: string; status: string; version: number } }>("save_report_draft", {
    p_report_id: p.reportId, p_content: p.content, p_request_id: p.requestId,
    ...(p.revisionVersion != null ? { p_expected_revision_version: p.revisionVersion } : {}),
  });
export const submitReport = (p: { reportId: string; draftRevisionId: string; version: number; requestId: string }) =>
  rpc("submit_report", { p_report_id: p.reportId, p_draft_revision_id: p.draftRevisionId, p_expected_version: p.version, p_request_id: p.requestId });

export const submitMeasurement = (p: {
  definitionVersionId: string; periodId: string; requestId: string; value?: number | null; numerator?: number | null; denominator?: number | null;
  notApplicableReason?: string | null; sourceNote?: string | null; correctionReason?: string | null;
}) => rpc<{ measurement_id: string }>("submit_measurement", {
  p_definition_version_id: p.definitionVersionId, p_period_id: p.periodId, p_request_id: p.requestId,
  p_value: p.value ?? null, p_numerator: p.numerator ?? null, p_denominator: p.denominator ?? null,
  p_not_applicable_reason: p.notApplicableReason || null, p_source_note: p.sourceNote || null, p_correction_reason: p.correctionReason || null,
});

export const saveAchievement = (p: {
  id: string | null; version: number | null; departmentId: string; periodId: string; title: string; description: string;
  impact: string; beneficiary: string | null; requestId: string;
}) => rpc<{ achievement_id: string; status: string; version: number }>("save_achievement", {
  p_department_id: p.departmentId, p_period_id: p.periodId, p_title: p.title, p_request_id: p.requestId,
  ...(p.id ? { p_achievement_id: p.id, p_expected_version: p.version } : {}),
  p_description: p.description, p_impact_text: p.impact, p_beneficiary: p.beneficiary || null,
});
export const submitAchievement = (p: { id: string; version: number; requestId: string }) =>
  rpc<{ achievement_id: string; version: number }>("submit_achievement", { p_achievement_id: p.id, p_expected_version: p.version, p_request_id: p.requestId });

export const requestGoalCompletion = (p: { goalId: string; version: number; note: string | null; requestId: string }) =>
  rpc("request_goal_completion", { p_goal_id: p.goalId, p_expected_version: p.version, p_request_id: p.requestId, p_note: p.note });
