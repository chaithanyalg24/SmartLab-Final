import React, { useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { BatchName, ScheduleSlot } from '../../types';
import { COLLEGE_CONFIG } from '../../constants/college';
import {
  Card,
  CardContent,
  FormField,
  Modal,
  PageHeader,
  StatusBadge,
  inputBaseClass,
  selectBaseClass,
} from '../ui';
import { CalendarDays, Plus, Trash2 } from 'lucide-react';

export const LabScheduleManagement: React.FC = () => {
  const {
    schedules,
    addScheduleSlot,
    deleteScheduleSlot,
    currentRole,
    subjects,
    users,
  } = useApp();
  const { toast, confirm } = useToast();

  const [selectedDay, setSelectedDay] = useState<string>('All');
  const [showAddModal, setShowAddModal] = useState(false);

  const teachers = useMemo(() => users.filter((u) => u.role === 'teacher'), [users]);
  const [day, setDay] = useState('Monday');
  const [timeSlot, setTimeSlot] = useState('09:00 - 12:00');
  const [semesterNumber, setSemesterNumber] = useState(5);
  const [batch, setBatch] = useState<BatchName>('Batch A');
  const [subjectCode, setSubjectCode] = useState(subjects[0]?.code || 'IS504');
  const [teacherName, setTeacherName] = useState(teachers[0]?.name || 'Dr Girish S C');
  const [room, setRoom] = useState('ISE-LAB-01');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const days = ['All', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const filtered = schedules.filter((s) => selectedDay === 'All' || s.day === selectedDay);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSaving(true);
    try {
      const res = await addScheduleSlot({
        day,
        timeSlot: timeSlot.trim(),
        semesterNumber: Number(semesterNumber),
        batch,
        subjectCode: subjectCode.trim().toUpperCase(),
        teacherName: teacherName.trim(),
        room: room.trim(),
      });
      if (!res.success) {
        setFormError(res.message || 'Failed to add timetable slot.');
        return;
      }
      setShowAddModal(false);
      toast.success(`Added ${day} ${timeSlot.trim()} (${subjectCode.trim().toUpperCase()}) slot.`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSlot = async (slot: ScheduleSlot) => {
    const ok = await confirm({
      title: 'Delete Timetable Slot',
      message: `Remove ${slot.day} ${slot.timeSlot} (${slot.subjectCode} · Sem ${slot.semesterNumber} ${slot.batch}) from the master timetable?`,
      confirmLabel: 'Delete Slot',
      tone: 'danger',
    });
    if (!ok) return;
    await deleteScheduleSlot(slot.id);
    toast.success(`Deleted ${slot.day} ${slot.timeSlot} schedule slot.`);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1440px] mx-auto space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'Platform Administration' }, { label: 'Lab Schedules' }]}
        title="Master Laboratory Timetable & Schedules"
        description={`${COLLEGE_CONFIG.name} · Weekly batch-wise laboratory timetable allocating Semesters, Batches A/B/C, and room terminals.`}
        actions={
          currentRole === 'admin' ? (
            <button
              type="button"
              onClick={() => {
                setFormError(null);
                setShowAddModal(true);
              }}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Timetable Slot</span>
            </button>
          ) : undefined
        }
      />

      {/* Day Filter Strip */}
      <div className="flex flex-wrap items-center gap-2">
        {days.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setSelectedDay(d)}
            className={`h-8 px-3 text-xs font-semibold rounded-xl transition-colors ${
              selectedDay === d
                ? 'bg-[#0B1528] text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Timetable Cards */}
      {filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <CalendarDays className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">No timetable slots for {selectedDay}</p>
            <p className="text-xs text-slate-500">
              Select another day or add a new laboratory slot.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((slot) => (
            <Card key={slot.id} className="hover:border-blue-300 transition-colors">
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-2">
                  <span className="text-xs font-bold text-slate-900 font-mono">{slot.day}</span>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status="info" label={slot.timeSlot} />
                    {currentRole === 'admin' && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteSlot(slot)}
                        className="h-7 w-7 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 inline-flex items-center justify-center transition-colors"
                        title="Delete schedule slot"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-blue-700">{slot.subjectCode}</span>
                    <span aria-hidden="true" className="text-slate-400">
                      ·
                    </span>
                    <span className="text-xs font-bold text-slate-800">
                      Semester {slot.semesterNumber} ({slot.batch})
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">Terminal Facility: {slot.room}</p>
                </div>

                <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-mono">
                  <span>Faculty: {slot.teacherName}</span>
                  <StatusBadge status="success" label="Scheduled" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add Timetable Slot Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Add Laboratory Timetable Slot"
        subtitle="Allocate a weekly lab session slot for a semester and batch."
        size="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="h-9 px-4 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-schedule-slot-form"
              disabled={isSaving}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : 'Save Schedule Slot'}
            </button>
          </>
        }
      >
        <form id="add-schedule-slot-form" onSubmit={handleAddSlot} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-medium">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Day" required>
              <select
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className={selectBaseClass}
              >
                {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Time Slot" required>
              <input
                type="text"
                required
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value)}
                placeholder="09:00 - 12:00"
                className={`${inputBaseClass} font-mono`}
              />
            </FormField>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <FormField label="Semester" required>
              <select
                value={semesterNumber}
                onChange={(e) => setSemesterNumber(Number(e.target.value))}
                className={`${selectBaseClass} font-mono`}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                  <option key={s} value={s}>
                    Sem {s}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Batch" required>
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

            <FormField label="Subject" required>
              <select
                value={subjectCode}
                onChange={(e) => setSubjectCode(e.target.value)}
                className={`${selectBaseClass} font-mono`}
              >
                {subjects.map((sub) => (
                  <option key={sub.id} value={sub.code}>
                    {sub.code}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Assigned Faculty" required>
              <select
                value={teacherName}
                onChange={(e) => setTeacherName(e.target.value)}
                className={selectBaseClass}
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.name}>
                    {t.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Lab Room" required>
              <input
                type="text"
                required
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                placeholder="ISE-LAB-01"
                className={`${inputBaseClass} font-mono`}
              />
            </FormField>
          </div>
        </form>
      </Modal>
    </div>
  );
};
