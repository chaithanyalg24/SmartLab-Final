import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { BatchName, StudentLabSession, User } from '../../types';
import { COLLEGE_CONFIG } from '../../constants/college';
import { isCohortAssignedToTeacher } from '../../utils/facultyScope';
import { Card, CardContent, CardHeader, StatusBadge, StatusKind, inputBaseClass, selectBaseClass } from '../ui';
import { StudentDetailModal } from './StudentDetailModal';
import { LabReportModal } from './LabReportModal';
import {
  Activity,
  ArrowUpRight,
  Clock,
  Code2,
  Cpu,
  Eye,
  FileSpreadsheet,
  Lock,
  Radio,
  Search,
  Square,
  Terminal,
  UserCheck,
  WifiOff,
} from 'lucide-react';

type MonitorFilterStatus = 'all' | 'active' | 'idle' | 'disconnected' | 'submitted';

interface MonitoredStudentRow {
  student: User;
  session: StudentLabSession | null;
  subjectCode: string;
  subjectName: string;
  isOnline: boolean;
  derivedStatus: 'active' | 'idle' | 'disconnected' | 'submitted';
  statusKind: StatusKind;
  statusLabel: string;
  language: string;
  activeSeconds: number;
  idleSeconds: number;
  compilations: number;
  successfulCompilations: number;
  failedCompilations: number;
  executions: number;
  executionErrors: number;
  lastHeartbeat: string;
  submissionStatus: string;
  submissionsCount: number;
}

function formatDurationShort(sec: number): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

