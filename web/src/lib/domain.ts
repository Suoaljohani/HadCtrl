// Domain types and labels shared by the website. They mirror the iOS app
// (HadCtrl/Domain, Core/Formatting.swift) so both clients say the same thing.
// Permission helpers only decide which buttons to show; the server RPCs enforce
// every rule again with the caller's real identity and membership.

export type Pair = readonly [ar: string, en: string];

export type OrgRole = "hospital_director" | "executive_viewer" | "system_admin" | "member";
export type DeptRole = "department_head" | "department_coordinator";

export type UserContext = {
  userId: string;
  displayName: string;
  jobTitle: string | null;
  mustChangePassword: boolean;
  organizationId: string;
  organizationName: string;
  timezone: string;
  isDemo: boolean;
  orgRoles: OrgRole[];
  departments: { id: string; nameAr: string; code: string; roles: DeptRole[] }[];
};

export const isDirector = (u: UserContext) => u.orgRoles.includes("hospital_director");
export const seesAll = (u: UserContext) =>
  u.orgRoles.some((r) => r === "hospital_director" || r === "executive_viewer" || r === "system_admin");
export const headsDept = (u: UserContext, id: string) =>
  u.departments.some((d) => d.id === id && d.roles.includes("department_head"));
export const memberOf = (u: UserContext, id: string) => u.departments.some((d) => d.id === id);

export const roleTitle = (u: UserContext): Pair => {
  if (u.orgRoles.includes("hospital_director")) return ["مدير المستشفى", "Hospital director"];
  if (u.orgRoles.includes("executive_viewer")) return ["مطّلع تنفيذي", "Executive viewer"];
  if (u.orgRoles.includes("system_admin")) return ["مسؤول النظام", "System admin"];
  if (u.departments.some((d) => d.roles.includes("department_head"))) return ["رئيس قسم", "Department head"];
  if (u.departments.some((d) => d.roles.includes("department_coordinator"))) return ["منسق قسم", "Department coordinator"];
  return ["موظف", "Staff member"];
};

// MARK: Periods

export type Period = { id: string; type: string; start: string; end: string; state: string };

// MARK: Dashboard

export type Verdict = "insufficient_data" | "provisional" | "final" | "complete_but_open";
export type Ratio = { numerator: number; denominator: number };
export type Snapshot = {
  generated_at: string;
  period_id: string;
  period_state: string;
  coverage: { coverage_pct: number; measured_score: number | null; verdict: Verdict; required_weight: number; covered_weight: number };
  readings: {
    goals_achieved: Ratio;
    indicators_updated: Ratio;
    reports_received: Ratio;
    tasks_completed: Ratio;
    achievements_approved: number;
    awaiting_my_decision: number;
  };
  actions: { kind: string; entity_type: string; entity_id: string; title: string | null; department_id: string; due_at: string | null }[];
  departments: { department_id: string; code: string; name_ar: string; open_tasks: number; overdue_tasks: number; reports_pending: number }[];
};

export const verdictTitle: Record<Verdict, Pair> = {
  insufficient_data: ["بيانات غير كافية للحكم", "Not enough data for a verdict"],
  provisional: ["حكم مؤقت", "Provisional"],
  final: ["نتيجة نهائية", "Final result"],
  complete_but_open: ["مكتملة والفترة مفتوحة", "Complete, period still open"],
};
export const verdictTone: Record<Verdict, Tone> = {
  insufficient_data: "neutral", provisional: "warn", final: "good", complete_but_open: "warn",
};

// MARK: Tasks

export type TaskStatus = "draft" | "assigned" | "acknowledged" | "in_progress" | "blocked" | "submitted" | "returned" | "completed" | "cancelled";
export type Priority = "low" | "normal" | "high" | "urgent";
export type TaskTransition = "assign" | "acknowledge" | "start" | "block" | "unblock" | "submit" | "approve" | "return" | "cancel" | "reassign";
export type Task = {
  id: string; department_id: string; title: string; description: string; status: TaskStatus; priority: Priority;
  assignee_id: string | null; creator_id: string; original_due_at: string | null; due_at: string | null;
  first_submitted_at: string | null; version: number;
};
export const TASK_COLUMNS = "id,department_id,title,description,status,priority,assignee_id,creator_id,original_due_at,due_at,first_submitted_at,version";

export type Tone = "good" | "warn" | "crit" | "info" | "neutral";

