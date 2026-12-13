import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { COLLEGE_CONFIG } from '../../constants/college';
import { TeacherDashboardInspector } from './TeacherDashboardInspector';
import { isCohortAssignedToTeacher, isSessionForTeacher } from '../../utils/facultyScope';
import { Card, CardContent, CardHeader, PageHeader, StatCard } from '../ui';
import {
  Activity,
  BookOpen,
  CalendarDays,
  Database,
  Eye,
  GraduationCap,
  Layers,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Users2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export const AdminDashboard: React.FC = () => {
  const {
    currentUser,
    users,
    semesters,
    batches,
    subjects,
    experiments,
    labSessions,
    clipboardEvents,
    activityLogs,
    setActiveNavTab,
    resetAllData,
    refreshBootstrap,
  } = useApp();
  const { toast, confirm } = useToast();

  const students = useMemo(() => users.filter((u) => u.role === 'student'), [users]);
  const teachers = useMemo(() => users.filter((u) => u.role === 'teacher'), [users]);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.id === selectedTeacherId) || null,
    [teachers, selectedTeacherId]
  );

  const batchCounts = useMemo(
    () => [
      {
        name: 'Sem 5 A',
        count: students.filter((s) => (s.semester || s.currentSemester) === 5 && s.batch === 'Batch A').length,
      },
      {
        name: 'Sem 5 B',
        count: students.filter((s) => (s.semester || s.currentSemester) === 5 && s.batch === 'Batch B').length,
      },
      {
        name: 'Sem 5 C',
        count: students.filter((s) => (s.semester || s.currentSemester) === 5 && s.batch === 'Batch C').length,
      },
      {
        name: 'Sem 3 C',
        count: students.filter((s) => (s.semester || s.currentSemester) === 3 && s.batch === 'Batch C').length,
      },
    ],
    [students]
  );

  const handleSyncDatabase = async () => {
    setIsSyncing(true);
    try {
      await refreshBootstrap();
      toast.success('Database state synchronized with server.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleResetDemoDb = async () => {
    const ok = await confirm({
      title: 'Reset Baseline Demo Data',
      message: `Reset the SmartLab SQLite database back to the initial ${COLLEGE_CONFIG.shortAcronym} baseline dataset? Any custom edits will be overwritten.`,
      confirmLabel: 'Reset Database',
      tone: 'danger',
    });
    if (!ok) return;
    await resetAllData();
    toast.success('Database restored to verified baseline state.');
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Platform Administration' }, { label: 'Admin Overview' }]}
        title={`${currentUser?.name || 'Administrator'} — System Control`}
        description={`${COLLEGE_CONFIG.name} · ${currentUser?.designation || 'Head of Academic Computing'} · ${experiments.length} lab experiments across ${subjects.length} subjects`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveNavTab('admin_students')}
              className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Enroll Student</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveNavTab('admin_curriculum')}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              Manage Curriculum
            </button>
            <button
              type="button"
              onClick={() => setActiveNavTab('daily_activity_report')}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold transition-colors"
            >
              Activity Report
            </button>
          </div>
        }
      />

      {/* KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Total Students"
          value={students.length}
          subtext="Enrolled accounts"
          icon={<GraduationCap className="w-4 h-4" />}
          tone="blue"
          onClick={() => setActiveNavTab('admin_students')}
        />
        <StatCard
          label="Lab Faculty"
          value={teachers.length}
          subtext="Assigned instructors"
          icon={<Users2 className="w-4 h-4" />}
          tone="navy"
          onClick={() => setActiveNavTab('admin_teachers')}
        />
        <StatCard
          label="Active Semesters"
          value={semesters.length}
          subtext="Configured terms"
          icon={<Layers className="w-4 h-4" />}
          tone="purple"
          onClick={() => setActiveNavTab('admin_semesters')}
        />
        <StatCard
          label="Configured Batches"
          value={batches.length}
          subtext="Batches A, B & C"
          icon={<BookOpen className="w-4 h-4" />}
          tone="cyan"
          onClick={() => setActiveNavTab('admin_semesters')}
        />
        <StatCard
          label="Active Lab Slots"
          value={labSessions.length}
          subtext="Scheduled sessions"
          icon={<CalendarDays className="w-4 h-4" />}
          tone="emerald"
          onClick={() => setActiveNavTab('admin_schedules')}
        />
        <StatCard
          label="Integrity Flags"
          value={clipboardEvents.length}
          subtext="Clipboard violations"
          icon={<ShieldAlert className="w-4 h-4" />}
          tone={clipboardEvents.length > 0 ? 'rose' : 'slate'}
        />
      </div>

      {/* Main Grid: Administration Hub + Batch Distribution & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Administration Management Hub"
            subtitle={`Direct shortcuts to ${COLLEGE_CONFIG.shortAcronym} academic and laboratory management`}
          />
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setActiveNavTab('admin_students')}
                className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-left flex items-start gap-3 group"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Student Accounts &amp; Roster</span>
                  <span className="text-[11px] text-slate-600">
                    Manage student accounts, USNs, semesters, and Batches A/B/C.
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveNavTab('admin_teachers')}
                className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-left flex items-start gap-3 group"
              >
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                  <Users2 className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Faculty Staff Management</span>
                  <span className="text-[11px] text-slate-600">
                    Assign lab instructors to subjects, lab rooms, and cohorts.
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveNavTab('admin_semesters')}
                className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-left flex items-start gap-3 group"
              >
                <div className="w-9 h-9 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-700 flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Semester &amp; Batches (A/B/C)</span>
                  <span className="text-[11px] text-slate-600">
                    Create semesters and regulate Batch A, B, and C capacities.
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveNavTab('admin_curriculum')}
                className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-left flex items-start gap-3 group"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Subjects &amp; Experiments</span>
                  <span className="text-[11px] text-slate-600">
                    Author syllabus experiments in C, Python, and Java with test cases.
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveNavTab('admin_schedules')}
                className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition-all text-left flex items-start gap-3 sm:col-span-2"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <CalendarDays className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Laboratory Timetable &amp; Slot Schedules</span>
                  <span className="text-[11px] text-slate-600">
                    Master laboratory timetable controlling weekly slot allocations for Batches A, B, and C.
                  </span>
                </div>
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs">
                <div className="w-8 h-8 rounded-xl bg-[#0B1528] text-white flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4 text-blue-300" />
                </div>
                <div>
                  <span className="font-bold text-slate-900 block">Database &amp; Audit Operations</span>
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {activityLogs.length} audit entries recorded
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={() => void handleSyncDatabase()}
                  className="h-9 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'Syncing...' : 'Sync Data'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleResetDemoDb()}
                  className="h-9 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Baseline DB</span>
                </button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-5 space-y-6">
          <Card>
            <CardHeader
              title="Student Distribution by Batch"
              subtitle="Enrollment counts per laboratory cohort"
            />
            <CardContent>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchCounts} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: '#cbd5e1',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="count" name="Enrolled Students" fill="#2563eb" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Recent Lab Activity"
              subtitle="Latest recorded system events"
              icon={<Activity className="w-4 h-4" />}
              actions={
                <button
                  type="button"
                  onClick={() => setActiveNavTab('daily_activity_report')}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Full Report
                </button>
              }
            />
            <CardContent>
              {activityLogs.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">No recent activity logged yet.</p>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {activityLogs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 truncate block">
                          {log.userName} · {log.action}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate block">{log.details}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500 shrink-0 tabular-nums">
                        {log.timestamp}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Faculty Dashboard Inspector */}
      <Card>
        <CardHeader
          title="Faculty Dashboard Inspector"
          subtitle="Inspect any faculty member's assigned batches, enrolled students, quizzes, attendance, and marks"
          icon={<Eye className="w-4 h-4" />}
          actions={
            <select
              value={selectedTeacherId}
              onChange={(e) => setSelectedTeacherId(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 min-w-[240px]"
            >
              <option value="">-- Select a Faculty Member --</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.employeeCode || 'FAC'} · {(t.assignedBatches || []).length} cohorts)
                </option>
              ))}
            </select>
          }
        />
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {teachers.map((t) => {
              const isSelected = t.id === selectedTeacherId;
              const batchCount = (t.assignedBatches || []).length;
              const studentCount = students.filter((st) =>
                isCohortAssignedToTeacher(t, st.semester || st.currentSemester || 5, st.batch || 'Batch A')
              ).length;
              const programCount = labSessions.filter((ls) => isSessionForTeacher(ls, t)).length;

              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTeacherId(isSelected ? '' : t.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all space-y-2 ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-500 shadow-xs'
                      : 'bg-slate-50/70 border-slate-200 hover:border-blue-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {t.avatar ? (
                      <img
                        src={t.avatar}
                        alt={t.name}
                        className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-[#0B1528] text-white flex items-center justify-center font-bold text-xs shrink-0">
                        {t.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{t.name}</div>
                      <div className="text-[10px] font-mono text-slate-500 truncate">
                        {t.employeeCode} · {t.labRoom || 'ISE-LAB'}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-200 text-[10px] font-mono tabular-nums text-slate-600">
                    <span>
                      Cohorts: <strong className="text-slate-900">{batchCount}</strong>
                    </span>
                    <span>
                      Students: <strong className="text-blue-700">{studentCount}</strong>
                    </span>
                    <span>
                      Labs: <strong className="text-emerald-700">{programCount}</strong>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {selectedTeacher && (
            <div className="pt-2">
              <TeacherDashboardInspector
                teacher={selectedTeacher}
                onClose={() => setSelectedTeacherId('')}
                onManagePermissions={() => setActiveNavTab('admin_teachers')}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
