import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { StudentAuthorizedAbsence } from './StudentAuthorizedAbsence';

import {
  Card,
  CardContent,
  CardHeader,
  PageHeader,
  StatCard,
  StatusBadge,
} from '../ui';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  ArrowRight,
  Award,
  CalendarCheck,
  CheckCircle2,
  ClipboardList,
  Code2,
  FileCheck2,
  FlaskConical,
} from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const [showAbsence, setShowAbsence] = useState(false);
  const {
    currentUser,
    experiments,
    labSessions,
    studentLabSessions,
    experimentEvaluations,
    labAttendanceSheets,
    authorizedAbsenceRequests,
    submissions,
    activityLogs,
    activeBatchSession,
    startLab,
    setActiveNavTab,
  } = useApp();

  const sem = currentUser?.semester || currentUser?.currentSemester || 5;
  const batch = currentUser?.batch || 'Batch A';

  // Attendance percentage from locked/submitted sheets
  const attendanceStats = useMemo(() => {
    const relevantSheets = labAttendanceSheets.filter(
      (sh) => sh.semesterNumber === sem && sh.batch === batch
    );
    let totalClasses = 0;
    let presentClasses = 0;
    for (const sh of relevantSheets) {
      const entry = sh.entries.find((e) => e.studentId === currentUser?.id);
      if (entry) {
        totalClasses += 1;
        if (entry.status === 'Present') presentClasses += 1;
      }
    }
    const pct = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 100;
    return { totalClasses, presentClasses, pct };
  }, [labAttendanceSheets, sem, batch, currentUser?.id]);

  // Completed labs & pending assignments
  const completionStats = useMemo(() => {
    const myEvals = experimentEvaluations.filter((e) => e.studentId === currentUser?.id);
    const completedExpIds = new Set<string>();
    for (const s of submissions) {
      if (s.studentId === currentUser?.id && s.experimentId) completedExpIds.add(s.experimentId);
    }
    for (const ev of myEvals) {
      if (ev.finalMarks !== null) completedExpIds.add(ev.experimentId);
    }
    const totalExps = experiments.length;
    const completedCount = completedExpIds.size;
    const pendingCount = Math.max(0, totalExps - completedCount);

    const finalized = myEvals.filter((e) => e.finalMarks !== null);
    const totalObtained = Math.round(finalized.reduce((s, e) => s + (e.finalMarks || 0), 0) * 10) / 10;
    const totalMax = finalized.reduce(
      (s, e) => s + (e.appliedMarksDistribution?.totalMarks || 30),
      0
    );

    return {
      totalExps,
      completedCount,
      pendingCount,
      totalObtained,
      totalMax,
      finalizedCount: finalized.length,
    };
  }, [experimentEvaluations, submissions, experiments.length, currentUser?.id]);

  // Chart data: experiment marks performance
  const marksChartData = useMemo(() => {
    return experimentEvaluations
      .filter((e) => e.studentId === currentUser?.id)
      .sort((a, b) => a.experimentNumber - b.experimentNumber)
      .slice(0, 8)
      .map((e) => ({
        name: `Exp ${e.experimentNumber}`,
        Score: e.finalMarks ?? e.executionMarks ?? 0,
      }));
  }, [experimentEvaluations, currentUser?.id]);

  // Upcoming / Active sessions for this student
  const relevantSessions = useMemo(() => {
    return labSessions
      .filter(
        (ls) =>
          ls.semesterNumber === sem &&
          ls.batch === batch &&
          (!ls.allowedStudentIds ||
            ls.allowedStudentIds.length === 0 ||
            (currentUser && ls.allowedStudentIds.includes(currentUser.id)))
      )
      .sort((a, b) => {
        const rank = { ongoing: 0, scheduled: 1, completed: 2 };
        return (rank[a.status] ?? 3) - (rank[b.status] ?? 3);
      })
      .slice(0, 4);
  }, [labSessions, sem, batch, currentUser]);

  // Recent activity
  const recentActivity = useMemo(() => {
    return activityLogs
      .filter((l) => l.userId === currentUser?.id)
      .slice(0, 6);
  }, [activityLogs, currentUser?.id]);

  const myAbsenceRequests = useMemo(() => {
    if (!currentUser?.id) return [];
    return authorizedAbsenceRequests
      .filter((r) => r.studentId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.requestedAt || 0).getTime() - new Date(a.requestedAt || 0).getTime()
      );
  }, [authorizedAbsenceRequests, currentUser?.id]);

  const activeStudentSess = activeBatchSession
    ? studentLabSessions.find(
        (s) => s.studentId === currentUser?.id && s.labSessionId === activeBatchSession.id
      )
    : null;