export const taskStatusTitle: Record<TaskStatus, Pair> = {
  draft: ["مسودة", "Draft"],
  assigned: ["مسندة", "Assigned"],
  acknowledged: ["مستلمة", "Acknowledged"],
  in_progress: ["قيد التنفيذ", "In progress"],
  blocked: ["متعثرة بعائق", "Blocked"],
  submitted: ["مرفوعة للاعتماد", "Submitted for approval"],
  returned: ["معادة للاستكمال", "Returned"],
  completed: ["مكتملة", "Completed"],
  cancelled: ["ملغاة", "Cancelled"],
};
export const taskStatusTone = (s: TaskStatus): Tone =>
  s === "completed" ? "good" : s === "blocked" || s === "returned" ? "warn" : s === "cancelled" || s === "draft" ? "neutral" : "info";
export const taskLifecycleStep = (s: TaskStatus): number | null =>
  ({ assigned: 0, acknowledged: 1, in_progress: 2, blocked: 2, returned: 2, submitted: 3, completed: 4 } as Record<string, number>)[s] ?? null;
export const taskLifecycleTitles: Pair[] = [["مسندة", "Assigned"], ["مستلمة", "Received"], ["قيد التنفيذ", "In progress"], ["مرفوعة", "Submitted"], ["مكتملة", "Completed"]];

export const transitionTitle: Record<TaskTransition, Pair> = {
  assign: ["إسناد", "Assign"],
  acknowledge: ["تأكيد الاستلام", "Acknowledge"],
  start: ["بدء التنفيذ", "Start work"],
  block: ["تسجيل عائق", "Report a blocker"],
  unblock: ["استئناف", "Resume"],
  submit: ["رفع الإنجاز", "Submit"],
  approve: ["اعتماد", "Approve"],
  return: ["إعادة للاستكمال", "Return"],
  cancel: ["إلغاء المهمة", "Cancel task"],
  reassign: ["إعادة إسناد", "Reassign"],
};
export const transitionNeedsNote = (t: TaskTransition) => t === "block" || t === "return" || t === "cancel" || t === "reassign";

export const priorityTitle: Record<Priority, Pair> = {
  low: ["منخفضة", "Low"], normal: ["عادية", "Normal"], high: ["عالية", "High"], urgent: ["عاجلة", "Urgent"],
};

const WITH_ASSIGNEE: TaskStatus[] = ["assigned", "acknowledged", "in_progress", "blocked", "returned"];
/** Overdue is computed, never stored (spec §12). */
export const isOverdue = (t: Task, now = Date.now()) =>
  !!t.due_at && WITH_ASSIGNEE.includes(t.status) && new Date(t.due_at).getTime() < now;
export const isOpen = (t: Task) => t.status !== "completed" && t.status !== "cancelled";

/** Same rules as TaskItem.availableTransitions in the iOS app. */
export function availableTransitions(t: Task, u: UserContext): TaskTransition[] {
  const isAssignee = t.assignee_id === u.userId;
  const heads = headsDept(u, t.department_id);
  const director = isDirector(u);
  const canApprove = !isAssignee && (director || (t.creator_id === u.userId && heads));
  const manage: TaskTransition[] = [];
  if (director || heads) manage.push("reassign");
  if (director || (t.creator_id === u.userId && heads)) manage.push("cancel");
  switch (t.status) {
    case "draft": return t.creator_id === u.userId ? ["assign", "cancel"] : [];
    case "assigned": return [...(isAssignee ? (["acknowledge", "start", "submit"] as TaskTransition[]) : []), ...manage];
    case "acknowledged": return [...(isAssignee ? (["start", "submit", "block"] as TaskTransition[]) : []), ...manage];
    case "in_progress": return [...(isAssignee ? (["submit", "block"] as TaskTransition[]) : []), ...manage];
    case "blocked": return [...(isAssignee || director ? (["unblock"] as TaskTransition[]) : []), ...manage];
    case "returned": return [...(isAssignee ? (["start", "submit"] as TaskTransition[]) : []), ...manage];
    case "submitted": return [...(canApprove ? (["approve", "return"] as TaskTransition[]) : []), ...manage];
    default: return [];
  }
}

// MARK: Reports

export type ReportStatus = "not_submitted" | "submitted" | "under_review" | "returned" | "approved" | "waived";
export type Report = {
  id: string; department_id: string; period_id: string; template_version_id: string; due_at: string; status: ReportStatus;
  first_submitted_at: string | null; waiver_reason: string | null; latest_revision_id: string | null; version: number;
};
export const REPORT_COLUMNS = "id,department_id,period_id,template_version_id,due_at,status,first_submitted_at,waiver_reason,latest_revision_id,version";
export const reportStatusTitle: Record<ReportStatus, Pair> = {
  not_submitted: ["لم يُسلّم", "Not submitted"],
  submitted: ["مُسلّم", "Received"],
  under_review: ["بانتظار المراجعة", "Under review"],
  returned: ["معاد للاستكمال", "Returned"],
  approved: ["معتمد", "Approved"],
  waived: ["معفى", "Waived"],
};
export const reportStatusTone = (s: ReportStatus): Tone =>
  s === "approved" ? "good" : s === "returned" || s === "not_submitted" ? "warn" : s === "waived" ? "neutral" : "info";
