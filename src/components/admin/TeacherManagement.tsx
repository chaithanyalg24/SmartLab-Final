import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { BatchName, User } from '../../types';
import {
  DataTable,
  DataTableColumn,
  FormField,
  Modal,
  PageHeader,
  StatCard,
  StatusBadge,
  inputBaseClass,
  selectBaseClass,
} from '../ui';
import { TeacherDashboardInspector } from './TeacherDashboardInspector';
import { Edit2, Eye, Layers, Plus, ShieldCheck, Trash2, Users2 } from 'lucide-react';

export const TeacherManagement: React.FC = () => {
  const {
    users,
    subjects,
    addTeacher,
    updateTeacher,
    deleteTeacher,
    updateAdminFacultyPermissions,
  } = useApp();
  const { toast, confirm } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [department, setDepartment] = useState('Information Science & Engineering');
  const [labRoom, setLabRoom] = useState('ISE-LAB-01');
  const [password, setPassword] = useState('smartlab2026');

  // Faculty Report & Batch Permission Modal State
  const [permModalTeacher, setPermModalTeacher] = useState<User | null>(null);
  const [permCanAccessReports, setPermCanAccessReports] = useState(true);
  const [permBatches, setPermBatches] = useState<
    Array<{ semester: number; batch: BatchName; subjectId: string }>
  >([]);
  const [addSem, setAddSem] = useState<number>(5);
  const [addBatch, setAddBatch] = useState<BatchName>('Batch A');
  const [addSubjectId, setAddSubjectId] = useState<string>(subjects[0]?.id || 'sub-is504');
  const [inspectingTeacher, setInspectingTeacher] = useState<User | null>(null);

  const teachers = useMemo(() => users.filter((u) => u.role === 'teacher'), [users]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers.filter(
      (t) =>
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        (t.employeeCode && t.employeeCode.toLowerCase().includes(q)) ||
        (t.labRoom && t.labRoom.toLowerCase().includes(q))
    );
  }, [teachers, searchQuery]);

  const handleOpenAdd = () => {
    setEditingTeacherId(null);
    setFormError(null);
    setName('');
    setEmail('');
    setEmployeeCode(`FAC-ISE-${Math.floor(100 + Math.random() * 900)}`);
    setDesignation('Assistant Professor');
    setDepartment('Information Science & Engineering');
    setLabRoom(`ISE-LAB-0${(teachers.length % 4) + 1}`);
    setPassword('smartlab2026');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (t: User) => {
    setEditingTeacherId(t.id);
    setFormError(null);
    setName(t.name);
    setEmail(t.email);
    setEmployeeCode(t.employeeCode || '');
    setDesignation(t.designation || 'Assistant Professor');
    setDepartment(t.department || 'Information Science & Engineering');
    setLabRoom(t.labRoom || 'ISE-LAB-01');
    setPassword('');
    setIsModalOpen(true);
  };

  const handleOpenPermissions = (t: User) => {
    setPermModalTeacher(t);
    setPermCanAccessReports(t.canAccessDailyReports !== false);
    setPermBatches(t.assignedBatches || []);
    setAddSem(5);
    setAddBatch('Batch A');
    setAddSubjectId(
      subjects.find((s) => s.semesterNumber === 5)?.id || subjects[0]?.id || 'sub-is504'
    );
  };

  const handleAddPermBatch = () => {
    setPermBatches((prev) => {
      const exists = prev.some(
        (b) => b.semester === addSem && b.batch === addBatch && b.subjectId === addSubjectId
      );
      if (exists) return prev;
      return [...prev, { semester: addSem, batch: addBatch, subjectId: addSubjectId }];
    });
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!permModalTeacher) return;
    const res = await updateAdminFacultyPermissions(permModalTeacher.id, {
      canAccessDailyReports: permCanAccessReports,
      assignedBatches: permBatches,
    });
    setPermModalTeacher(null);
    if (res.ok) {
      toast.success(`Updated report permissions and cohorts for ${permModalTeacher.name}.`);
    } else {
      toast.error(res.error || 'Failed to update faculty report permissions.');
    }
  };

  const handleDeleteTeacher = async (t: User) => {
    const ok = await confirm({
      title: 'Delete Faculty Account',
      message: `Remove faculty member ${t.name} (${t.employeeCode || t.email})? They will no longer be able to sign in.`,
      confirmLabel: 'Delete Faculty',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteTeacher(t.id);
    toast.success(`Removed faculty member ${t.name}.`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!name.trim() || !email.trim() || !employeeCode.trim()) {
      setFormError('Full name, employee code, and email address are required.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingTeacherId) {
        const payload: Partial<User> = {
          name: name.trim(),
          email: email.trim(),
          employeeCode: employeeCode.trim(),
          designation: designation.trim(),
          department,
          labRoom: labRoom.trim(),
        };
        if (password.trim().length >= 6) {
          payload.password = password.trim();
        }
        await updateTeacher(editingTeacherId, payload);
        setIsModalOpen(false);
        toast.success(`Updated faculty account for ${name.trim()}.`);
      } else {
        const res = await addTeacher({
          name: name.trim(),
          email: email.trim(),
          employeeCode: employeeCode.trim(),
          designation: designation.trim(),
          department,
          labRoom: labRoom.trim(),
          password: password || 'smartlab2026',
        });
        if (res.success) {
          setIsModalOpen(false);
          toast.success(`${name.trim()} registered. They can now sign in via Faculty Login.`);
        } else {
          setFormError(res.errorMessage || res.message || `Failed to register ${name.trim()}.`);
        }
      }
    } finally {
      setIsSaving(false);
    }
  };

  const columns: DataTableColumn<User>[] = [
    {
      key: 'name',
      header: 'Faculty Member',
      render: (t) => (
        <div className="flex items-center gap-2.5">
          {t.avatar ? (
            <img
              src={t.avatar}
              alt={t.name}
              className="w-8 h-8 rounded-full object-cover border border-blue-200 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center font-bold text-xs text-blue-700 shrink-0">
              {t.name.charAt(0)}
            </div>
          )}
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => setInspectingTeacher(t)}
              className="font-semibold text-slate-900 hover:text-blue-700 hover:underline text-left block truncate"
            >
              {t.name}
            </button>
            <div className="text-[11px] text-slate-500 truncate">{t.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'employeeCode',
      header: 'Employee Code',
      render: (t) => (
        <span className="font-mono font-bold text-blue-700">{t.employeeCode}</span>
      ),
    },
    {
      key: 'labRoom',
      header: 'Lab Room',
      render: (t) => (
        <span className="font-mono text-slate-700">{t.labRoom || 'ISE-LAB-01'}</span>
      ),
    },
    {
      key: 'designation',
      header: 'Designation',
      render: (t) => <span className="text-slate-700">{t.designation}</span>,
    },
    {
      key: 'cohorts',
      header: 'Assigned Batches',
      render: (t) => (
        <span className="font-mono text-slate-700 tabular-nums">
          {t.assignedBatches && t.assignedBatches.length > 0
            ? t.assignedBatches.map((b) => `S${b.semester}-${b.batch.replace('Batch ', '')}`).join(', ')
            : 'Unassigned'}
        </span>
      ),
    },
    {
      key: 'reports',
      header: 'Daily Reports',
      align: 'center',
      render: (t) => (
        <StatusBadge
          status={t.canAccessDailyReports !== false ? 'success' : 'error'}
          label={t.canAccessDailyReports !== false ? 'Allowed' : 'Restricted'}
        />
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (t) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInspectingTeacher(t)}
            className="h-8 px-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold inline-flex items-center gap-1"
            title="Open complete teacher dashboard inspector"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Inspect</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenPermissions(t)}
            className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 inline-flex items-center justify-center"
            title="Manage report permissions & assigned cohorts"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => handleOpenEdit(t)}
            className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 inline-flex items-center justify-center"
            title="Edit faculty account"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleDeleteTeacher(t)}
            className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 inline-flex items-center justify-center"
            title="Delete faculty account"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const assignedCohortCount = teachers.reduce(
    (sum, t) => sum + (t.assignedBatches?.length || 0),
    0
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Platform Administration' }, { label: 'Faculty Management' }]}
        title="Faculty & Teacher Staff Management"
        description="Register faculty sign-in accounts, assign laboratory rooms, and manage cohort permissions."
        actions={
          <button
            type="button"
            onClick={handleOpenAdd}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Faculty Member</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Faculty Staff"
          value={teachers.length}
          subtext="Active instructor accounts"
          icon={<Users2 className="w-4 h-4" />}
          tone="blue"
        />
        <StatCard
          label="Cohort Assignments"
          value={assignedCohortCount}
          subtext="Semester-batch mappings"
          icon={<Layers className="w-4 h-4" />}
          tone="purple"
        />
        <StatCard
          label="Report Access Enabled"
          value={teachers.filter((t) => t.canAccessDailyReports !== false).length}
          subtext="Daily activity report access"
          icon={<ShieldCheck className="w-4 h-4" />}
          tone="emerald"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(t) => t.id}
        searchable
        searchPlaceholder="Search faculty by name, employee code, lab room, or email..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        pageSize={10}
        emptyTitle="No faculty members found"
        emptyDescription="Adjust your search query or register a new faculty account."
      />

      {/* Add / Edit Modal */}
      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTeacherId ? 'Edit Faculty Account' : 'Register Faculty Member'}
        subtitle="Configure staff credentials, designation, and assigned laboratory room."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="h-9 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="teacher-account-form"
              disabled={isSaving}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Faculty Account'}
            </button>
          </>
        }
      >
        <form id="teacher-account-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {formError}
            </div>
          )}

          <FormField label="Full Name with Title" required>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputBaseClass}
              placeholder="e.g. Dr Girish S C"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Employee Code" required>
              <input
                type="text"
                required
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                className={`${inputBaseClass} font-mono`}
              />
            </FormField>

            <FormField label="Lab Room" required>
              <input
                type="text"
                required
                value={labRoom}
                onChange={(e) => setLabRoom(e.target.value)}
                placeholder="e.g. ISE-LAB-01"
                className={`${inputBaseClass} font-mono`}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Email Address" required>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="faculty@gmail.com"
                className={inputBaseClass}
              />
            </FormField>

            <FormField
              label={editingTeacherId ? 'New Password (optional)' : 'Sign-In Password'}
              required={!editingTeacherId}
            >
              <input
                type="text"
                required={!editingTeacherId}
                minLength={editingTeacherId ? undefined : 6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={editingTeacherId ? 'Leave blank to keep existing' : 'Min 6 characters'}
                className={`${inputBaseClass} font-mono`}
              />
            </FormField>
          </div>

          <FormField label="Academic Designation" required>
            <input
              type="text"
              required
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className={inputBaseClass}
              placeholder="e.g. Associate Professor & Lab In-Charge"
            />
          </FormField>
        </form>
      </Modal>

      {/* Faculty Report Permissions & Cohort Assignment Modal */}
      <Modal
        open={Boolean(permModalTeacher)}
        onClose={() => setPermModalTeacher(null)}
        title="Report Access & Cohort Permissions"
        subtitle={permModalTeacher ? `${permModalTeacher.name} (${permModalTeacher.employeeCode})` : ''}
        size="md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setPermModalTeacher(null)}
              className="h-9 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="teacher-perm-form"
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              Save Permissions
            </button>
          </>
        }
      >
        <form id="teacher-perm-form" onSubmit={handleSavePermissions} className="space-y-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <div className="font-bold text-slate-900">Daily Lab Activity Report Access</div>
              <div className="text-[11px] text-slate-600">
                Controls whether this faculty member can view and export daily student reports for assigned cohorts.
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPermCanAccessReports((v) => !v)}
              className={`h-8 px-3 rounded-lg font-semibold border shrink-0 transition-colors ${
                permCanAccessReports
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-rose-50 text-rose-700 border-rose-200'
              }`}
            >
              {permCanAccessReports ? 'Enabled' : 'Restricted'}
            </button>
          </div>

          <div className="space-y-2">
            <label className="font-semibold text-slate-700 block">
              Authorized Subjects &amp; Batches ({permBatches.length})
            </label>
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {permBatches.length === 0 ? (
                <p className="text-slate-500 py-3 text-center border border-dashed border-slate-200 rounded-xl">
                  No assigned subjects or batches yet.
                </p>
              ) : (
                permBatches.map((item, idx) => {
                  const sub = subjects.find((s) => s.id === item.subjectId);
                  return (
                    <div
                      key={`${item.semester}-${item.batch}-${item.subjectId}-${idx}`}
                      className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-200"
                    >
                      <span>
                        <strong className="text-slate-900">
                          Semester {item.semester} · {item.batch}
                        </strong>{' '}
                        <span className="font-mono text-blue-700">
                          ({sub?.code || item.subjectId})
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPermBatches((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-slate-400 hover:text-rose-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="grid grid-cols-12 gap-2 pt-2 border-t border-slate-100">
              <select
                value={addSem}
                onChange={(e) => setAddSem(Number(e.target.value))}
                className={`col-span-3 ${selectBaseClass} font-mono`}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Sem {s}
                  </option>
                ))}
              </select>
              <select
                value={addBatch}
                onChange={(e) => setAddBatch(e.target.value as BatchName)}
                className={`col-span-3 ${selectBaseClass} font-mono`}
              >
                <option value="Batch A">Batch A</option>
                <option value="Batch B">Batch B</option>
                <option value="Batch C">Batch C</option>
              </select>
              <select
                value={addSubjectId}
                onChange={(e) => setAddSubjectId(e.target.value)}
                className={`col-span-4 ${selectBaseClass}`}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} (Sem {s.semesterNumber})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddPermBatch}
                className="col-span-2 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* Complete Teacher Dashboard Inspector Modal */}
      {inspectingTeacher && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-2xl shadow-2xl">
            <TeacherDashboardInspector
              teacher={teachers.find((t) => t.id === inspectingTeacher.id) || inspectingTeacher}
              onClose={() => setInspectingTeacher(null)}
              onManagePermissions={(t) => {
                setInspectingTeacher(null);
                handleOpenPermissions(t);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
