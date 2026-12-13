import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { BatchName, User } from '../../types';
import { isCohortAssignedToTeacher } from '../../utils/facultyScope';
import {
  Card,
  CardContent,
  DataTable,
  DataTableColumn,
  PageHeader,
  StatCard,
  StatusBadge,
  StatusKind,
} from '../ui';
import { ArrowUpRight, Award, CalendarCheck, CheckCircle2, Users2 } from 'lucide-react';

export const MyBatches: React.FC = () => {
  const {
    users,
    subjects,
    studentLabSessions,
    experimentEvaluations,
    labAttendanceSheets,
    submissions,
    onlineStudentIds,
    currentUser,
    openStudentDetail,
  } = useApp();

  const assignedBatches = useMemo(
    () => currentUser?.assignedBatches || [],
    [currentUser?.assignedBatches]
  );

  const [scopeMode, setScopeMode] = useState<'assigned' | 'all'>(
    assignedBatches.length > 0 ? 'assigned' : 'all'
  );
  const [selectedSemester, setSelectedSemester] = useState<number>(
    assignedBatches[0]?.semester || 5
  );
  const [selectedBatch, setSelectedBatch] = useState<BatchName>(
    assignedBatches[0]?.batch || 'Batch A'
  );
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (assignedBatches.length > 0) {
      setScopeMode('assigned');
      setSelectedSemester(assignedBatches[0].semester);
      setSelectedBatch(assignedBatches[0].batch);
    } else {
      setScopeMode('all');
    }
  }, [currentUser?.id]);

  const students = useMemo(() => users.filter((u) => u.role === 'student'), [users]);

  const cohortStudents = useMemo(() => {
    return students.filter((st) => {
      const sem = st.semester || st.currentSemester || 5;
      return sem === selectedSemester && (st.batch || 'Batch A') === selectedBatch;
    });
  }, [students, selectedSemester, selectedBatch]);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cohortStudents.filter((st) => {
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        (st.usn || '').toLowerCase().includes(q) ||
        st.email.toLowerCase().includes(q)
      );
    });
  }, [cohortStudents, searchQuery]);

  const cohortMetrics = useMemo(() => {
    const ids = new Set(cohortStudents.map((s) => s.id));
    const evals = experimentEvaluations.filter(
      (ev) => ids.has(ev.studentId) && ev.finalMarks !== null
    );
    const avgMarks =
      evals.length > 0
        ? Math.round((evals.reduce((sum, e) => sum + (e.finalMarks || 0), 0) / evals.length) * 10) / 10
        : 0;
    const sheets = labAttendanceSheets.filter(
      (sh) => sh.semesterNumber === selectedSemester && sh.batch === selectedBatch
    );
    const totalAtt = sheets.reduce((sum, sh) => sum + sh.entries.length, 0);
    const presentAtt = sheets.reduce(
      (sum, sh) => sum + sh.entries.filter((e) => e.status === 'Present').length,
      0
    );
    const attPct = totalAtt > 0 ? Math.round((presentAtt / totalAtt) * 100) : 0;
    const subCount = submissions.filter((sub) => ids.has(sub.studentId)).length;
    return { avgMarks, attPct, subCount };
  }, [cohortStudents, experimentEvaluations, labAttendanceSheets, selectedSemester, selectedBatch, submissions]);

  const columns: DataTableColumn<User>[] = [
    {
      key: 'student',
      header: 'Student & USN',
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
      key: 'email',
      header: 'Email',
      render: (st) => <span className="font-mono text-slate-600">{st.email}</span>,
    },
    {
      key: 'attendance',
      header: 'Attendance',
      align: 'right',
      render: (st) => {
        const entries = labAttendanceSheets.flatMap((sh) =>
          sh.entries.filter((e) => e.studentId === st.id)
        );
        if (entries.length === 0) return <span className="text-slate-400 font-mono">—</span>;
        const p = entries.filter((e) => e.status === 'Present').length;
        return (
          <span className="font-mono font-semibold text-slate-800 tabular-nums">
            {Math.round((p / entries.length) * 100)}%
          </span>
        );
      },
    },
    {
      key: 'avgMarks',
      header: 'Avg Marks (/30)',
      align: 'right',
      render: (st) => {
        const evals = experimentEvaluations.filter((e) => e.studentId === st.id && e.finalMarks !== null);
        if (evals.length === 0) return <span className="text-slate-400 font-mono">Pending</span>;
        const avg = Math.round((evals.reduce((s, e) => s + (e.finalMarks || 0), 0) / evals.length) * 10) / 10;
        return <span className="font-mono font-bold text-[#0B1528] tabular-nums">{avg} / 30</span>;
      },
    },
    {
      key: 'status',
      header: 'Live Status',
      render: (st) => {
        const latest = studentLabSessions
          .filter((s) => s.studentId === st.id)
          .sort((a, b) => (b.lastInteractionTime || '').localeCompare(a.lastInteractionTime || ''))[0];
        const isOnline = onlineStudentIds.includes(st.id);
        let kind: StatusKind = 'disconnected';
        let label = 'Offline';
        if (latest?.activityStatus === 'Submitted') {
          kind = 'submitted';
          label = 'Submitted';
        } else if (isOnline || (latest && ['Typing', 'Compiling', 'Viewing'].includes(latest.activityStatus))) {
          kind = 'active';
          label = latest?.activityStatus || 'Active';
        } else if (latest?.activityStatus === 'Idle') {
          kind = 'idle';
          label = 'Idle';
        }
        return <StatusBadge status={kind} label={label} />;
      },
    },
    {
      key: 'action',
      header: 'Profile',
      align: 'right',
      render: (st) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            openStudentDetail(st.id);
          }}
          className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 font-semibold text-[11px] inline-flex items-center gap-1"
        >
          <span>Inspect</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title="Student Performance & Cohort Roster"
        description={`${currentUser?.name} · ${currentUser?.labRoom || 'ISE-LAB-01'} · Click any student row to open their complete 8-tab Student Detail workspace.`}
        breadcrumbs={[{ label: 'SmartLab' }, { label: 'Student Performance' }]}
        actions={
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setScopeMode('assigned');
                if (assignedBatches[0]) {
                  setSelectedSemester(assignedBatches[0].semester);
                  setSelectedBatch(assignedBatches[0].batch);
                }
              }}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                scopeMode === 'assigned' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Assigned Cohorts ({assignedBatches.length})
            </button>
            <button
              type="button"
              onClick={() => setScopeMode('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                scopeMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Department (Sem 1–8)
            </button>
          </div>
        }
      />

      {/* Cohort Picker */}
      {scopeMode === 'assigned' ? (
        assignedBatches.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center space-y-2">
              <Users2 className="w-6 h-6 text-slate-400 mx-auto" />
              <p className="text-xs font-semibold text-slate-800">No cohorts assigned yet.</p>
              <p className="text-xs text-slate-500">
                Assign batches on your Faculty Overview or switch to All Department above.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {assignedBatches.map((ab) => {
              const subj = subjects.find((s) => s.id === ab.subjectId);
              const count = students.filter(
                (s) => (s.semester || s.currentSemester || 5) === ab.semester && s.batch === ab.batch
              ).length;
              const isSelected = selectedSemester === ab.semester && selectedBatch === ab.batch;
              return (
                <button
                  key={`${ab.semester}-${ab.batch}`}
                  type="button"
                  onClick={() => {
                    setSelectedSemester(ab.semester);
                    setSelectedBatch(ab.batch);
                  }}
                  className={`text-left p-4 rounded-2xl border transition-colors ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                      : 'bg-white border-slate-200 text-slate-800 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold">
                      Semester {ab.semester} · {ab.batch}
                    </span>
                    <span className={`text-[11px] font-mono font-bold tabular-nums ${isSelected ? 'text-blue-100' : 'text-blue-600'}`}>
                      {count} students
                    </span>
                  </div>
                  <div className={`text-xs mt-1 truncate ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                    {subj ? `${subj.code} · ${subj.name}` : 'Assigned Laboratory Batch'}
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap rounded-xl bg-white border border-slate-200 p-1 gap-0.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSelectedSemester(sem)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                  selectedSemester === sem ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sem {sem}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 gap-1">
            {(['Batch A', 'Batch B', 'Batch C'] as BatchName[]).map((batch) => {
              const isMine = isCohortAssignedToTeacher(currentUser, selectedSemester, batch);
              return (
                <button
                  key={batch}
                  type="button"
                  onClick={() => setSelectedBatch(batch)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    selectedBatch === batch ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {batch}{isMine ? ' •' : ''}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Summary KPIs for Selected Cohort */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <StatCard
          label="Cohort Size"
          value={cohortStudents.length}
          subtext={`Sem ${selectedSemester} · ${selectedBatch}`}
          icon={<Users2 className="w-4 h-4" />}
          tone="blue"
        />
        <StatCard
          label="Cohort Avg Score"
          value={`${cohortMetrics.avgMarks} / 30`}
          subtext="Evaluated experiments"
          icon={<Award className="w-4 h-4" />}
          tone="purple"
        />
        <StatCard
          label="Batch Attendance"
          value={`${cohortMetrics.attPct}%`}
          subtext="Verified lab sheets"
          icon={<CalendarCheck className="w-4 h-4" />}
          tone="emerald"
        />
        <StatCard
          label="Lab Submissions"
          value={cohortMetrics.subCount}
          subtext="Total programs submitted"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="cyan"
        />
      </div>

      {/* Paginated Student Performance Table */}
      <DataTable
        data={filteredStudents}
        columns={columns}
        rowKey={(st) => st.id}
        searchable
        searchPlaceholder={`Search students in Sem ${selectedSemester} ${selectedBatch}...`}
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        toolbarTitle={`Students · Semester ${selectedSemester} ${selectedBatch} (${filteredStudents.length})`}
        onRowClick={(st) => openStudentDetail(st.id)}
        pageSize={10}
        emptyTitle="No students enrolled"
        emptyDescription={`No students found under Semester ${selectedSemester} ${selectedBatch}.`}
      />
    </div>
  );
};
