import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { Card, CardContent, CardHeader, PageHeader, StatCard, StatusBadge } from '../ui';
import { BookOpen, Code2, FlaskConical, Layers, Play, Users2 } from 'lucide-react';

export const StudentSubjects: React.FC = () => {
  const {
    currentUser,
    subjects,
    experiments,
    labSessions,
    submissions,
    users,
    setActiveNavTab,
    startLab,
  } = useApp();

  const sem = currentUser?.semester || currentUser?.currentSemester || 5;
  const batch = currentUser?.batch || 'Batch A';
  const [showAllSemesters, setShowAllSemesters] = useState(false);

  const visibleSubjects = useMemo(() => {
    const list = showAllSemesters
      ? subjects
      : subjects.filter((s) => s.semesterNumber === sem);
    return list.length > 0 ? list : subjects;
  }, [subjects, sem, showAllSemesters]);

  const completedExpIds = useMemo(() => {
    const set = new Set<string>();
    submissions
      .filter((s) => s.studentId === currentUser?.id && s.experimentId)
      .forEach((s) => {
        if (s.experimentId) set.add(s.experimentId);
      });
    return set;
  }, [submissions, currentUser?.id]);

  return (
    <div className="p-5 lg:p-7 max-w-7xl mx-auto space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Student Portal' }, { label: 'My Subjects' }]}
        title="Enrolled Laboratory Subjects & Curriculum"
        description={`Semester ${sem} · ${batch} · Browse your laboratory courses, faculty coordinators, and syllabus experiments.`}
        actions={
          <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
            <button
              type="button"
              onClick={() => setShowAllSemesters(false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                !showAllSemesters ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Semester {sem}
            </button>
            <button
              type="button"
              onClick={() => setShowAllSemesters(true)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                showAllSemesters ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              All Semesters
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Enrolled Subjects"
          value={visibleSubjects.length}
          subtext={showAllSemesters ? 'All active semesters' : `Semester ${sem} curriculum`}
          icon={<BookOpen className="w-4 h-4" />}
          tone="blue"
        />
        <StatCard
          label="Total Experiments"
          value={experiments.filter((e) => visibleSubjects.some((s) => s.id === e.subjectId)).length}
          subtext="Configured syllabus problems"
          icon={<FlaskConical className="w-4 h-4" />}
          tone="cyan"
        />
        <StatCard
          label="Submitted Programs"
          value={completedExpIds.size}
          subtext="Across enrolled courses"
          icon={<Code2 className="w-4 h-4" />}
          tone="emerald"
        />
        <StatCard
          label="Active Cohort"
          value={`Sem ${sem} · ${batch.replace('Batch ', '')}`}
          subtext={currentUser?.usn || 'Student'}
          icon={<Layers className="w-4 h-4" />}
          tone="purple"
        />
      </div>

      {visibleSubjects.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-700">No laboratory subjects found</p>
            <p className="text-[11px] text-slate-500">
              Subjects configured by faculty or administration will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5">
          {visibleSubjects.map((subj) => {
            const subjExps = experiments
              .filter((e) => e.subjectId === subj.id)
              .sort((a, b) => a.experimentNumber - b.experimentNumber);

            const faculty = users.find(
              (u) =>
                u.role === 'teacher' &&
                (u.assignedBatches || []).some(
                  (ab) => ab.subjectId === subj.id || (ab.semester === subj.semesterNumber && ab.batch === batch)
                )
            );

            const liveSession = labSessions.find(
              (ls) =>
                ls.subjectId === subj.id &&
                ls.semesterNumber === sem &&
                ls.batch === batch &&
                ls.status === 'ongoing'
            );

            return (
              <Card key={subj.id}>
                <CardHeader
                  title={`${subj.code} · ${subj.name}`}
                  subtitle={`${subj.department} · Semester ${subj.semesterNumber} · ${subj.credits} Credits · Primary Language: ${subj.primaryLanguage.toUpperCase()}`}
                  icon={<BookOpen className="w-4 h-4" />}
                  actions={
                    <div className="flex items-center gap-2">
                      {faculty && (
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg">
                          <Users2 className="w-3.5 h-3.5 text-blue-600" />
                          {faculty.name}
                        </span>
                      )}
                      {liveSession ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await startLab(liveSession.id);
                            setActiveNavTab('editor');
                          }}
                          className="h-8 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>Join Live Lab</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveNavTab('my_lab')}
                          className="h-8 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold"
                        >
                          View Sessions
                        </button>
                      )}
                    </div>
                  }
                />
                <CardContent>
                  {subjExps.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      No experiments published for this subject yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {subjExps.map((exp) => {
                        const isDone = completedExpIds.has(exp.id);
                        return (
                          <div
                            key={exp.id}
                            className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/90 flex items-start justify-between gap-3"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-[11px] font-bold text-blue-700">
                                  Exp {exp.experimentNumber}
                                </span>
                                <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#0B1528] text-blue-100">
                                  {exp.programmingLanguage}
                                </span>
                                <StatusBadge
                                  status={isDone ? 'submitted' : 'scheduled'}
                                  label={isDone ? 'Submitted' : 'Assigned'}
                                />
                              </div>
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {exp.title}
                              </p>
                              <p className="text-[11px] text-slate-600 line-clamp-2">
                                {exp.description}
                              </p>
                            </div>
                            <span className="text-[11px] font-mono text-slate-500 shrink-0 tabular-nums">
                              {exp.testCases.length} tests
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
