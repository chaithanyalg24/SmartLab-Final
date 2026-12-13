import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { getDisplayAttendanceLabel } from '../../services/marksEvaluationService';
import { Card, CardContent, CardHeader, PageHeader, StatCard, StatusBadge, Tabs } from '../ui';
import {
  Activity,
  ArrowLeft,
  Award,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Code2,
  FileCode2,
  History,
  ShieldAlert,
  Terminal,
  User as UserIcon,
} from 'lucide-react';

interface StudentDetailViewProps {
  studentId?: string;
  embedded?: boolean;
  onBack?: () => void;
}

type DetailTab =
  | 'overview'
  | 'live_code'
  | 'submissions'
  | 'marks'
  | 'attendance'
  | 'quizzes'
  | 'integrity'
  | 'activity';

export const StudentDetailView: React.FC<StudentDetailViewProps> = ({
  studentId,
  embedded = false,
  onBack,
}) => {
  const {
    users,
    selectedDetailStudentId,
    setActiveNavTab,
    studentLabSessions,
    submissions,
    experimentEvaluations,
    labAttendanceSheets,
    quizAttempts,
    quizzes,
    integrityAlerts,
    pasteActivityLogs,
    clipboardEvents,
    activityLogs,
    onlineStudentIds,
  } = useApp();

  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  const targetId = studentId || selectedDetailStudentId;
  const student = useMemo(
    () => users.find((u) => u.id === targetId && u.role === 'student') || null,
    [users, targetId]
  );

  const stSessions = useMemo(
    () =>
      studentLabSessions
        .filter((s) => s.studentId === student?.id)
        .sort((a, b) => (b.lastInteractionTime || '').localeCompare(a.lastInteractionTime || '')),
    [studentLabSessions, student?.id]
  );

  const stSubmissions = useMemo(
    () =>
      submissions
        .filter((s) => s.studentId === student?.id)
        .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || '')),
    [submissions, student?.id]
  );

  const stEvals = useMemo(
    () =>
      experimentEvaluations
        .filter((e) => e.studentId === student?.id)
        .sort((a, b) => a.experimentNumber - b.experimentNumber),
    [experimentEvaluations, student?.id]
  );

  const stAttendance = useMemo(() => {
    if (!student) return [];
    return labAttendanceSheets
      .map((sh) => {
        const entry = sh.entries.find((e) => e.studentId === student.id);
        return entry ? { sheet: sh, entry } : null;
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [labAttendanceSheets, student]);

  const stQuizAttempts = useMemo(
    () => quizAttempts.filter((a) => a.studentId === student?.id),
    [quizAttempts, student?.id]
  );

  const stAlerts = useMemo(
    () => integrityAlerts.filter((a) => a.studentId === student?.id),
    [integrityAlerts, student?.id]
  );

  const stPasteLogs = useMemo(
    () => pasteActivityLogs.filter((p) => p.studentId === student?.id),
    [pasteActivityLogs, student?.id]
  );

  const stClipboard = useMemo(
    () => clipboardEvents.filter((c) => c.studentId === student?.id),
    [clipboardEvents, student?.id]
  );

  const stActivities = useMemo(
    () => activityLogs.filter((l) => l.userId === student?.id).slice(0, 40),
    [activityLogs, student?.id]
  );

  if (!student) {
    return (
      <div className={embedded ? 'p-4' : 'p-6 max-w-5xl mx-auto'}>
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <UserIcon className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">No student selected</p>
            <p className="text-xs text-slate-500">
              Select a student from your batch roster or live monitor to inspect their workspace.
            </p>
            <button
              type="button"
              onClick={() => (onBack ? onBack() : setActiveNavTab('my_batches'))}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Roster</span>
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const latestSession = stSessions[0] || null;
  const isOnline = onlineStudentIds.includes(student.id);
  const finalizedEvals = stEvals.filter((e) => e.finalMarks !== null);
  const avgMarks =
    finalizedEvals.length > 0
      ? Math.round(
          (finalizedEvals.reduce((sum, e) => sum + (e.finalMarks || 0), 0) / finalizedEvals.length) * 10
        ) / 10
      : null;
  const presentCount = stAttendance.filter((a) => a.entry.status === 'Present').length;
  const attPct =
    stAttendance.length > 0 ? Math.round((presentCount / stAttendance.length) * 100) : 100;

  return (
    <div className={embedded ? 'space-y-5' : 'p-5 lg:p-7 max-w-7xl mx-auto space-y-6'}>
      {!embedded && (
        <PageHeader
          breadcrumbs={[
            { label: 'Faculty Portal', onClick: () => setActiveNavTab('my_batches') },
            { label: 'Student Detail' },
          ]}
          title={`${student.name} (${student.usn || student.id})`}
          description={`Semester ${student.semester || student.currentSemester || 5} · ${student.batch || 'Batch A'} · ${student.department} · ${student.email}`}
          badge={
            <StatusBadge
              status={isOnline ? 'active' : 'disconnected'}
              label={isOnline ? 'Online' : 'Offline'}
            />
          }
          actions={
            <button
              type="button"
              onClick={() => (onBack ? onBack() : setActiveNavTab('my_batches'))}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Cohort</span>
            </button>
          }
        />
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Avg Score"
          value={avgMarks !== null ? `${avgMarks} / 30` : 'Pending'}
          subtext={`${finalizedEvals.length} evaluated experiments`}
          icon={<Award className="w-4 h-4" />}
          tone="purple"
        />
        <StatCard
          label="Lab Attendance"
          value={`${attPct}%`}
          subtext={
            stAttendance.length > 0
              ? `${presentCount} of ${stAttendance.length} sessions`
              : 'No sheets recorded'
          }
          icon={<CalendarCheck className="w-4 h-4" />}
          tone="emerald"
        />
        <StatCard
          label="Submissions"
          value={stSubmissions.length}
          subtext={`${stSessions.length} lab sessions`}
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="blue"
        />
        <StatCard
          label="Integrity Flags"
          value={stAlerts.length + stClipboard.length}
          subtext={`${stPasteLogs.length} paste events logged`}
          icon={<ShieldAlert className="w-4 h-4" />}
          tone={stAlerts.length > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* 8-Tab Navigation */}
      <div className="overflow-x-auto pb-1">
        <Tabs
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as DetailTab)}
          tabs={[
            { id: 'overview', label: 'Overview', icon: <UserIcon className="w-3.5 h-3.5" /> },
            { id: 'live_code', label: 'Live Code', icon: <Code2 className="w-3.5 h-3.5" /> },
            {
              id: 'submissions',
              label: `Submissions (${stSubmissions.length})`,
              icon: <FileCode2 className="w-3.5 h-3.5" />,
            },
            {
              id: 'marks',
              label: `Marks (${stEvals.length})`,
              icon: <Award className="w-3.5 h-3.5" />,
            },
            {
              id: 'attendance',
              label: 'Attendance',
              icon: <CalendarCheck className="w-3.5 h-3.5" />,
            },
            {
              id: 'quizzes',
              label: `Quizzes (${stQuizAttempts.length})`,
              icon: <ClipboardList className="w-3.5 h-3.5" />,
            },
            {
              id: 'integrity',
              label: `Integrity (${stAlerts.length})`,
              icon: <ShieldAlert className="w-3.5 h-3.5" />,
            },
            {
              id: 'activity',
              label: 'Activity Log',
              icon: <History className="w-3.5 h-3.5" />,
            },
          ]}
        />
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader title="Student Academic Profile" subtitle="Institutional enrollment details" />
            <CardContent className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Full Name</span>
                <div className="font-bold text-slate-900 mt-0.5">{student.name}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">USN</span>
                <div className="font-mono font-bold text-blue-700 mt-0.5">{student.usn || '—'}</div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Cohort</span>
                <div className="font-semibold text-slate-900 mt-0.5">
                  Semester {student.semester || student.currentSemester || 5} · {student.batch || 'Batch A'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Email</span>
                <div className="font-mono text-slate-700 truncate mt-0.5">{student.email}</div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Latest Lab Telemetry" subtitle="Most recent active or completed session" />
            <CardContent>
              {latestSession ? (
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">{latestSession.experimentName}</span>
                    <StatusBadge
                      status={latestSession.activityStatus === 'Submitted' ? 'submitted' : 'info'}
                      label={latestSession.activityStatus}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Active Time</span>
                      <strong>{Math.round(latestSession.activeTimeSeconds / 60)}m</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Compiles</span>
                      <strong>{latestSession.compilationAttempts}</strong>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                      <span className="text-slate-500 block text-[10px]">Tests Passed</span>
                      <strong>
                        {latestSession.testCasesPassed}/{latestSession.totalTestCases}
                      </strong>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4">No lab session activity recorded yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'live_code' && (
        <Card>
          <CardHeader
            title="Current Workspace Buffer"
            subtitle={
              latestSession
                ? `${latestSession.experimentName} · ${latestSession.programmingLanguage.toUpperCase()}`
                : 'No active code buffer'
            }
            icon={<Terminal className="w-4 h-4" />}
          />
          <CardContent>
            {latestSession?.currentCode ? (
              <pre className="p-4 rounded-xl bg-[#0B1528] text-slate-100 font-mono text-xs overflow-x-auto max-h-[420px] leading-relaxed">
                {latestSession.currentCode}
              </pre>
            ) : (
              <p className="text-xs text-slate-500 py-6 text-center">
                No live editor code recorded for this student yet.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'submissions' && (
        <Card>
          <CardHeader title="Program Submissions" subtitle="All compiled & submitted lab programs" />
          <CardContent className="space-y-3">
            {stSubmissions.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No submissions yet.</p>
            ) : (
              stSubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-bold text-slate-900">
                      {sub.experimentName}{' '}
                      <span className="font-mono text-[11px] text-blue-700 ml-1">
                        ({sub.programmingLanguage.toUpperCase()})
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge
                        status={sub.status === 'Accepted' ? 'success' : 'warning'}
                        label={sub.status}
                      />
                      <span className="font-mono font-bold text-[#0B1528]">
                        {sub.score} / {sub.maxScore}
                      </span>
                    </div>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">
                    Submitted: {new Date(sub.submittedAt).toLocaleString()} · Runtime: {sub.executionTime}ms
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'marks' && (
        <Card>
          <CardHeader title="Experiment Marks & Rubric" subtitle="30-mark evaluation records" />
          <CardContent>
            {stEvals.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No evaluations recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-500">
                      <th className="py-2.5 px-3">Experiment</th>
                      <th className="py-2.5 px-3">Attendance</th>
                      <th className="py-2.5 px-3 text-right">Conduction</th>
                      <th className="py-2.5 px-3 text-right">Record</th>
                      <th className="py-2.5 px-3 text-right">Viva/Quiz</th>
                      <th className="py-2.5 px-3 text-right">Final</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stEvals.map((ev) => (
                      <tr key={ev.id}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900">
                          Exp {ev.experimentNumber}: {ev.experimentTitle}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600">{getDisplayAttendanceLabel(ev)}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{ev.netCodingMarks ?? ev.executionMarks}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{ev.labRecordMarks}</td>
                        <td className="py-2.5 px-3 text-right font-mono">
                          {ev.selectedActivityType === 'quiz' ? ev.quizMarks : ev.vivaMarks}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-[#0B1528]">
                          {ev.finalMarks !== null ? `${ev.finalMarks} / 30` : 'Pending'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'attendance' && (
        <Card>
          <CardHeader title="Laboratory Attendance History" subtitle="Verified attendance sheets" />
          <CardContent className="space-y-2.5">
            {stAttendance.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No attendance sheets recorded.</p>
            ) : (
              stAttendance.map(({ sheet, entry }) => (
                <div
                  key={sheet.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-bold text-slate-900">
                      {sheet.subjectCode} · Exp {sheet.experimentNumber}: {sheet.experimentTitle}
                    </div>
                    <div className="text-[11px] font-mono text-slate-500">
                      {sheet.date} · Faculty: {sheet.facultyName}
                    </div>
                  </div>
                  <StatusBadge
                    status={entry.status === 'Present' ? 'success' : 'error'}
                    label={entry.status}
                  />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'quizzes' && (
        <Card>
          <CardHeader title="Quiz Attempts" subtitle="Completed and in-progress laboratory quizzes" />
          <CardContent className="space-y-2.5">
            {stQuizAttempts.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No quiz attempts found.</p>
            ) : (
              stQuizAttempts.map((att) => {
                const quiz = quizzes.find((q) => q.id === att.quizId);
                return (
                  <div
                    key={att.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{quiz?.title || att.quizId}</div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Submitted: {new Date(att.submittedAt).toLocaleString()}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-[#0B1528]">
                      {att.score} / {att.totalMarks}
                    </span>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'integrity' && (
        <Card>
          <CardHeader
            title="Academic Integrity & Clipboard Monitoring"
            subtitle="Similarity flags and paste telemetry"
          />
          <CardContent className="space-y-3">
            {stAlerts.length === 0 && stClipboard.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                No integrity violations or clipboard flags recorded.
              </p>
            ) : (
              <>
                {stAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-rose-900">{alert.assignmentName}</span>
                      <StatusBadge
                        status={alert.riskLevel === 'High' ? 'error' : 'warning'}
                        label={`${alert.riskLevel} Risk · ${alert.similarityScore}%`}
                      />
                    </div>
                    <p className="text-[11px] text-rose-800">{alert.matchedSourceDescription}</p>
                    <p className="text-[10px] font-mono text-rose-700">
                      Status: {alert.status} · {new Date(alert.timestamp).toLocaleString()}
                    </p>
                  </div>
                ))}
                {stClipboard.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900 uppercase">{ev.action}</span>
                      <span className="text-slate-600 ml-2">{ev.details}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-500">
                      {new Date(ev.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>
      )}

      {activeTab === 'activity' && (
        <Card>
          <CardHeader title="Activity Timeline" subtitle="Chronological audit trail" icon={<Activity className="w-4 h-4" />} />
          <CardContent>
            {stActivities.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">No activity logs recorded.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {stActivities.map((log) => (
                  <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">{log.action}</span>
                      <span className="text-slate-500 ml-2">{log.details}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
