import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { COLLEGE_CONFIG } from '../../constants/college';
import { BatchName, StudentActivityStatus, User } from '../../types';
import { isCohortAssignedToTeacher } from '../../utils/facultyScope';
import {
  Card,
  CardContent,
  CardHeader,
  DataTable,
  DataTableColumn,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
  StatusKind,
  inputBaseClass,
  selectBaseClass,
} from '../ui';
import { LiveQuizMonitorPanel } from './LiveQuizMonitorPanel';
import {
  Activity,
  Award,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Lock,
  Play,
  Plus,
  Radio,
  SlidersHorizontal,
  Square,
  Trash2,
  UserCheck,
  Users,
  WifiOff,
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

export const TeacherDashboard: React.FC = () => {
  const {
    currentUser,
    users,
    subjects,
    experiments,
    studentLabSessions,
    experimentEvaluations,
    submissions,
    labAttendanceSheets,
    authorizedAbsenceRequests,
    makeupRequests,
    activeBatchSession,
    sessionRemainingSeconds,
    onlineStudentIds,
    startBatchLabSession,
    endBatchLabSession,
    toggleSessionCopyPaste,
    updateSessionActivityType,
    updateTeacherAssignedBatches,
    setActiveNavTab,
    openStudentDetail,
  } = useApp();
  const { toast, confirm } = useToast();

  const assignedBatches = useMemo(
    () => currentUser?.assignedBatches || [],
    [currentUser?.assignedBatches]
  );

  const [selectedSemester, setSelectedSemester] = useState<number>(
    activeBatchSession?.semesterNumber || assignedBatches[0]?.semester || 5
  );
  const [selectedBatch, setSelectedBatch] = useState<BatchName>(
    activeBatchSession?.batch || assignedBatches[0]?.batch || 'Batch A'
  );

  useEffect(() => {
    if (activeBatchSession) {
      setSelectedSemester(activeBatchSession.semesterNumber);
      setSelectedBatch(activeBatchSession.batch);
    } else if (assignedBatches.length > 0) {
      setSelectedSemester(assignedBatches[0].semester);
      setSelectedBatch(assignedBatches[0].batch);
    }
  }, [currentUser?.id, activeBatchSession?.id]);

  // Session launch controls
  const [selectedExpId, setSelectedExpId] = useState<string>(experiments[0]?.id || 'exp-01');
  const [sessionDurationInput, setSessionDurationInput] = useState<number>(120);
  const [copyPasteLocked, setCopyPasteLocked] = useState<boolean>(true);
  const [activityTypeInput, setActivityTypeInput] = useState<'quiz' | 'viva'>('viva');
  const [rosterSearch, setRosterSearch] = useState('');

  // Manage assigned batches modal
  const [isManageBatchesOpen, setIsManageBatchesOpen] = useState(false);
  const [draftBatches, setDraftBatches] = useState(assignedBatches);
  const [draftLabRoom, setDraftLabRoom] = useState(currentUser?.labRoom || 'ISE-LAB-01');
  const [newSem, setNewSem] = useState<number>(5);
  const [newBatch, setNewBatch] = useState<BatchName>('Batch A');
  const [newSubjectId, setNewSubjectId] = useState<string>(subjects[0]?.id || 'sub-is504');

  const allStudents = useMemo(() => users.filter((u) => u.role === 'student'), [users]);

  const myAssignedStudents = useMemo(() => {
    if (assignedBatches.length === 0) return allStudents;
    return allStudents.filter((st) =>
      isCohortAssignedToTeacher(
        currentUser,
        st.semester || st.currentSemester || 5,
        st.batch || 'Batch A'
      )
    );
  }, [allStudents, assignedBatches, currentUser]);

  const selectedCohortStudents = useMemo(() => {
    return allStudents.filter(
      (st) =>
        (st.semester || st.currentSemester || 5) === selectedSemester &&
        (st.batch || 'Batch A') === selectedBatch
    );
  }, [allStudents, selectedSemester, selectedBatch]);

  // Real telemetry counts across assigned students
  const telemetrySummary = useMemo(() => {
    let activeCount = 0;
    let idleCount = 0;
    let disconnectedCount = 0;
    let submittedCount = 0;

    for (const st of myAssignedStudents) {
      const latestSession = studentLabSessions
        .filter((s) => !s.labSessionId.startsWith('ls-prev-') && s.studentId === st.id)
        .sort((a, b) => (b.lastInteractionTime || '').localeCompare(a.lastInteractionTime || ''))[0];

      const hasSubmitted =
        latestSession?.activityStatus === 'Submitted' ||
        submissions.some((sub) => sub.studentId === st.id && activeBatchSession && sub.experimentId === activeBatchSession.experimentId);

      if (hasSubmitted) {
        submittedCount += 1;
      } else if (
        onlineStudentIds.includes(st.id) ||
        latestSession?.activityStatus === 'Typing' ||
        latestSession?.activityStatus === 'Compiling' ||
        latestSession?.activityStatus === 'Viewing'
      ) {
        if (latestSession?.activityStatus === 'Idle') {
          idleCount += 1;
        } else {
          activeCount += 1;
        }
      } else if (latestSession?.activityStatus === 'Idle') {
        idleCount += 1;
      } else {
        disconnectedCount += 1;
      }
    }

    const pendingEvaluationsCount =
      experimentEvaluations.filter(
        (ev) =>
          (assignedBatches.length === 0 || isCohortAssignedToTeacher(currentUser, ev.semesterNumber, ev.batch)) &&
          (ev.finalMarks === null || ev.resultStatus !== 'Evaluated')
      ).length +
      authorizedAbsenceRequests.filter((r) => r.status === 'Pending Approval').length +
      makeupRequests.filter((r) => r.status === 'Pending').length;

    return {
      totalAssigned: myAssignedStudents.length,
      activeCount,
      idleCount,
      disconnectedCount,
      submittedCount,
      pendingEvaluationsCount,
    };
  }, [
    myAssignedStudents,
    studentLabSessions,
    submissions,
    activeBatchSession,
    onlineStudentIds,
    experimentEvaluations,
    assignedBatches,
    currentUser,
    authorizedAbsenceRequests,
    makeupRequests,
  ]);

  // Chart 1: Cohort Coding Activity (Active vs Idle minutes per student in selected cohort)
  const codingActivityChartData = useMemo(() => {
    return selectedCohortStudents.slice(0, 8).map((st) => {
      const stSessions = studentLabSessions.filter(
        (s) => !s.labSessionId.startsWith('ls-prev-') && s.studentId === st.id
      );
      const activeMins = Math.round(
        stSessions.reduce((acc, s) => acc + (s.activeTimeSeconds || 0), 0) / 60
      );
      const idleMins = Math.round(
        stSessions.reduce((acc, s) => acc + (s.idleTimeSeconds || 0), 0) / 60
      );
      return {
        name: st.name.split(' ')[0],
        active: activeMins,
        idle: idleMins,
      };
    });
  }, [selectedCohortStudents, studentLabSessions]);

  // Chart 2: Subject / Batch Average Marks (/30)
  const batchPerformanceChartData = useMemo(() => {
    const cohorts =
      assignedBatches.length > 0
        ? assignedBatches
        : [{ semester: selectedSemester, batch: selectedBatch, subjectId: subjects[0]?.id || '' }];

    return cohorts.map((c) => {
      const subj = subjects.find((s) => s.id === c.subjectId);
      const evals = experimentEvaluations.filter(
        (ev) => ev.semesterNumber === c.semester && ev.batch === c.batch && ev.finalMarks !== null
      );
      const avgMarks =
        evals.length > 0
          ? Math.round((evals.reduce((sum, ev) => sum + (ev.finalMarks || 0), 0) / evals.length) * 10) / 10
          : 0;
      const presentCount = labAttendanceSheets
        .filter((sh) => sh.semesterNumber === c.semester && sh.batch === c.batch)
        .reduce((sum, sh) => sum + sh.entries.filter((e) => e.status === 'Present').length, 0);
      const totalAttEntries = labAttendanceSheets
        .filter((sh) => sh.semesterNumber === c.semester && sh.batch === c.batch)
        .reduce((sum, sh) => sum + sh.entries.length, 0);
      const attendancePct =
        totalAttEntries > 0 ? Math.round((presentCount / totalAttEntries) * 100) : 0;

      return {
        label: `S${c.semester} ${c.batch.replace('Batch ', '')} (${subj?.code || 'LAB'})`,
        avgMarks,
        attendancePct,
      };
    });
  }, [assignedBatches, selectedSemester, selectedBatch, subjects, experimentEvaluations, labAttendanceSheets]);

  const selectedAssignment = assignedBatches.find(
    (ab) => ab.semester === selectedSemester && ab.batch === selectedBatch
  );
  const selectedSubject =
    subjects.find((s) => s.id === selectedAssignment?.subjectId) ||
    subjects.find((s) => s.semesterNumber === selectedSemester);

  const handleStartSession = async () => {
    const res = await startBatchLabSession({
      semesterNumber: selectedSemester,
      batch: selectedBatch,
      durationMinutes: sessionDurationInput || 120,
      subjectId: selectedSubject?.id,
      experimentId: selectedExpId,
      isCopyPasteRestricted: copyPasteLocked,
      evaluationActivityType: activityTypeInput,
    });
    if (res.success) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const handleEndSession = async () => {
    const ok = await confirm({
      title: 'End Active Lab Session?',
      message: `End the running session for Semester ${activeBatchSession?.semesterNumber} ${activeBatchSession?.batch}?`,
      confirmLabel: 'End Session',
      tone: 'danger',
    });
    if (!ok) return;
    await endBatchLabSession(activeBatchSession?.id);
    toast.success('Batch lab session closed.');
  };

  const handleSaveBatches = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    await updateTeacherAssignedBatches(currentUser.id, draftBatches, draftLabRoom);
    setIsManageBatchesOpen(false);
    toast.success('Assigned teaching cohorts saved.');
  };

  const formatCountdown = (sec: number) => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const filteredCohortStudents = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return selectedCohortStudents.filter((st) => {
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        (st.usn || '').toLowerCase().includes(q) ||
        st.email.toLowerCase().includes(q)
      );
    });
  }, [selectedCohortStudents, rosterSearch]);

  const rosterColumns: DataTableColumn<User>[] = [
    {
      key: 'student',
      header: 'Student',
      render: (st) => (
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#0B1528] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
            {st.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-slate-900 truncate">{st.name}</div>
            <div className="text-[10px] font-mono text-blue-700 font-semibold">{st.usn || 'N/A'}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'cohort',
      header: 'Cohort',
      render: (st) => (
        <span className="font-mono text-slate-700">
          Sem {st.semester || st.currentSemester || 5} · {st.batch || 'Batch A'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Live Status',
      render: (st) => {
        const latest = studentLabSessions
          .filter((s) => !s.labSessionId.startsWith('ls-prev-') && s.studentId === st.id)
          .sort((a, b) => (b.lastInteractionTime || '').localeCompare(a.lastInteractionTime || ''))[0];
        const isOnline = onlineStudentIds.includes(st.id);
        let kind: StatusKind = 'disconnected';
        let label = 'Disconnected';

        if (latest?.activityStatus === 'Submitted') {
          kind = 'submitted';
          label = 'Submitted';
        } else if (isOnline || (latest && ['Typing', 'Compiling', 'Viewing'].includes(latest.activityStatus))) {
          kind = latest?.activityStatus === 'Compiling' ? 'compiling' : 'active';
          label = latest?.activityStatus || 'Active';
        } else if (latest?.activityStatus === 'Idle') {
          kind = 'idle';
          label = 'Idle';
        }
        return <StatusBadge status={kind} label={label} />;
      },
    },
    {
      key: 'marks',
      header: 'Avg Score (/30)',
      align: 'right',
      render: (st) => {
        const evals = experimentEvaluations.filter((e) => e.studentId === st.id && e.finalMarks !== null);
        if (evals.length === 0) {
          return <span className="font-mono text-slate-400">Pending</span>;
        }
        const avg = Math.round((evals.reduce((acc, e) => acc + (e.finalMarks || 0), 0) / evals.length) * 10) / 10;
        return <span className="font-mono font-bold text-[#0B1528] tabular-nums">{avg} / 30</span>;
      },
    },
    {
      key: 'submissions',
      header: 'Submissions',
      align: 'right',
      render: (st) => {
        const count = submissions.filter((sub) => sub.studentId === st.id).length;
        return <span className="font-mono text-slate-700 tabular-nums">{count}</span>;
      },
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title={`Faculty Control Overview`}
        description={`${currentUser?.name || 'Faculty'} · ${currentUser?.designation || 'Lab Supervisor'} · ${currentUser?.labRoom || 'ISE-LAB-01'} · ${COLLEGE_CONFIG.name}`}
        breadcrumbs={[{ label: 'SmartLab' }, { label: 'Faculty Overview' }]}
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setDraftBatches(assignedBatches);
                setDraftLabRoom(currentUser?.labRoom || 'ISE-LAB-01');
                setIsManageBatchesOpen(true);
              }}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Manage Cohorts</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveNavTab('marks_evaluation')}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Award className="w-3.5 h-3.5 text-blue-600" />
              <span>Evaluate Marks</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveNavTab('student_monitoring')}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>Live Monitoring</span>
            </button>
          </>
        }
      />

      {/* 6 Required Faculty Overview KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <StatCard
          label="Assigned Students"
          value={telemetrySummary.totalAssigned}
          subtext={`${assignedBatches.length} cohort(s)`}
          icon={<Users className="w-4 h-4" />}
          tone="blue"
          onClick={() => setActiveNavTab('my_batches')}
        />
        <StatCard
          label="Currently Active"
          value={telemetrySummary.activeCount}
          subtext="Online / Coding"
          icon={<UserCheck className="w-4 h-4" />}
          tone="emerald"
          onClick={() => setActiveNavTab('student_monitoring')}
        />
        <StatCard
          label="Idle Students"
          value={telemetrySummary.idleCount}
          subtext="Session inactive"
          icon={<Clock className="w-4 h-4" />}
          tone="amber"
          onClick={() => setActiveNavTab('student_monitoring')}
        />
        <StatCard
          label="Disconnected"
          value={telemetrySummary.disconnectedCount}
          subtext="Offline right now"
          icon={<WifiOff className="w-4 h-4" />}
          tone="slate"
          onClick={() => setActiveNavTab('student_monitoring')}
        />
        <StatCard
          label="Submitted Labs"
          value={telemetrySummary.submittedCount}
          subtext="Completed runs"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="purple"
          onClick={() => setActiveNavTab('faculty_lab_history')}
        />
        <StatCard
          label="Pending Evals"
          value={telemetrySummary.pendingEvaluationsCount}
          subtext="Marks & requests"
          icon={<FileCheck2 className="w-4 h-4" />}
          tone="cyan"
          onClick={() => setActiveNavTab('marks_evaluation')}
        />
      </div>

      {/* Assigned Cohorts Switcher + Live Lab Session Control */}
      <Card>
        <CardHeader
          title={`Lab Session Control · ${currentUser?.labRoom || 'ISE-LAB-01'}`}
          subtitle="Select an assigned cohort to launch, configure, or monitor a live laboratory execution window"
          action={
            activeBatchSession ? (
              <div className="flex flex-wrap items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl text-xs">
                <Clock className="w-3.5 h-3.5 text-emerald-700" />
                <span className="font-mono font-bold text-emerald-900 tabular-nums">
                  S{activeBatchSession.semesterNumber} {activeBatchSession.batch} · {formatCountdown(sessionRemainingSeconds)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void toggleSessionCopyPaste(
                      activeBatchSession.id,
                      !activeBatchSession.isCopyPasteRestricted
                    )
                  }
                  className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[11px] font-semibold text-slate-700"
                >
                  {activeBatchSession.isCopyPasteRestricted ? 'Paste Locked' : 'Paste Open'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void updateSessionActivityType(
                      activeBatchSession.id,
                      activeBatchSession.evaluationActivityType === 'viva' ? 'quiz' : 'viva'
                    )
                  }
                  className="px-2 py-0.5 rounded bg-white border border-emerald-200 text-[11px] font-semibold text-blue-700"
                >
                  Mode: {activeBatchSession.evaluationActivityType === 'viva' ? 'Viva' : 'Quiz'}
                </button>
                <button
                  type="button"
                  onClick={() => void handleEndSession()}
                  className="px-2.5 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold inline-flex items-center gap-1"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>End</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveNavTab('faculty_attendance')}
                className="h-8 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Take Attendance First</span>
              </button>
            )
          }
        />
        <CardContent className="space-y-4">
          {assignedBatches.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {assignedBatches.map((item) => {
                const subj = subjects.find((s) => s.id === item.subjectId);
                const isSelected =
                  selectedSemester === item.semester && selectedBatch === item.batch;
                return (
                  <button
                    key={`${item.semester}-${item.batch}`}
                    type="button"
                    onClick={() => {
                      setSelectedSemester(item.semester);
                      setSelectedBatch(item.batch);
                    }}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                      isSelected
                        ? 'bg-blue-600 border-blue-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    Sem {item.semester} · {item.batch} ({subj?.code || `IS${item.semester}04`})
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <div className="lg:col-span-2">
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                Experiment
              </label>
              <select
                value={selectedExpId}
                onChange={(e) => setSelectedExpId(e.target.value)}
                className={selectBaseClass}
              >
                {experiments.map((exp) => (
                  <option key={exp.id} value={exp.id}>
                    {exp.subjectCode} · Exp #{exp.experimentNumber}: {exp.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                Evaluation Mode (10M)
              </label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 h-9">
                <button
                  type="button"
                  onClick={() => setActivityTypeInput('viva')}
                  className={`rounded-lg text-[11px] font-semibold ${
                    activityTypeInput === 'viva'
                      ? 'bg-white text-[#0B1528] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Viva
                </button>
                <button
                  type="button"
                  onClick={() => setActivityTypeInput('quiz')}
                  className={`rounded-lg text-[11px] font-semibold ${
                    activityTypeInput === 'quiz'
                      ? 'bg-white text-[#0B1528] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Quiz
                </button>
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                Duration (min) &amp; Paste
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={15}
                  max={240}
                  value={sessionDurationInput}
                  onChange={(e) => setSessionDurationInput(Math.max(15, Number(e.target.value)))}
                  className={`${inputBaseClass} w-20 font-mono tabular-nums`}
                />
                <button
                  type="button"
                  onClick={() => setCopyPasteLocked((p) => !p)}
                  className={`flex-1 h-9 px-2 rounded-xl border text-[11px] font-semibold whitespace-nowrap ${
                    copyPasteLocked
                      ? 'bg-blue-50 border-blue-200 text-blue-700'
                      : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  {copyPasteLocked ? 'Paste Locked' : 'Paste Open'}
                </button>
              </div>
            </div>

            <div>
              <button
                type="button"
                disabled={Boolean(activeBatchSession) || assignedBatches.length === 0}
                onClick={() => void handleStartSession()}
                className={`w-full h-9 px-4 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 ${
                  activeBatchSession || assignedBatches.length === 0
                    ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                }`}
              >
                {activeBatchSession ? (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Session Active</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Start Session</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Clean Analytics Row (§I) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6">
          <CardHeader
            title={`Coding Activity · Sem ${selectedSemester} ${selectedBatch}`}
            subtitle="Active coding vs idle time (minutes) recorded in student sessions"
          />
          <CardContent>
            {codingActivityChartData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-500">
                No student sessions recorded for this cohort yet.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={codingActivityChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#cbd5e1', fontSize: '12px' }} />
                    <Bar dataKey="active" name="Active (min)" fill="#2563EB" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="idle" name="Idle (min)" fill="#CBD5E1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Batch Performance & Attendance"
            subtitle="Average finalized score (/30) and verified attendance rate across assigned cohorts"
          />
          <CardContent>
            {batchPerformanceChartData.length === 0 ? (
              <div className="h-56 flex items-center justify-center text-xs text-slate-500">
                Assign teaching cohorts to inspect batch performance trends.
              </div>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={batchPerformanceChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip contentStyle={{ borderRadius: '10px', borderColor: '#cbd5e1', fontSize: '12px' }} />
                    <Bar dataKey="avgMarks" name="Avg Marks (/30)" fill="#0891B2" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="attendancePct" name="Attendance (%)" fill="#6366F1" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Live Quiz Monitor if any active quiz */}
      <LiveQuizMonitorPanel />

      {/* Assigned Student Roster Table -> Opens 8-Tab Student Detail View */}
      <DataTable
        data={filteredCohortStudents}
        columns={rosterColumns}
        rowKey={(st) => st.id}
        searchable
        searchPlaceholder={`Search students in Sem ${selectedSemester} ${selectedBatch}...`}
        searchValue={rosterSearch}
        onSearchChange={setRosterSearch}
        toolbarTitle={`Assigned Student Roster · Sem ${selectedSemester} ${selectedBatch} (${filteredCohortStudents.length})`}
        onRowClick={(st) => openStudentDetail(st.id)}
        pageSize={8}
        emptyTitle="No students enrolled in this cohort"
        emptyDescription="Switch cohorts above or ask an administrator to assign students to this batch."
      />

      {/* Manage Assigned Cohorts Modal */}
      <Modal
        open={isManageBatchesOpen}
        onClose={() => setIsManageBatchesOpen(false)}
        title="Manage Assigned Teaching Cohorts"
        subtitle="Configure the laboratory room and semester/batch assignments visible on your workspace"
      >
        <form onSubmit={handleSaveBatches} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">
              Assigned Laboratory Room
            </label>
            <input
              type="text"
              required
              value={draftLabRoom}
              onChange={(e) => setDraftLabRoom(e.target.value)}
              className={inputBaseClass}
              placeholder="ISE-LAB-01"
            />
          </div>

          <div className="space-y-2">
            <label className="font-semibold text-slate-700 block">
              Current Batch Assignments ({draftBatches.length})
            </label>
            {draftBatches.length === 0 ? (
              <p className="p-3 rounded-xl border border-dashed border-slate-200 text-slate-500 text-center">
                No cohorts added yet.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {draftBatches.map((b, idx) => {
                  const sub = subjects.find((s) => s.id === b.subjectId);
                  return (
                    <div
                      key={`${b.semester}-${b.batch}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <span className="font-medium text-slate-900">
                        Semester {b.semester} · {b.batch}{' '}
                        <span className="font-mono text-blue-700">({sub?.code || b.subjectId})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setDraftBatches((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-12 gap-2 pt-2 border-t border-slate-100">
            <select
              value={newSem}
              onChange={(e) => setNewSem(Number(e.target.value))}
              className={`${selectBaseClass} col-span-3`}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>Sem {s}</option>
              ))}
            </select>
            <select
              value={newBatch}
              onChange={(e) => setNewBatch(e.target.value as BatchName)}
              className={`${selectBaseClass} col-span-3`}
            >
              <option value="Batch A">Batch A</option>
              <option value="Batch B">Batch B</option>
              <option value="Batch C">Batch C</option>
            </select>
            <select
              value={newSubjectId}
              onChange={(e) => setNewSubjectId(e.target.value)}
              className={`${selectBaseClass} col-span-4`}
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.code}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => {
                const exists = draftBatches.some(
                  (b) => b.semester === newSem && b.batch === newBatch
                );
                if (!exists) {
                  setDraftBatches((prev) => [
                    ...prev,
                    { semester: newSem, batch: newBatch, subjectId: newSubjectId },
                  ]);
                }
              }}
              className="col-span-2 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center justify-center"
              title="Add cohort"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsManageBatchesOpen(false)}
              className="h-9 px-4 rounded-xl bg-slate-100 text-slate-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
