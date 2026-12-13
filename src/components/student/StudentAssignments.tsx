import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Card, CardContent, CardHeader, PageHeader, StatCard, StatusBadge, Tabs } from '../ui';
import { DeadlineTracker } from './DeadlineTracker';
import { CheckCircle2, ClipboardCheck, Clock, Code2, FlaskConical, Play } from 'lucide-react';

export const StudentAssignments: React.FC = () => {
  const {
    currentUser,
    experiments,
    submissions,
    experimentEvaluations,
    labSessions,
    activeBatchSession,
    startLab,
    setActiveNavTab,
  } = useApp();

  const [viewMode, setViewMode] = useState<'experiments' | 'deadlines'>('experiments');
  const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'pending'>('all');

  const sem = currentUser?.semester || currentUser?.currentSemester || 5;
  const batch = currentUser?.batch || 'Batch A';

  const assignmentRows = useMemo(() => {
    return experiments
      .slice()
      .sort((a, b) => a.experimentNumber - b.experimentNumber)
      .map((exp) => {
        const latestSub = submissions
          .filter((s) => s.studentId === currentUser?.id && s.experimentId === exp.id)
          .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))[0];
        const evaluation = experimentEvaluations.find(
          (ev) => ev.studentId === currentUser?.id && ev.experimentId === exp.id
        );
        const session = labSessions.find(
          (ls) =>
            ls.experimentId === exp.id &&
            ls.semesterNumber === sem &&
            ls.batch === batch
        );
        const isCompleted = Boolean(latestSub) || (evaluation?.finalMarks !== null && evaluation?.finalMarks !== undefined);

        return {
          exp,
          latestSub,
          evaluation,
          session,
          isCompleted,
        };
      });
  }, [experiments, submissions, experimentEvaluations, labSessions, currentUser?.id, sem, batch]);

  const completedCount = assignmentRows.filter((r) => r.isCompleted).length;
  const pendingCount = assignmentRows.length - completedCount;

  const filtered = useMemo(() => {
    if (statusFilter === 'completed') return assignmentRows.filter((r) => r.isCompleted);
    if (statusFilter === 'pending') return assignmentRows.filter((r) => !r.isCompleted);
    return assignmentRows;
  }, [assignmentRows, statusFilter]);

  return (
    <div className="p-5 lg:p-7 max-w-7xl mx-auto space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Student Portal' }, { label: 'Assignments' }]}
        title="Laboratory Assignments & Submissions"
        description={`Track syllabus experiments, test-case verdicts, and scheduled lab deadlines for Sem ${sem} · ${batch}.`}
        actions={
          <Tabs
            activeTab={viewMode}
            onChange={(id) => setViewMode(id as 'experiments' | 'deadlines')}
            tabs={[
              { id: 'experiments', label: 'Lab Experiments', icon: <FlaskConical className="w-3.5 h-3.5" /> },
              { id: 'deadlines', label: 'Deadline Tracker', icon: <Clock className="w-3.5 h-3.5" /> },
            ]}
          />
        }
      />

      {viewMode === 'deadlines' ? (
        <DeadlineTracker />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Total Experiments"
              value={assignmentRows.length}
              subtext="Curriculum problems"
              icon={<ClipboardCheck className="w-4 h-4" />}
              tone="blue"
            />
            <StatCard
              label="Completed"
              value={completedCount}
              subtext="Submitted or evaluated"
              icon={<CheckCircle2 className="w-4 h-4" />}
              tone="emerald"
            />
            <StatCard
              label="Pending"
              value={pendingCount}
              subtext="Remaining to submit"
              icon={<Clock className="w-4 h-4" />}
              tone="amber"
            />
          </div>

          <Card>
            <CardHeader
              title="Experiment Checklist"
              subtitle="Click Launch Workspace on any ongoing session to write and submit your solution."
              actions={
                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
                  {(['all', 'pending', 'completed'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setStatusFilter(f)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                        statusFilter === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              }
            />
            <CardContent className="space-y-3">
              {filtered.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <ClipboardCheck className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">No matching assignments</p>
                </div>
              ) : (
                filtered.map(({ exp, latestSub, evaluation, session, isCompleted }) => {
                  const canOpenEditor =
                    session?.status === 'ongoing' || activeBatchSession?.experimentId === exp.id;
                  return (
                    <div
                      key={exp.id}
                      className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-blue-700">
                            {exp.subjectCode} · Exp {exp.experimentNumber}
                          </span>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#0B1528] text-blue-100">
                            {exp.programmingLanguage}
                          </span>
                          <StatusBadge
                            status={isCompleted ? 'submitted' : session?.status === 'ongoing' ? 'ongoing' : 'pending'}
                            label={
                              isCompleted
                                ? latestSub?.status || 'Completed'
                                : session?.status === 'ongoing'
                                ? 'Live Now'
                                : 'Pending'
                            }
                          />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{exp.title}</h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{exp.description}</p>
                        <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-slate-500 pt-1">
                          <span>Test Cases: {exp.testCases.length}</span>
                          <span>Max Marks: {exp.maxMarks || 30}</span>
                          {evaluation?.finalMarks !== null && evaluation?.finalMarks !== undefined && (
                            <span className="text-emerald-700 font-bold">
                              Evaluated: {evaluation.finalMarks} / {evaluation.appliedMarksDistribution?.totalMarks || 30}
                            </span>
                          )}
                          {latestSub && (
                            <span>
                              Last Submitted: {new Date(latestSub.submittedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {canOpenEditor ? (
                          <button
                            type="button"
                            onClick={async () => {
                              const targetSession = session || activeBatchSession;
                              if (targetSession) await startLab(targetSession.id);
                              setActiveNavTab('editor');
                            }}
                            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Open Editor</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveNavTab('my_lab')}
                            className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Code2 className="w-3.5 h-3.5 text-blue-600" />
                            <span>Lab Schedule</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
