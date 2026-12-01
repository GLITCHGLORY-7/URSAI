import type { DepartmentId, LearningEvaluation } from "@/types/ursai";

export interface LearningSummary {
  totalEvaluated: number;
  avgResponseSeconds: number;
  totalConflicts: number;
  fallbackRatePct: number;
  mostActivatedDepartments: Array<{ departmentId: DepartmentId; count: number }>;
  identifiedBottlenecks: string[];
  methodologyNote: string;
}

export function summarizeLearningEvaluations(
  evaluations: LearningEvaluation[]
): LearningSummary {
  if (evaluations.length === 0) {
    return {
      totalEvaluated: 0,
      avgResponseSeconds: 0,
      totalConflicts: 0,
      fallbackRatePct: 0,
      mostActivatedDepartments: [],
      identifiedBottlenecks: ["No completed simulations recorded yet."],
      methodologyNote:
        "Evaluates completed simulation metrics deterministically; does not train or modify AI model weights.",
    };
  }

  const totalResponse = evaluations.reduce((sum, e) => sum + e.responseTimeSeconds, 0);
  const totalConflicts = evaluations.reduce((sum, e) => sum + e.conflictsCount, 0);
  const fallbackCount = evaluations.filter((e) => e.fallbackUsed).length;

  const deptCounts = new Map<DepartmentId, number>();
  const bottleneckSet = new Set<string>();

  for (const ev of evaluations) {
    for (const d of ev.departmentsActivated) {
      deptCounts.set(d, (deptCounts.get(d) ?? 0) + 1);
    }
    for (const b of ev.bottlenecks) {
      bottleneckSet.add(b);
    }
  }

  const mostActivatedDepartments = Array.from(deptCounts.entries())
    .map(([departmentId, count]) => ({ departmentId, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    totalEvaluated: evaluations.length,
    avgResponseSeconds: Math.round(totalResponse / evaluations.length),
    totalConflicts,
    fallbackRatePct: Math.round((fallbackCount / evaluations.length) * 100),
    mostActivatedDepartments,
    identifiedBottlenecks:
      bottleneckSet.size > 0
        ? Array.from(bottleneckSet)
        : ["No recurring coordination bottlenecks observed in completed runs."],
    methodologyNote:
      "Evaluates completed simulation metrics deterministically; does not train or modify AI model weights.",
  };
}
