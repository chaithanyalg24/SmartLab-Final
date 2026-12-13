import React from 'react';
import { ExperimentEvaluationRecord } from '../../types';
import { Award } from 'lucide-react';

interface MarksBreakdownCardProps {
  evaluation: ExperimentEvaluationRecord;
  className?: string;
}

export const MarksBreakdownCard: React.FC<MarksBreakdownCardProps> = ({
  evaluation,
  className = '',
}) => {
  const dist = evaluation.appliedMarksDistribution || {
    totalMarks: 30,
    conductionMax: 10,
    recordMax: 10,
    vivaQuizMax: 10,
  };

  const conduction = evaluation.netCodingMarks ?? evaluation.executionMarks ?? 0;
  const record = evaluation.labRecordMarks ?? 0;
  const isQuiz =
    evaluation.selectedActivityType === 'quiz' || evaluation.vivaAssessmentMethod === 'quiz';
  const vivaOrQuiz = isQuiz ? evaluation.quizMarks || evaluation.vivaMarks || 0 : evaluation.vivaMarks || 0;
  const penalties =
    (evaluation.pasteDeduction || 0) +
    (evaluation.compilationDeduction || 0) +
    (evaluation.makeupPenalty || 0);

  return (
    <div
      className={`bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-xs ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Award className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="font-bold text-slate-900 truncate">
            Exp {evaluation.experimentNumber}: {evaluation.experimentTitle}
          </span>
        </div>
        <span className="font-mono font-extrabold text-sm text-[#0B1528] tabular-nums shrink-0">
          {evaluation.finalMarks !== null ? `${evaluation.finalMarks} / ${dist.totalMarks}` : 'Pending'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-slate-500 block text-[10px]">Conduction</span>
          <strong className="text-slate-900 tabular-nums">
            {conduction} / {dist.conductionMax}
          </strong>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-slate-500 block text-[10px]">Record</span>
          <strong className="text-slate-900 tabular-nums">
            {record} / {dist.recordMax}
          </strong>
        </div>
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
          <span className="text-slate-500 block text-[10px]">{isQuiz ? 'Quiz' : 'Viva'}</span>
          <strong className="text-slate-900 tabular-nums">
            {vivaOrQuiz} / {dist.vivaQuizMax}
          </strong>
        </div>
      </div>

      {penalties > 0 && (
        <div className="text-[11px] font-mono text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
          Deductions applied: -{penalties} marks
        </div>
      )}
    </div>
  );
};