export const reportLifecycleStep = (s: ReportStatus): number | null =>
  ({ not_submitted: 0, returned: 0, submitted: 1, under_review: 2, approved: 3 } as Record<string, number>)[s] ?? null;
export const reportLifecycleTitles: Pair[] = [["إعداد", "Drafting"], ["مُسلّم", "Received"], ["مراجعة", "Review"], ["معتمد", "Approved"]];
export const canDecideReport = (r: Report, u: UserContext) =>
  isDirector(u) && !memberOf(u, r.department_id) && (r.status === "submitted" || r.status === "under_review");

// MARK: Indicators

export type MeasurementStatus = "draft" | "submitted" | "returned" | "approved" | "superseded";
export type Measurement = {
  id: string; definition_version_id: string; revision: number; status: MeasurementStatus; value: number | null;
  numerator: number | null; denominator: number | null; not_applicable_reason: string | null; source_note: string | null;
  entered_by: string; submitted_at: string | null; approved_at: string | null; version: number;
};
export type IndicatorVersion = {
  id: string; definition_id: string; revision: number; measurement_type: string; unit: string; direction: string;
  target: number | null; weight: number | null; valid_from: string; approved_at: string | null;
};
export type IndicatorRow = {
  id: string; department_id: string; code: string; title: string; description: string;
  version: IndicatorVersion | null; approved: Measurement | null; latest: Measurement | null; pending: Measurement | null;
};
export const measurementStatusTitle: Record<MeasurementStatus, Pair> = {
  draft: ["مسودة", "Draft"], submitted: ["بانتظار الاعتماد", "Awaiting approval"], returned: ["معادة", "Returned"],
  approved: ["معتمدة", "Approved"], superseded: ["مستبدلة", "Superseded"],
};

/** Actual value of a reading, the same as IndicatorScoring.actual: no value is never zero. */
export function readingActual(m: Measurement | null, isRatio: boolean): number | null {
  if (!m || m.not_applicable_reason) return null;
  if (isRatio) {
    if (m.numerator == null || m.denominator == null || m.denominator <= 0 || m.numerator < 0) return null;
    return (m.numerator / m.denominator) * 100;
  }
  return m.value;
}

export function indicatorMeetsTarget(row: IndicatorRow): boolean | null {
  const v = row.version;
  if (!v || v.target == null) return null;
  const a = readingActual(row.approved, v.measurement_type === "ratio");
  if (a == null) return null;
  return v.direction === "lower_is_better" ? a <= v.target : a >= v.target;
}

// MARK: Goals

export type GoalLifecycle = "draft" | "active" | "completion_pending" | "completed" | "cancelled" | "archived";
export type Goal = {
  id: string; department_id: string; owner_id: string | null; title: string; description: string; lifecycle: GoalLifecycle;
  priority: Priority; start_at: string | null; due_at: string | null; measurement_type: string; version: number;
};
export const GOAL_COLUMNS = "id,department_id,owner_id,title,description,lifecycle,priority,start_at,due_at,measurement_type,version";
export const goalLifecycleTitle: Record<GoalLifecycle, Pair> = {
  draft: ["مسودة", "Draft"], active: ["نشط", "Active"], completion_pending: ["بانتظار اعتماد الإقفال", "Completion pending"],
  completed: ["مكتمل", "Completed"], cancelled: ["ملغى", "Cancelled"], archived: ["مؤرشف", "Archived"],
};
export const goalTone = (g: GoalLifecycle): Tone =>
  g === "completed" ? "good" : g === "completion_pending" ? "warn" : g === "active" ? "info" : "neutral";

// MARK: Achievements

