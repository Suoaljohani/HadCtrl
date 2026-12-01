// Parity tests: the website must apply the same rules as the iOS app
// (HadCtrlTests: SearchExportTests, task transition and scoring tests).
import { test } from "node:test";
import assert from "node:assert/strict";
import { csvCell } from "../src/lib/csv.ts";
import { availableTransitions, canDecideReport, indicatorMeetsTarget, isOverdue, readingActual, type Task, type UserContext, type Measurement, type Report } from "../src/lib/domain.ts";

const user = (over: Partial<UserContext> = {}): UserContext => ({
  userId: "u-me", displayName: "", jobTitle: null, mustChangePassword: false, organizationId: "o", organizationName: "",
  timezone: "Asia/Riyadh", isDemo: false, orgRoles: [], departments: [], ...over,
});
const task = (over: Partial<Task> = {}): Task => ({
  id: "t", department_id: "d1", title: "x", description: "", status: "assigned", priority: "normal", assignee_id: "u-a",
  creator_id: "u-c", original_due_at: null, due_at: null, first_submitted_at: null, version: 1, ...over,
});

test("§19 CSV guards text against formulas but keeps negative numbers", () => {
  assert.equal(csvCell("=SUM(A1:A9)"), "'=SUM(A1:A9)");
  assert.equal(csvCell("@cmd"), "'@cmd");
  assert.equal(csvCell("-5"), "-5");
  assert.equal(csvCell("-x"), "'-x");
});

test("§19 CSV quotes commas, quotes and line breaks", () => {
  assert.equal(csvCell("أ، ب, ج"), "\"أ، ب, ج\"");
  assert.equal(csvCell("قال \"نعم\""), "\"قال \"\"نعم\"\"\"");
  assert.equal(csvCell("سطر\nثانٍ"), "\"سطر\nثانٍ\"");
});

test("assignee can acknowledge, start and submit an assigned task; nobody else can", () => {
  assert.deepEqual(availableTransitions(task(), user({ userId: "u-a" })), ["acknowledge", "start", "submit"]);
  assert.deepEqual(availableTransitions(task(), user({ userId: "u-x" })), []);
});

test("D-07: the assignee never approves their own submitted task, even as director", () => {
  const t = task({ status: "submitted" });
  const director = user({ userId: "u-a", orgRoles: ["hospital_director"] });
  assert.ok(!availableTransitions(t, director).includes("approve"));
  const other = user({ userId: "u-d", orgRoles: ["hospital_director"] });
  assert.deepEqual(availableTransitions(t, other), ["approve", "return", "reassign", "cancel"]);
});

test("a head approves only tasks they created in their department", () => {
  const head = user({ userId: "u-c", departments: [{ id: "d1", nameAr: "", code: "", roles: ["department_head"] }] });
  assert.ok(availableTransitions(task({ status: "submitted" }), head).includes("approve"));
  assert.ok(!availableTransitions(task({ status: "submitted", creator_id: "u-z" }), head).includes("approve"));
});

test("missing data is not zero: no reading, zero denominator and N/A have no actual", () => {
  const m = (o: Partial<Measurement>): Measurement => ({ id: "m", definition_version_id: "v", revision: 1, status: "approved", value: null, numerator: null, denominator: null, not_applicable_reason: null, source_note: null, entered_by: "u", submitted_at: null, approved_at: null, version: 1, ...o });
  assert.equal(readingActual(null, false), null);
  assert.equal(readingActual(m({ numerator: 3, denominator: 0 }), true), null);
  assert.equal(readingActual(m({ value: 5, not_applicable_reason: "closed" }), false), null);
  assert.equal(readingActual(m({ numerator: 87, denominator: 100 }), true), 87);
  assert.equal(readingActual(m({ value: 0 }), false), 0);
});

test("lower-is-better targets compare the right way", () => {
  const row = (actual: number, dir: string) => ({
    id: "i", department_id: "d", code: "c", title: "t", description: "",
    version: { id: "v", definition_id: "i", revision: 1, measurement_type: "duration", unit: "min", direction: dir, target: 45, weight: 1, valid_from: "2026-01-01", approved_at: "x" },
    approved: { id: "m", definition_version_id: "v", revision: 1, status: "approved" as const, value: actual, numerator: null, denominator: null, not_applicable_reason: null, source_note: null, entered_by: "u", submitted_at: null, approved_at: null, version: 1 },
    latest: null, pending: null,
  });
  assert.equal(indicatorMeetsTarget(row(38, "lower_is_better")), true);
  assert.equal(indicatorMeetsTarget(row(38, "higher_is_better")), false);
});

test("§12 overdue is computed only while the task is with the assignee", () => {
  const past = new Date(Date.now() - 86400000).toISOString();
  assert.equal(isOverdue(task({ due_at: past })), true);
  assert.equal(isOverdue(task({ due_at: past, status: "submitted" })), false);
  assert.equal(isOverdue(task({ due_at: past, status: "completed" })), false);
});

test("a director who belongs to the department does not review its report", () => {
  const r: Report = { id: "r", department_id: "d1", period_id: "p", template_version_id: "v", due_at: "", status: "submitted", first_submitted_at: null, waiver_reason: null, latest_revision_id: "rv", version: 1 };
  assert.equal(canDecideReport(r, user({ orgRoles: ["hospital_director"] })), true);
  assert.equal(canDecideReport(r, user({ orgRoles: ["hospital_director"], departments: [{ id: "d1", nameAr: "", code: "", roles: [] }] })), false);
});