export const StudentMonitoring: React.FC = () => {
  const {
    currentUser,
    users,
    subjects,
    studentLabSessions,
    submissions,
    compilationActivityLogs,
    studentExecutionLogs,
    activeBatchSession,
    sessionRemainingSeconds,
    onlineStudentIds,
    endBatchLabSession,
    approveStudentMarks,
    runAiEvaluationForSession,
    openStudentDetail,
  } = useApp();
  const { toast, confirm } = useToast();

  const assignedBatches = useMemo(
    () => currentUser?.assignedBatches || [],
    [currentUser?.assignedBatches]
  );

  const [scopeMode, setScopeMode] = useState<'assigned' | 'all'>(
    assignedBatches.length > 0 ? 'assigned' : 'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSemester, setSelectedSemester] = useState<string>(
    activeBatchSession
      ? String(activeBatchSession.semesterNumber)
      : assignedBatches[0]
      ? String(assignedBatches[0].semester)
      : 'all'
  );
  const [selectedBatch, setSelectedBatch] = useState<string>(
    activeBatchSession
      ? activeBatchSession.batch
      : assignedBatches[0]
      ? assignedBatches[0].batch
      : 'all'
  );
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<MonitorFilterStatus>('all');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const [inspectSession, setInspectSession] = useState<StudentLabSession | null>(null);
  const [isInspectModalOpen, setIsInspectModalOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  useEffect(() => {
    if (activeBatchSession) {
      setSelectedSemester(String(activeBatchSession.semesterNumber));
      setSelectedBatch(activeBatchSession.batch);
      setScopeMode('assigned');
    } else if (assignedBatches.length > 0) {
      setSelectedSemester(String(assignedBatches[0].semester));
      setSelectedBatch(assignedBatches[0].batch);
      setScopeMode('assigned');
    } else {
      setScopeMode('all');
    }
  }, [currentUser?.id, activeBatchSession?.id]);

  const students = useMemo(
    () => users.filter((u) => u.role === 'student'),
    [users]
  );

  // Merge student directory with real Socket.IO presence + StudentLabSession + Submission records
  const monitoredRows = useMemo<MonitoredStudentRow[]>(() => {
    return students
      .filter((st) => {
        const sem = st.semester || st.currentSemester || 5;
        const batch = (st.batch || 'Batch A') as BatchName;
        if (scopeMode === 'assigned' && assignedBatches.length > 0) {
          if (!isCohortAssignedToTeacher(currentUser, sem, batch)) return false;
        }
        if (selectedSemester !== 'all' && sem !== Number(selectedSemester)) return false;
        if (selectedBatch !== 'all' && batch !== selectedBatch) return false;
        return true;
      })
      .map((st) => {
        const sem = st.semester || st.currentSemester || 5;
        const batch = (st.batch || 'Batch A') as BatchName;

        // Pick active session first, else most recent StudentLabSession for this student
        const studentSessions = studentLabSessions
          .filter((s) => !s.labSessionId.startsWith('ls-prev-') && s.studentId === st.id)
          .sort((a, b) => (b.lastInteractionTime || '').localeCompare(a.lastInteractionTime || ''));

        const matchingActiveSession = activeBatchSession
          ? studentSessions.find((s) => s.labSessionId === activeBatchSession.id)
          : undefined;
        const session = matchingActiveSession || studentSessions[0] || null;

        const assignedSub = assignedBatches.find((ab) => ab.semester === sem && ab.batch === batch);
        const matchedSubject =
          subjects.find((sub) => sub.id === assignedSub?.subjectId) ||
          subjects.find((sub) => sub.semesterNumber === sem);

        const subjectCode = matchedSubject?.code || `IS${sem}04`;
        const subjectName = session?.subjectName || matchedSubject?.name || COLLEGE_CONFIG.department;

        const isOnline = onlineStudentIds.includes(st.id);
        const stSubmissions = submissions.filter((sub) => sub.studentId === st.id);
        const sessionSubmitted =
          session?.activityStatus === 'Submitted' ||
          session?.assignmentStatus === 'Completed' ||
          (activeBatchSession &&
            stSubmissions.some(
              (sub) => sub.experimentId === activeBatchSession.experimentId
            ));

        let derivedStatus: MonitoredStudentRow['derivedStatus'] = 'disconnected';
        let statusKind: StatusKind = 'disconnected';
        let statusLabel = 'Disconnected';

        if (sessionSubmitted) {
          derivedStatus = 'submitted';
          statusKind = 'submitted';
          statusLabel = 'Submitted';
        } else if (
          isOnline ||
          session?.activityStatus === 'Typing' ||
          session?.activityStatus === 'Compiling' ||
          session?.activityStatus === 'Viewing'
        ) {
          if (session?.activityStatus === 'Idle') {
            derivedStatus = 'idle';
            statusKind = 'idle';
            statusLabel = 'Idle';
          } else {
            derivedStatus = 'active';
            statusKind =
              session?.activityStatus === 'Compiling'
                ? 'compiling'
                : session?.activityStatus === 'Typing'
                ? 'typing'
                : 'active';
            statusLabel = session?.activityStatus || 'Active';
          }
        } else if (session?.activityStatus === 'Idle') {
          derivedStatus = 'idle';
          statusKind = 'idle';
          statusLabel = 'Idle';
        }

        const stCompLogs = compilationActivityLogs.filter((l) => l.studentId === st.id);
        const stExecLogs = studentExecutionLogs.filter((l) => l.studentId === st.id);

        return {
          student: st,
          session,
          subjectCode,
          subjectName,
          isOnline,
          derivedStatus,
          statusKind,
          statusLabel,
          language: session?.programmingLanguage || 'python',
          activeSeconds: session?.activeTimeSeconds || 0,
          idleSeconds: session?.idleTimeSeconds || 0,
          compilations: session?.compilationAttempts ?? stCompLogs.length,
          successfulCompilations:
            session?.successfulCompilations ??
            stCompLogs.filter((c) => c.success).length,
          failedCompilations:
            session?.failedCompilations ??
            stCompLogs.filter((c) => !c.success).length,
          executions: session?.programExecutions ?? stExecLogs.length,
          executionErrors:
            session?.executionErrors ??
            stExecLogs.filter((e) => !e.success).length,
          lastHeartbeat: session?.lastInteractionTime
            ? new Date(session.lastInteractionTime).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })
            : isOnline
            ? 'Connected now'
            : 'No heartbeat',
          submissionStatus: sessionSubmitted
            ? session?.assignmentStatus || 'Submitted'
            : session
            ? session.assignmentStatus || 'In Progress'
            : 'Not Started',
          submissionsCount: stSubmissions.length,
        };
      });
  }, [
    students,
    scopeMode,
    assignedBatches,
    currentUser,
    selectedSemester,
    selectedBatch,
    studentLabSessions,
    activeBatchSession,
    subjects,
    onlineStudentIds,
    submissions,
    compilationActivityLogs,
    studentExecutionLogs,
  ]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return monitoredRows.filter((row) => {
      if (selectedSubject !== 'all' && row.subjectCode !== selectedSubject) return false;
      if (selectedStatus !== 'all' && row.derivedStatus !== selectedStatus) return false;
      if (q) {
        const matches =
          row.student.name.toLowerCase().includes(q) ||
          (row.student.usn || '').toLowerCase().includes(q) ||
          (row.session?.experimentName || '').toLowerCase().includes(q) ||
          row.subjectCode.toLowerCase().includes(q);
        if (!matches) return false;
      }
      return true;
    });
  }, [monitoredRows, selectedSubject, selectedStatus, searchQuery]);

  // Keep selected student valid
  useEffect(() => {
    if (filteredRows.length === 0) {
      setSelectedStudentId(null);
      return;
    }
    if (!selectedStudentId || !filteredRows.some((r) => r.student.id === selectedStudentId)) {
      setSelectedStudentId(filteredRows[0].student.id);
    }
  }, [filteredRows, selectedStudentId]);

  const selectedRow = useMemo(
    () => filteredRows.find((r) => r.student.id === selectedStudentId) || null,
    [filteredRows, selectedStudentId]
  );

  const counts = useMemo(() => {
    return {
      total: monitoredRows.length,
      active: monitoredRows.filter((r) => r.derivedStatus === 'active').length,
      idle: monitoredRows.filter((r) => r.derivedStatus === 'idle').length,
      disconnected: monitoredRows.filter((r) => r.derivedStatus === 'disconnected').length,
      submitted: monitoredRows.filter((r) => r.derivedStatus === 'submitted').length,
    };
  }, [monitoredRows]);

  const handleEndSession = async () => {
    const ok = await confirm({
      title: 'End Active Lab Session?',
      message: `Ending Semester ${activeBatchSession?.semesterNumber} ${activeBatchSession?.batch} will lock student code execution windows immediately.`,
      confirmLabel: 'End Lab Session',
      tone: 'danger',
    });
    if (!ok) return;
    await endBatchLabSession();
    toast.success('Active lab session ended.');
  };

  const handleApproveFromModal = async (sessionId: string, score: number, feedback: string) => {
    await approveStudentMarks(sessionId, score, feedback);
    if (inspectSession && inspectSession.id === sessionId) {
      setInspectSession({
        ...inspectSession,
        score,
        facultyApprovedScore: score,
        facultyFeedback: feedback,
        isFacultyApproved: true,
      });
    }
    toast.success('Evaluation marks updated.');
  };

  const handleRunAiFromModal = async (sessionId: string) => {
    await runAiEvaluationForSession(sessionId);
    const updated = studentLabSessions.find((s) => s.id === sessionId);
    if (updated) setInspectSession(updated);
    toast.info('Automated analysis completed.');
  };

  const subjectFilterOptions = useMemo(() => {
    const codes = new Set<string>();
    monitoredRows.forEach((r) => codes.add(r.subjectCode));
    return Array.from(codes).sort();
  }, [monitoredRows]);

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-5">
      {/* Top Status & Control Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-[#0B1528]">
              Real-Time Student Telemetry &amp; Lab Activity Monitor
            </h2>
            <p className="text-xs text-slate-600">
              Live Socket.IO presence, heartbeats, active coding durations, and compilation metrics · {currentUser?.labRoom || 'ISE-LAB-01'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setScopeMode('assigned');
                if (assignedBatches[0]) {
                  setSelectedSemester(String(assignedBatches[0].semester));
                  setSelectedBatch(assignedBatches[0].batch);
                }
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                scopeMode === 'assigned'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Assigned Cohorts
            </button>
            <button
              type="button"
              onClick={() => {
                setScopeMode('all');
                setSelectedSemester('all');
                setSelectedBatch('all');
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                scopeMode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Department
            </button>
          </div>

          {activeBatchSession ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-mono">
              <Clock className="w-3.5 h-3.5 text-emerald-700" />
              <span className="font-bold text-emerald-900">
                S{activeBatchSession.semesterNumber} {activeBatchSession.batch}
              </span>
              <span className="text-emerald-700 tabular-nums font-semibold">
                {Math.floor(sessionRemainingSeconds / 60)}m {sessionRemainingSeconds % 60}s
              </span>
              <button
                type="button"
                onClick={() => void handleEndSession()}
                className="ml-1 px-2 py-0.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-sans font-semibold inline-flex items-center gap-1"
              >
                <Square className="w-2.5 h-2.5 fill-current" />
                <span>End</span>
              </button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              <Lock className="w-3.5 h-3.5 text-amber-600" />
              <span>No active session</span>
            </span>
          )}

          <button
            type="button"
            onClick={() => setIsReportModalOpen(true)}
            className="h-9 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* 5 Clickable Telemetry Filter Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { key: 'all' as const, label: 'Tracked Students', count: counts.total, tone: 'text-[#0B1528]', ring: 'border-blue-500 ring-1 ring-blue-500/20' },
          { key: 'active' as const, label: 'Active Now', count: counts.active, tone: 'text-emerald-700', ring: 'border-emerald-500 ring-1 ring-emerald-500/20' },
          { key: 'idle' as const, label: 'Idle', count: counts.idle, tone: 'text-amber-700', ring: 'border-amber-500 ring-1 ring-amber-500/20' },
          { key: 'disconnected' as const, label: 'Disconnected', count: counts.disconnected, tone: 'text-slate-700', ring: 'border-slate-500 ring-1 ring-slate-500/20' },
          { key: 'submitted' as const, label: 'Submitted Labs', count: counts.submitted, tone: 'text-indigo-700', ring: 'border-indigo-500 ring-1 ring-indigo-500/20' },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSelectedStatus(item.key)}
            className={`text-left bg-white border rounded-2xl p-4 transition-all ${
              selectedStatus === item.key ? item.ring : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              {item.label}
            </div>
            <div className={`text-2xl font-bold font-mono tabular-nums mt-1 ${item.tone}`}>
              {item.count}
            </div>
          </button>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
      <Card>
        <CardContent className="py-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-center">
            <div className="lg:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search USN, student name, or experiment..."
                className={`${inputBaseClass} pl-8`}
              />
            </div>

            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className={selectBaseClass}
              aria-label="Filter by semester"
            >
              <option value="all">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                <option key={sem} value={String(sem)}>
                  Semester {sem}
                </option>
              ))}
            </select>

            <select
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className={selectBaseClass}
              aria-label="Filter by batch"
            >
              <option value="all">All Batches</option>
              <option value="Batch A">Batch A</option>
              <option value="Batch B">Batch B</option>
              <option value="Batch C">Batch C</option>
            </select>

            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className={selectBaseClass}
              aria-label="Filter by subject"
            >
              <option value="all">All Subjects</option>
              {subjectFilterOptions.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as MonitorFilterStatus)}
              className={selectBaseClass}
              aria-label="Filter by status"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="idle">Idle</option>
              <option value="disconnected">Disconnected</option>
              <option value="submitted">Submitted</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Split Live Monitoring Workspace: Left Student List Table, Right Live Activity Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Cols: Student List Table */}
        <Card className="lg:col-span-7 overflow-hidden">
          <CardHeader
            title={`Monitored Students (${filteredRows.length})`}
            subtitle="Click any student to inspect live coding telemetry or open their full student profile"
          />

          {filteredRows.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No students match the selected search or status filters.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[540px] overflow-y-auto">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="sticky top-0 z-10 bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase tracking-wider text-slate-600">
                  <tr>
                    <th className="py-3 px-4">Student &amp; USN</th>
                    <th className="py-3 px-3">Cohort</th>
                    <th className="py-3 px-3">Language</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Active</th>
                    <th className="py-3 px-4 text-right">Detail</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) => {
                    const isSelected = row.student.id === selectedStudentId;
                    return (
                      <tr
                        key={row.student.id}
                        onClick={() => setSelectedStudentId(row.student.id)}
                        className={`h-12 cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50/80'
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-[#0B1528] text-white flex items-center justify-center text-[11px] font-bold shrink-0">
                              {row.student.name.charAt(0)}
                            </div>
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-900 truncate">
                                {row.student.name}
                              </div>
                              <div className="text-[10px] font-mono text-blue-700 font-semibold">
                                {row.student.usn || 'N/A'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                          S{row.student.semester || row.student.currentSemester || 5} · {row.student.batch || 'A'}
                        </td>
                        <td className="py-2.5 px-3 font-mono text-[11px] uppercase text-slate-700">
                          {row.language}
                        </td>
                        <td className="py-2.5 px-3">
                          <StatusBadge status={row.statusKind} label={row.statusLabel} />
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 font-semibold whitespace-nowrap">
                          {formatDurationShort(row.activeSeconds)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openStudentDetail(row.student.id);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-white hover:bg-blue-50 border border-slate-200 text-blue-700 font-semibold text-[11px] inline-flex items-center gap-1"
                            title="Open Student Detail Page"
                          >
                            <span>View</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Right 5 Cols: Live Activity Inspector Panel */}
        <Card className="lg:col-span-5">
          {selectedRow ? (
            <>
              <CardHeader
                title={selectedRow.student.name}
                subtitle={`${selectedRow.student.usn || ''} · Sem ${selectedRow.student.semester || 5} ${selectedRow.student.batch || 'Batch A'} · ${selectedRow.subjectCode}`}
                action={
                  <StatusBadge status={selectedRow.statusKind} label={selectedRow.statusLabel} />
                }
              />
              <CardContent className="space-y-4">
                {/* Connection & Experiment Banner */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="text-[10px] font-mono uppercase text-slate-500">
                      Current Experiment
                    </div>
                    <div className="font-semibold text-slate-900 truncate mt-0.5">
                      {selectedRow.session?.experimentName || 'No lab session opened yet'}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-mono font-semibold shrink-0 ${
                      selectedRow.isOnline ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {selectedRow.isOnline ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Socket Online</span>
                      </>
                    ) : (
                      <>
                        <WifiOff className="w-3.5 h-3.5" />
                        <span>Offline</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Telemetry Metric Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[10px] font-semibold uppercase text-slate-500 flex items-center gap-1.5">
                      <Code2 className="w-3.5 h-3.5 text-blue-600" />
                      <span>Current Language</span>
                    </div>
                    <div className="text-sm font-bold font-mono uppercase text-[#0B1528] mt-1">
                      {selectedRow.language}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[10px] font-semibold uppercase text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-cyan-700" />
                      <span>Last Heartbeat</span>
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {selectedRow.lastHeartbeat}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[10px] font-semibold uppercase text-slate-500 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Active Coding Duration</span>
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-emerald-700 mt-1">
                      {formatDurationShort(selectedRow.activeSeconds)}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[10px] font-semibold uppercase text-slate-500 flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-amber-600" />
                      <span>Idle Duration</span>
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-amber-700 mt-1">
                      {formatDurationShort(selectedRow.idleSeconds)}
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[10px] font-semibold uppercase text-slate-500 flex items-center gap-1.5">
                      <Terminal className="w-3.5 h-3.5 text-blue-600" />
                      <span>Compilations</span>
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {selectedRow.compilations}{' '}
                      <span className="text-[11px] font-normal text-slate-500">
                        ({selectedRow.successfulCompilations} ok / {selectedRow.failedCompilations} err)
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-white border border-slate-200">
                    <div className="text-[10px] font-semibold uppercase text-slate-500 flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Executions</span>
                    </div>
                    <div className="text-sm font-bold font-mono tabular-nums text-slate-900 mt-1">
                      {selectedRow.executions}{' '}
                      <span className="text-[11px] font-normal text-slate-500">
                        ({selectedRow.executionErrors} failed)
                      </span>
                    </div>
                  </div>
                </div>

                {/* Submission Status Bar */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between text-xs">
                  <div>
                    <div className="text-[10px] font-semibold uppercase text-slate-500">
                      Lab Submission Status
                    </div>
                    <div className="font-semibold text-slate-900 mt-0.5">
                      {selectedRow.submissionStatus} ·{' '}
                      <span className="font-mono text-slate-600 tabular-nums">
                        {selectedRow.submissionsCount} submission(s) total
                      </span>
                    </div>
                  </div>
                  {selectedRow.session && (
                    <span className="font-mono font-bold text-blue-700 tabular-nums">
                      Tests {selectedRow.session.testCasesPassed}/{selectedRow.session.totalTestCases}
                    </span>
                  )}
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openStudentDetail(selectedRow.student.id)}
                    className="flex-1 h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Open Student Detail</span>
                  </button>

                  {selectedRow.session && (
                    <button
                      type="button"
                      onClick={() => {
                        setInspectSession(selectedRow.session);
                        setIsInspectModalOpen(true);
                      }}
                      className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
                    >
                      Quick View
                    </button>
                  )}
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="p-10 text-center text-xs text-slate-500">
              Select a student from the left list to inspect live Socket.IO activity details.
            </CardContent>
          )}
        </Card>
      </div>

      <StudentDetailModal
        session={inspectSession}
        isOpen={isInspectModalOpen}
        onClose={() => {
          setIsInspectModalOpen(false);
          setInspectSession(null);
        }}
        onApproveMarks={handleApproveFromModal}
        onRunAiEvaluation={handleRunAiFromModal}
      />

      <LabReportModal
        isOpen={isReportModalOpen}
        onClose={() => setIsReportModalOpen(false)}
        sessions={filteredRows.map((r) => r.session).filter((s): s is StudentLabSession => Boolean(s))}
        semesterNumber={selectedSemester === 'all' ? 5 : Number(selectedSemester)}
        batchName={selectedBatch === 'all' ? 'All Batches' : selectedBatch}
      />
    </div>
  );
};