export type AchievementStatus = "draft" | "submitted" | "approved" | "returned" | "rejected";
export type Achievement = {
  id: string; department_id: string; period_id: string; title: string; description: string; impact_text: string;
  beneficiary: string | null; linked_task_id: string | null; status: AchievementStatus; created_by: string;
  submitted_at: string | null; approved_at: string | null; version: number;
};
export const ACHIEVEMENT_COLUMNS = "id,department_id,period_id,title,description,impact_text,beneficiary,linked_task_id,status,created_by,submitted_at,approved_at,version";
export const achievementStatusTitle: Record<AchievementStatus, Pair> = {
  draft: ["مسودة", "Draft"], submitted: ["بانتظار الاعتماد", "Awaiting approval"], approved: ["معتمد", "Approved"],
  returned: ["معاد للاستكمال", "Returned"], rejected: ["مرفوض", "Rejected"],
};
export const achievementTone = (s: AchievementStatus): Tone =>
  s === "approved" ? "good" : s === "returned" ? "warn" : s === "rejected" ? "crit" : s === "submitted" ? "info" : "neutral";
export const canDecideAchievement = (a: Achievement, u: UserContext) =>
  isDirector(u) && !memberOf(u, a.department_id) && a.created_by !== u.userId && a.status === "submitted";

// MARK: Notifications

export type Notification = { id: string; event_type: string; entity_type: string; entity_id: string; read_at: string | null; created_at: string };
export const eventTitle: Record<string, Pair> = {
  task_assigned: ["أُسندت إليك مهمة", "A task was assigned to you"],
  task_submitted: ["مهمة مرفوعة بانتظار اعتمادك", "A task awaits your approval"],
  task_returned: ["أُعيدت مهمتك للاستكمال", "Your task was returned"],
  task_completed: ["اعتُمدت مهمتك", "Your task was approved"],
  task_due_soon: ["مهمة يقترب موعدها", "A task is due soon"],
  task_overdue: ["مهمة تجاوزت موعدها", "A task is overdue"],
  report_due_soon: ["تقرير يقترب موعده", "A report is due soon"],
  report_overdue: ["تقرير تجاوز موعده", "A report is overdue"],
  report_returned: ["أُعيد التقرير للاستكمال", "A report was returned"],
  report_approved: ["اعتُمد التقرير", "A report was approved"],
  report_submitted: ["تقرير بانتظار مراجعتك", "A report awaits your review"],
  extension_requested: ["طلب تمديد بانتظار قرارك", "An extension request awaits you"],
  extension_decided: ["صدر قرار طلب التمديد", "An extension request was decided"],
  achievement_decided: ["صدر قرار الإنجاز", "An achievement was decided"],
  decision_needed: ["قرار مطلوب منك", "A decision is needed"],
  measurement_submitted: ["قراءة مؤشر بانتظار اعتمادك", "An indicator reading awaits approval"],
  measurement_approved: ["اعتُمدت قراءة المؤشر", "An indicator reading was approved"],
  measurement_returned: ["أُعيدت قراءة المؤشر للقسم", "An indicator reading was returned"],
  goal_decided: ["صدر قرار بشأن الهدف", "A goal was decided"],
};

/** Web route for an entity, matching the app's deep links. */
export function entityHref(type: string, id: string): string | null {
  switch (type) {
    case "task": return `/app/execution/tasks/${id}`;
    case "report": case "report_instance": return `/app/reports/${id}`;
    case "achievement": return `/app/execution/achievements/${id}`;
    case "goal": return `/app/performance/goals/${id}`;
    case "measurement": case "indicator": return `/app/performance`;
    case "department": return `/app/departments/${id}`;
    default: return null;
  }
}

// MARK: Department-side permissions (mirror ReportDetail/IndicatorDetail/AchievementDetail.permissions)

const deptRoles = (u: UserContext, id: string) => u.departments.find((d) => d.id === id)?.roles ?? [];
export const canEditReport = (r: Report, u: UserContext) =>
  memberOf(u, r.department_id) && (r.status === "not_submitted" || r.status === "returned");
export const canSubmitReport = (r: Report, u: UserContext) =>
  deptRoles(u, r.department_id).includes("department_head") && (r.status === "not_submitted" || r.status === "returned");
export const canSubmitReading = (row: IndicatorRow, u: UserContext, periodState: string) =>
  deptRoles(u, row.department_id).includes("department_head") && !!row.version && !row.pending && !(periodState === "frozen" && !row.approved);
export const canEditAchievement = (a: Achievement, u: UserContext) =>
  memberOf(u, a.department_id) && (a.status === "draft" || a.status === "returned");
export const canSubmitAchievement = (a: Achievement, u: UserContext) =>
  deptRoles(u, a.department_id).includes("department_head") && (a.status === "draft" || a.status === "returned");
export const canRequestGoalCompletion = (g: Goal, u: UserContext) =>
  deptRoles(u, g.department_id).includes("department_head") && g.lifecycle === "active";