if (showAbsence) {
  return <StudentAuthorizedAbsence />;
}
  return (
    <div className="p-5 lg:p-7 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title={`Welcome, ${currentUser?.name?.split(' ')[0] || 'Student'}`}
        description={`${currentUser?.usn || ''} · Semester ${sem} · ${batch} · Information Science & Engineering Laboratory Portal`}
        breadcrumbs={[
          { label: 'Student Portal' },
          { label: 'Overview' },
        ]}
        actions={
          <>
          <button
  type="button"
  onClick={() => setShowAbsence(true)}
  className="h-9 px-4 rounded-xl bg-blue-600 text-white text-xs font-semibold"
>
  Request Absence
</button>
            <button
              type="button"
              onClick={() => setActiveNavTab('authorized_absence')}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <FileCheck2 className="w-3.5 h-3.5 text-amber-600" />
              <span>Authorized Absence Request</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveNavTab('marks')}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Award className="w-3.5 h-3.5 text-blue-600" />
              <span>View Marks</span>
            </button>

            <button
              type="button"
              onClick={async () => {
                if (activeBatchSession) {
                  await startLab(activeBatchSession.id);
                  setActiveNavTab('editor');
                } else {
                  setActiveNavTab('my_lab');
                }
              }}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Code2 className="w-4 h-4" />
              <span>
                {activeBatchSession ? 'Open Coding Workspace' : 'View Lab Sessions'}
              </span>
            </button>
          </>
        }
      />

      {/* Live Session Banner (only when a session is actively running) */}
      {activeBatchSession && (
        <div className="bg-[#0B1528] text-white rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <StatusBadge status="ongoing" label="Live Lab Session" />
              <span className="text-xs font-mono text-cyan-300">
                {activeBatchSession.subjectCode} · {activeBatchSession.programmingLanguage.toUpperCase()}
              </span>
            </div>
            <h2 className="text-base font-bold tracking-tight">{activeBatchSession.title}</h2>
            <p className="text-xs text-slate-300">
              {activeBatchSession.experimentName} · {activeBatchSession.startTime} –{' '}
              {activeBatchSession.endTime}
              {activeStudentSess ? ` · Status: ${activeStudentSess.activityStatus}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await startLab(activeBatchSession.id);
              setActiveNavTab('editor');
            }}
            className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-2 shrink-0 transition-colors"
          >
            <Code2 className="w-4 h-4" />
            <span>Enter Coding Workspace</span>
          </button>
        </div>
      )}

      {/* 4 Core KPI Cards (§C Overview) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Attendance"
          value={`${attendanceStats.pct}%`}
          subtext={
            attendanceStats.totalClasses > 0
              ? `${attendanceStats.presentClasses} of ${attendanceStats.totalClasses} labs attended`
              : 'No attendance marked yet'
          }
          icon={<CalendarCheck className="w-4 h-4" />}
          tone={attendanceStats.pct >= 75 ? 'emerald' : 'amber'}
          onClick={() => setActiveNavTab('attendance')}
        />
        <StatCard
          label="Completed Labs"
          value={`${completionStats.completedCount} / ${completionStats.totalExps}`}
          subtext="Submitted or evaluated experiments"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="blue"
          onClick={() => setActiveNavTab('lab_history')}
        />
        <StatCard
          label="Pending Assignments"
          value={completionStats.pendingCount}
          subtext="Experiments remaining in syllabus"
          icon={<ClipboardList className="w-4 h-4" />}
          tone="amber"
          onClick={() => setActiveNavTab('assignments')}
        />
        <StatCard
          label="Total Marks"
          value={
            completionStats.totalMax > 0
              ? `${completionStats.totalObtained} / ${completionStats.totalMax}`
              : 'Pending'
          }
          subtext={`${completionStats.finalizedCount} finalized evaluation(s)`}
          icon={<Award className="w-4 h-4" />}
          tone="purple"
          onClick={() => setActiveNavTab('marks')}
        />
      </div>

      {/* Main Analytics + Sessions Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Performance Chart */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Experiment Marks Overview"
            description="Obtained score (/30) across your evaluated laboratory experiments."
            actions={
              <button
                type="button"
                onClick={() => setActiveNavTab('marks')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
              >
                <span>Detailed Breakdown</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          />
          <CardContent>
            {marksChartData.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center space-y-2">
                <Award className="w-7 h-7 text-slate-300" />
                <p className="text-xs font-semibold text-slate-700">No marks recorded yet</p>
                <p className="text-[11px] text-slate-500 max-w-xs">
                  Complete your first lab submission to view your performance trend here.
                </p>
              </div>
            ) : (
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={marksChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#475569' }} domain={[0, 30]} />
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="Score" fill="#2563eb" radius={[6, 6, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming & Recent Lab Sessions */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Upcoming & Live Lab Sessions"
            description={`Scheduled sessions for Sem ${sem} · ${batch}`}
            actions={
              <button
                type="button"
                onClick={() => setActiveNavTab('my_lab')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                View All
              </button>
            }
          />
          <CardContent className="space-y-3">
            {relevantSessions.length === 0 ? (
              <div className="py-10 text-center space-y-2">
                <FlaskConical className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">No lab sessions scheduled</p>
                <p className="text-[11px] text-slate-500">
                  Upcoming sessions created by faculty will appear here.
                </p>
              </div>
            ) : (
              relevantSessions.map((ls) => (
                <div
                  key={ls.id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-blue-700">
                        {ls.subjectCode}
                      </span>
                      <StatusBadge
                        status={
                          ls.status === 'ongoing'
                            ? 'ongoing'
                            : ls.status === 'completed'
                            ? 'completed'
                            : 'scheduled'
                        }
                      />
                    </div>
                    <p className="text-xs font-bold text-slate-900 truncate">{ls.title}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {ls.startDate} · {ls.startTime} – {ls.endTime}
                    </p>
                  </div>
                  {ls.status === 'ongoing' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await startLab(ls.id);
                        setActiveNavTab('editor');
                      }}
                      className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold shrink-0"
                    >
                      Join
                    </button>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader
          title="Recent Activity"
          description="Your latest coding runs, lab submissions, and assessment updates."
          icon={<Activity className="w-4 h-4" />}
          actions={
            <button
              type="button"
              onClick={() => setActiveNavTab('lab_history')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Full History
            </button>
          }
        />
        <CardContent>
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No recent activity recorded yet. Start a lab session to begin tracking.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivity.map((act) => (
                <div
                  key={act.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-semibold text-slate-900">{act.action}</span>
                    <span className="text-slate-500 ml-2">{act.details}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">
                    {new Date(act.timestamp).toLocaleString([], {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Authorized Absence Requests Summary */}
      <Card>
        <CardHeader
          title="Authorized Absence Requests"
          description="Submit requests for VTU events, hackathons, or academic duties and track approval status."
          icon={<FileCheck2 className="w-4 h-4" />}
          actions={
            <button
              type="button"
              onClick={() => setActiveNavTab('authorized_absence')}
              className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <span>{myAbsenceRequests.length > 0 ? 'Manage Requests' : 'Request Absence'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          }
        />
        <CardContent>
          {myAbsenceRequests.length === 0 ? (
            <div className="py-5 text-center space-y-2">
              <p className="text-xs text-slate-600">
                No authorized absence requests submitted yet. Need leave for an official academic event?
              </p>
              <button
                type="button"
                onClick={() => setActiveNavTab('authorized_absence')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Submit Authorized Absence Request →
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myAbsenceRequests.slice(0, 4).map((req) => {
                const badgeStatus =
                  req.status === 'Approved Authorized Absence'
                    ? 'approved'
                    : req.status === 'Rejected'
                    ? 'rejected'
                    : 'pending';
                const badgeLabel =
                  req.status === 'Approved Authorized Absence'
                    ? 'Approved'
                    : req.status === 'Rejected'
                    ? 'Rejected'
                    : 'Pending';

                return (
                  <div
                    key={req.id}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-blue-700">
                          {req.subjectCode} · Exp #{req.experimentNumber}
                        </span>
                        <span className="font-semibold text-slate-900 truncate">
                          {req.reason}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-mono">
                        Absence Date: {req.dateOfAbsence} · {req.category}
                        {req.facultyRemarks ? ` · Faculty: ${req.facultyRemarks}` : ''}
                      </p>
                    </div>
                    <StatusBadge status={badgeStatus} label={badgeLabel} />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
