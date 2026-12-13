import React, { useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { getDisplayAttendanceLabel } from '../../services/marksEvaluationService';
import {
  Card,
  CardContent,
  CardHeader,
  MarksBreakdownCard,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../ui';
import { Award, CheckCircle2, ClipboardList, FileCheck2, ShieldAlert } from 'lucide-react';

export const StudentMarksView: React.FC = () => {
  const { currentUser, experimentEvaluations, quizVivaMarks } = useApp();

  const myEvals = useMemo(
    () =>
      experimentEvaluations
        .filter((e) => e.studentId === currentUser?.id)
        .sort((a, b) => a.experimentNumber - b.experimentNumber),
    [experimentEvaluations, currentUser?.id]
  );

  const myQuizViva = useMemo(
    () => quizVivaMarks.filter((m) => m.studentId === currentUser?.id),
    [quizVivaMarks, currentUser?.id]
  );

  const stats = useMemo(() => {
    const finalized = myEvals.filter((e) => e.finalMarks !== null);
    const totalObtained = Math.round(finalized.reduce((sum, e) => sum + (e.finalMarks || 0), 0) * 10) / 10;
    const totalMax = finalized.reduce(
      (sum, e) => sum + (e.appliedMarksDistribution?.totalMarks || 30),
      0
    );
    const avgScore =
      finalized.length > 0 ? Math.round((totalObtained / finalized.length) * 10) / 10 : 0;
    const totalDeductions =
      Math.round(
        myEvals.reduce(
          (sum, e) =>
            sum + (e.pasteDeduction || 0) + (e.compilationDeduction || 0) + (e.makeupPenalty || 0),
          0
        ) * 10
      ) / 10;

    return {
      finalizedCount: finalized.length,
      totalObtained,
      totalMax,
      avgScore,
      totalDeductions,
    };
  }, [myEvals]);

  return (
    <div className="p-5 lg:p-7 max-w-7xl mx-auto space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Student Portal' }, { label: 'My Marks & Evaluation' }]}
        title="Laboratory Marks & Evaluation Breakdown"
        description={`${currentUser?.name || 'Student'} (${currentUser?.usn || ''}) · 30-mark evaluation rubric: Conduction (10) · Lab Record (10) · Viva / Quiz (10)`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Evaluated Labs"
          value={`${stats.finalizedCount} / ${myEvals.length}`}
          subtext="Finalized scorecards"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="blue"
        />
        <StatCard
          label="Average Score"
          value={stats.finalizedCount > 0 ? `${stats.avgScore} / 30` : 'Pending'}
          subtext="Across evaluated experiments"
          icon={<Award className="w-4 h-4" />}
          tone="purple"
        />
        <StatCard
          label="Total Obtained"
          value={stats.totalMax > 0 ? `${stats.totalObtained} / ${stats.totalMax}` : '0'}
          subtext="Cumulative lab marks"
          icon={<FileCheck2 className="w-4 h-4" />}
          tone="emerald"
        />
        <StatCard
          label="Total Deductions"
          value={stats.totalDeductions}
          subtext="Paste / compilation / makeup penalties"
          icon={<ShieldAlert className="w-4 h-4" />}
          tone={stats.totalDeductions > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* Detailed Experiment Breakdown Table */}
      <Card>
        <CardHeader
          title="Experiment-Wise 30-Mark Ledger"
          subtitle="Detailed breakdown of Conduction, Physical Record, Viva/Quiz, and policy deductions"
          icon={<ClipboardList className="w-4 h-4" />}
        />
        <CardContent>
          {myEvals.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <Award className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-700">No experiment evaluations recorded yet</p>
              <p className="text-[11px] text-slate-500">
                Your marks will appear here once faculty initialize or grade your lab experiments.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-3">Experiment</th>
                      <th className="py-3 px-3">Attendance</th>
                      <th className="py-3 px-3 text-right">Conduction (/10)</th>
                      <th className="py-3 px-3 text-right">Record (/10)</th>
                      <th className="py-3 px-3 text-right">Viva / Quiz (/10)</th>
                      <th className="py-3 px-3 text-right">Deductions</th>
                      <th className="py-3 px-3 text-right">Final (/30)</th>
                      <th className="py-3 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myEvals.map((ev) => {
                      const isQuiz =
                        ev.selectedActivityType === 'quiz' || ev.vivaAssessmentMethod === 'quiz';
                      const vivaOrQuiz = isQuiz ? ev.quizMarks || ev.vivaMarks || 0 : ev.vivaMarks || 0;
                      const conduction = ev.netCodingMarks ?? ev.executionMarks ?? 0;
                      const deductions =
                        (ev.pasteDeduction || 0) +
                        (ev.compilationDeduction || 0) +
                        (ev.makeupPenalty || 0);
                      const statusKind =
                        ev.resultStatus === 'Evaluated'
                          ? 'success'
                          : ev.resultStatus === 'Absent Zero'
                          ? 'error'
                          : 'pending';

                      return (
                        <tr key={ev.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-3">
                            <div className="font-semibold text-slate-900">
                              Exp {ev.experimentNumber}: {ev.experimentTitle}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500">
                              {ev.subjectCode} · {ev.originalLabDate}
                            </div>
                          </td>
                          <td className="py-3 px-3 text-slate-700">
                            {getDisplayAttendanceLabel(ev)}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {conduction}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {ev.labRecordMarks}
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums">
                            {vivaOrQuiz}{' '}
                            <span className="text-[10px] text-slate-400">
                              ({isQuiz ? 'Quiz' : 'Viva'})
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right font-mono tabular-nums text-rose-600">
                            {deductions > 0 ? `-${deductions}` : '0'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono font-bold text-[#0B1528] tabular-nums">
                            {ev.finalMarks !== null ? `${ev.finalMarks} / 30` : '—'}
                          </td>
                          <td className="py-3 px-3">
                            <StatusBadge status={statusKind} label={ev.resultStatus} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                {myEvals.slice(0, 6).map((ev) => (
                  <MarksBreakdownCard key={`card-${ev.id}`} evaluation={ev} />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {myQuizViva.length > 0 && (
        <Card>
          <CardHeader
            title="Quiz & Oral Viva Records"
            subtitle="Batch-level quiz conversions and manual viva assessments"
            icon={<Award className="w-4 h-4" />}
          />
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {myQuizViva.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {rec.quizTitle || rec.subjectCode}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      Quiz: {rec.quizMarks} / {rec.quizMaxMarks} · Viva: {rec.vivaMarks} / {rec.vivaMaxMarks}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="font-bold text-[#0B1528] tabular-nums">
                      {rec.totalMarks} / {rec.vivaMaxMarks}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      {rec.vivaAssessmentMethod === 'quiz' ? 'Quiz Viva' : 'Oral Viva'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
