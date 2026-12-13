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
import { Edit2, GraduationCap, Layers, Plus, Trash2, Users } from 'lucide-react';

export const StudentManagement: React.FC = () => {
  const { users, addStudent, updateStudent, deleteStudent } = useApp();
  const { toast, confirm } = useToast();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSemesterFilter, setSelectedSemesterFilter] = useState<string>('all');
  const [selectedBatchFilter, setSelectedBatchFilter] = useState<string>('all');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form inputs
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [usn, setUsn] = useState('');
  const [semester, setSemester] = useState<number>(5);
  const [batch, setBatch] = useState<BatchName>('Batch A');
  const [department, setDepartment] = useState('Information Science & Engineering');

  const students = useMemo(() => users.filter((u) => u.role === 'student'), [users]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => {
        const matchesSearch =
          !q ||
          s.name.toLowerCase().includes(q) ||
          (s.usn && s.usn.toLowerCase().includes(q)) ||
          s.email.toLowerCase().includes(q);
        const matchesSem =
          selectedSemesterFilter === 'all' ||
          (s.semester || s.currentSemester) === Number(selectedSemesterFilter);
        const matchesBatch = selectedBatchFilter === 'all' || s.batch === selectedBatchFilter;
        return matchesSearch && matchesSem && matchesBatch;
      })
      .sort((a, b) => (a.usn || a.name).localeCompare(b.usn || b.name));
  }, [students, searchQuery, selectedSemesterFilter, selectedBatchFilter]);

  const handleOpenAdd = () => {
    setEditingStudentId(null);
    setFormError(null);
    setFullName('');
    setEmail('');
    setUsn('');
    setSemester(5);
    setBatch('Batch A');
    setDepartment('Information Science & Engineering');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (student: User) => {
    setEditingStudentId(student.id);
    setFormError(null);
    setFullName(student.name);
    setEmail(student.email);
    setUsn(student.usn || '');
    setSemester(student.semester || student.currentSemester || 5);
    setBatch(student.batch || 'Batch A');
    setDepartment(student.department);
    setIsModalOpen(true);
  };

  const handleDeleteStudent = async (st: User) => {
    const ok = await confirm({
      title: 'Remove Student Account',
      message: `Are you sure you want to remove ${st.name} (${st.usn || st.email}) from SmartLab? This removes their student sign-in account.`,
      confirmLabel: 'Remove Student',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteStudent(st.id);
    toast.success(`Removed student ${st.name} (${st.usn || st.email}).`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!fullName.trim() || !usn.trim() || !email.trim()) {
      setFormError('Full name, university USN, and email address are required.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingStudentId) {
        await updateStudent(editingStudentId, {
          name: fullName.trim(),
          email: email.trim(),
          usn: usn.trim().toUpperCase(),
          semester,
          batch,
          department,
        });
        setIsModalOpen(false);
        toast.success(`Updated ${fullName.trim()} (${usn.trim().toUpperCase()}).`);
      } else {
        const res = await addStudent({
          name: fullName.trim(),
          email: email.trim(),
          usn: usn.trim().toUpperCase(),
          semester,
          batch,
          department,
        });
        if (res.success) {
          setIsModalOpen(false);
          toast.success(
            `${fullName.trim()} (${usn.trim().toUpperCase()}) enrolled (default password: smartlab2026).`
          );
        } else {
          setFormError(res.errorMessage || res.message || `Failed to enroll ${fullName.trim()}.`);
        }
      }
    } finally {
      setIsSaving(false);
    }
  };

  const columns: DataTableColumn<User>[] = [
    {
      key: 'name',
      header: 'Student',
      render: (st) => (
        <div>
          <div className="font-semibold text-slate-900">{st.name}</div>
          <div className="text-[11px] text-slate-500">{st.email}</div>
        </div>
      ),
    },
    {
      key: 'usn',
      header: 'USN',
      render: (st) => (
        <span className="font-mono font-bold text-blue-700">{st.usn || st.id}</span>
      ),
    },
    {
      key: 'semester',
      header: 'Semester',
      align: 'center',
      render: (st) => (
        <span className="font-mono text-slate-700 tabular-nums">
          Sem {st.semester || st.currentSemester || 5}
        </span>
      ),
    },
    {
      key: 'batch',
      header: 'Batch',
      align: 'center',
      render: (st) => <StatusBadge status="info" label={st.batch || 'Batch A'} />,
    },
    {
      key: 'department',
      header: 'Department',
      render: (st) => <span className="text-slate-600">{st.department}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      align: 'right',
      render: (st) => (
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleOpenEdit(st)}
            className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 inline-flex items-center justify-center transition-colors"
            title="Edit student profile"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => void handleDeleteStudent(st)}
            className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 inline-flex items-center justify-center transition-colors"
            title="Delete student"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Platform Administration' }, { label: 'Student Management' }]}
        title="Student Account Management"
        description="Enroll students, assign mandatory semesters, and allocate laboratory batches."
        actions={
          <button
            type="button"
            onClick={handleOpenAdd}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Enroll New Student</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Enrolled Students"
          value={students.length}
          subtext="Active student accounts"
          icon={<GraduationCap className="w-4 h-4" />}
          tone="blue"
        />
        <StatCard
          label="Filtered Matches"
          value={filtered.length}
          subtext="Matching current filters"
          icon={<Users className="w-4 h-4" />}
          tone="cyan"
        />
        <StatCard
          label="Semesters Covered"
          value={new Set(students.map((s) => s.semester || s.currentSemester || 5)).size}
          subtext="Across Batches A, B & C"
          icon={<Layers className="w-4 h-4" />}
          tone="purple"
        />
      </div>

      <DataTable
        data={filtered}
        columns={columns}
        rowKey={(st) => st.id}
        searchable
        searchPlaceholder="Search student by name, USN, or email..."
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        pageSize={12}
        emptyTitle="No students match your filters"
        emptyDescription="Clear your search query or enroll a new student account."
        filterControls={
          <>
            <select
              value={selectedSemesterFilter}
              onChange={(e) => setSelectedSemesterFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500"
            >
              <option value="all">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={String(s)}>
                  Semester {s}
                </option>
              ))}
            </select>
            <select
              value={selectedBatchFilter}
              onChange={(e) => setSelectedBatchFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:outline-hidden focus:border-blue-500"
            >
              <option value="all">All Batches</option>
              <option value="Batch A">Batch A</option>
              <option value="Batch B">Batch B</option>
              <option value="Batch C">Batch C</option>
            </select>
          </>
        }
      />

      <Modal
        open={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingStudentId ? 'Edit Student Profile' : 'Enroll New Student'}
        subtitle="Student details synchronize across all lab cohorts, attendance sheets, and evaluation records."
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
              form="student-account-form"
              disabled={isSaving}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : editingStudentId ? 'Save Changes' : 'Enroll Student'}
            </button>
          </>
        }
      >
        <form id="student-account-form" onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {formError}
            </div>
          )}

          <FormField label="Full Legal Name" required>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className={inputBaseClass}
              placeholder="e.g. Priya Patel"
            />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="University USN" required>
              <input
                type="text"
                required
                value={usn}
                onChange={(e) => setUsn(e.target.value)}
                className={`${inputBaseClass} font-mono uppercase`}
                placeholder="4GW23IS001"
              />
            </FormField>

            <FormField label="Email Address" required>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputBaseClass}
                placeholder="student@gmail.com"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Assigned Semester" required>
              <select
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className={`${selectBaseClass} font-mono`}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Semester {s}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Assigned Batch" required>
              <select
                value={batch}
                onChange={(e) => setBatch(e.target.value as BatchName)}
                className={`${selectBaseClass} font-mono`}
              >
                <option value="Batch A">Batch A</option>
                <option value="Batch B">Batch B</option>
                <option value="Batch C">Batch C</option>
              </select>
            </FormField>
          </div>

          <FormField label="Department" required>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className={selectBaseClass}
            >
              <option value="Computer Science & Engineering">Computer Science &amp; Engineering</option>
              <option value="Information Science & Engineering">Information Science &amp; Engineering</option>
              <option value="Artificial Intelligence & Data Science">AI &amp; Data Science</option>
            </select>
          </FormField>
        </form>
      </Modal>
    </div>
  );
};
