import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { AuthorizedAbsenceCategory, AuthorizedAbsenceRequest } from '../../types';
import {
  Card,
  CardContent,
  CardHeader,
  FormField,
  PageHeader,
  StatCard,
  StatusBadge,
  inputBaseClass,
  selectBaseClass,
} from '../ui';
import {
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  FlaskConical,
  Paperclip,
  RefreshCw,
  Send,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';

const ABSENCE_CATEGORIES: AuthorizedAbsenceCategory[] = [
  'VTU Activity',
  'VTU Competition',
  'Hackathon',
  'Technical Seminar',
  'Workshop',
  'College Approved Event',
  'Other Academic Activity',
];

const MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'image/gif',
  'application/pdf',
]);

type StatusFilter = 'All' | 'Pending' | 'Approved' | 'Rejected';

function getDisplayStatus(
  status: AuthorizedAbsenceRequest['status']
): { badgeStatus: 'pending' | 'approved' | 'rejected'; label: string } {
  if (status === 'Approved Authorized Absence') {
    return { badgeStatus: 'approved', label: 'Approved' };
  }
  if (status === 'Rejected') {
    return { badgeStatus: 'rejected', label: 'Rejected' };
  }
  return { badgeStatus: 'pending', label: 'Pending' };
}

export const StudentAuthorizedAbsence: React.FC = () => {
  const {
    currentUser,
    experiments,
    subjects,
    users,
    labSessions,
    authorizedAbsenceRequests,
    fetchAuthorizedAbsenceRequests,
    submitAuthorizedAbsenceRequest,
    startLab,
    setActiveNavTab,
  } = useApp();
  const { toast } = useToast();

  const sem = currentUser?.semester || currentUser?.currentSemester || 5;
  const batch = currentUser?.batch || 'Batch A';

  const cohortExperiments = useMemo(() => {
    const semSubjectIds = new Set(
      subjects.filter((s) => s.semesterNumber === sem).map((s) => s.id)
    );
    const matched = experiments.filter((e) => semSubjectIds.has(e.subjectId));
    const list = matched.length > 0 ? matched : experiments;
    return [...list].sort((a, b) => a.experimentNumber - b.experimentNumber);
  }, [experiments, subjects, sem]);

  const cohortFaculty = useMemo(() => {
    return users.find(
      (u) =>
        u.role === 'teacher' &&
        (u.assignedBatches || []).some((ab) => ab.semester === sem && ab.batch === batch)
    );
  }, [users, sem, batch]);

  const [experimentId, setExperimentId] = useState<string>('');
  const [dateOfAbsence, setDateOfAbsence] = useState<string>(
    () => new Date().toISOString().split('T')[0]
  );
  const [category, setCategory] = useState<AuthorizedAbsenceCategory>('VTU Activity');
  const [eventName, setEventName] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [eventDescription, setEventDescription] = useState<string>('');
  const [remarks, setRemarks] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentType, setAttachmentType] = useState<string>('');
  const [attachmentDataUrl, setAttachmentDataUrl] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');

  useEffect(() => {
    if (!experimentId && cohortExperiments.length > 0) {
      setExperimentId(cohortExperiments[0].id);
    }
  }, [cohortExperiments, experimentId]);

  useEffect(() => {
    void fetchAuthorizedAbsenceRequests();
  }, [fetchAuthorizedAbsenceRequests]);

  const myRequests = useMemo(() => {
    if (!currentUser?.id) return [];
    return authorizedAbsenceRequests
      .filter((r) => r.studentId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.requestedAt || 0).getTime() - new Date(a.requestedAt || 0).getTime()
      );
  }, [authorizedAbsenceRequests, currentUser?.id]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of myRequests) {
      if (r.status === 'Pending Approval') pending += 1;
      else if (r.status === 'Approved Authorized Absence') approved += 1;
      else if (r.status === 'Rejected') rejected += 1;
    }
    return {
      total: myRequests.length,
      pending,
      approved,
      rejected,
    };
  }, [myRequests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'Pending') {
      return myRequests.filter((r) => r.status === 'Pending Approval');
    }
    if (statusFilter === 'Approved') {
      return myRequests.filter((r) => r.status === 'Approved Authorized Absence');
    }
    if (statusFilter === 'Rejected') {
      return myRequests.filter((r) => r.status === 'Rejected');
    }
    return myRequests;
  }, [myRequests, statusFilter]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      toast.error('Please upload a PNG, JPG, WEBP, GIF, or PDF file.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_ATTACHMENT_BYTES) {
      toast.error('Supporting document must be under 3 MB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        toast.error('Unable to read the selected file.');
        return;
      }
      setAttachmentName(file.name);
      setAttachmentType(file.type);
      setAttachmentDataUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const clearAttachment = () => {
    setAttachmentName('');
    setAttachmentType('');
    setAttachmentDataUrl('');
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    const res = await fetchAuthorizedAbsenceRequests();
    setIsRefreshing(false);
    if (!res.ok) {
      toast.error(res.error || 'Could not refresh absence requests.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!experimentId) {
      toast.error('Please select the missed or upcoming lab experiment.');
      return;
    }
    if (!dateOfAbsence) {
      toast.error('Please select the absence date.');
      return;
    }
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      toast.error('Please enter the reason for absence.');
      return;
    }
    const trimmedEvent = eventName.trim() || trimmedReason;
    const trimmedDescription = eventDescription.trim() || trimmedReason;

    setIsSubmitting(true);
    const res = await submitAuthorizedAbsenceRequest({
      experimentId,
      dateOfAbsence,
      category,
      reason: trimmedReason,
      eventName: trimmedEvent,
      eventDescription: trimmedDescription,
      attachmentName: attachmentName || undefined,
      attachmentType: attachmentType || undefined,
      attachmentDataUrl: attachmentDataUrl || undefined,
      remarks: remarks.trim() || undefined,
    });
    setIsSubmitting(false);

    if (!res.success) {
      toast.error(res.message || 'Failed to submit authorized absence request.');
      return;
    }

    toast.success(
      res.message || 'Authorized absence request submitted for faculty review.'
    );
    setEventName('');
    setReason('');
    setEventDescription('');
    setRemarks('');
    clearAttachment();
  };

  return (
    <div className="p-5 lg:p-7 max-w-7xl mx-auto space-y-6">
      <PageHeader
        title="Authorized Absence Request"
        description="Submit pre-approved academic or official absence requests and track faculty decisions in real time."
        breadcrumbs={[
          { label: 'Student Portal' },
          { label: 'Academics & Marks' },
          { label: 'Authorized Absence' },
        ]}
        actions={
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            className="h-9 px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-blue-600 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>{isRefreshing ? 'Refreshing...' : 'Refresh Status'}</span>
          </button>
        }
      />

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Requests"
          value={counts.total}
          subtext="Submitted by you"
          icon={<FileCheck2 className="w-4 h-4" />}
          tone="blue"
          onClick={() => setStatusFilter('All')}
        />
        <StatCard
          label="Pending Review"
          value={counts.pending}
          subtext="Awaiting faculty action"
          icon={<Clock className="w-4 h-4" />}
          tone="amber"
          onClick={() => setStatusFilter('Pending')}
        />
        <StatCard
          label="Approved"
          value={counts.approved}
          subtext="Authorized absence granted"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="emerald"
          onClick={() => setStatusFilter('Approved')}
        />
        <StatCard
          label="Rejected"
          value={counts.rejected}
          subtext="Marked as regular absent"
          icon={<XCircle className="w-4 h-4" />}
          tone="rose"
          onClick={() => setStatusFilter('Rejected')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Submit Authorized Absence Form */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="New Absence Request"
            description="Student identity and cohort details are fetched automatically from your login."
            icon={<Send className="w-4 h-4" />}
          />
          <CardContent>
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              {/* Auto-fetched Student Details */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wide inline-flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                    Student Details
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">
                    ID: {currentUser?.id || '—'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Name</span>
                    <span className="font-semibold text-slate-900 truncate block">
                      {currentUser?.name || 'Student'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">USN</span>
                    <span className="font-mono font-semibold text-blue-700">
                      {currentUser?.usn || '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Semester &amp; Batch</span>
                    <span className="font-mono text-slate-800">
                      Sem {sem} · {batch}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Faculty Reviewer</span>
                    <span className="text-slate-800 truncate block">
                      {cohortFaculty?.name || 'Batch Faculty'}
                    </span>
                  </div>
                </div>
              </div>

              <FormField label="Lab Experiment" required>
                <select
                  value={experimentId}
                  onChange={(e) => setExperimentId(e.target.value)}
                  className={selectBaseClass}
                  required
                >
                  {cohortExperiments.length === 0 ? (
                    <option value="">No experiments available</option>
                  ) : (
                    cohortExperiments.map((exp) => (
                      <option key={exp.id} value={exp.id}>
                        Exp #{exp.experimentNumber} · {exp.subjectCode} — {exp.title}
                      </option>
                    ))
                  )}
                </select>
              </FormField>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Absence Date" required>
                  <input
                    type="date"
                    value={dateOfAbsence}
                    onChange={(e) => setDateOfAbsence(e.target.value)}
                    className={`${inputBaseClass} font-mono`}
                    required
                  />
                </FormField>

                <FormField label="Absence Category" required>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as AuthorizedAbsenceCategory)
                    }
                    className={selectBaseClass}
                    required
                  >
                    {ABSENCE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <FormField
                label="Reason for Absence"
                required
                hint="Concise summary shown in faculty approval queue."
              >
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Participating in VTU Inter-Collegiate Hackathon"
                  maxLength={180}
                  className={inputBaseClass}
                  required
                />
              </FormField>

              <FormField
                label="Event / Activity Name"
                hint="Optional if same as reason."
              >
                <input
                  type="text"
                  value={eventName}
                  onChange={(e) => setEventName(e.target.value)}
                  placeholder="e.g. Smart India Hackathon Regional Round"
                  maxLength={140}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                label="Description / Additional Information"
                required
              >
                <textarea
                  rows={3}
                  value={eventDescription}
                  onChange={(e) => setEventDescription(e.target.value)}
                  placeholder="Include event dates, venue/organizer, or supporting context for your faculty mentor..."
                  maxLength={1000}
                  className="w-full p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors resize-y"
                  required
                />
              </FormField>

              <FormField label="Additional Notes (Optional)">
                <input
                  type="text"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Preferred make-up window or extra remarks"
                  maxLength={240}
                  className={inputBaseClass}
                />
              </FormField>

              <FormField
                label="Supporting Document (Optional)"
                hint="Circular, permission letter, or event pass (PNG/JPG/PDF under 3 MB)."
              >
                {attachmentName ? (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-blue-50 border border-blue-200 text-xs">
                    <span className="inline-flex items-center gap-1.5 text-blue-800 font-medium truncate">
                      <Paperclip className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{attachmentName}</span>
                    </span>
                    <button
                      type="button"
                      onClick={clearAttachment}
                      className="text-blue-700 hover:text-rose-600 p-0.5 shrink-0"
                      aria-label="Remove attachment"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept=".pdf,image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-slate-200 file:text-xs file:font-semibold file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100 cursor-pointer"
                  />
                )}
              </FormField>

              <button
                type="submit"
                disabled={isSubmitting || cohortExperiments.length === 0}
                className="w-full h-10 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {isSubmitting
                    ? 'Submitting Request...'
                    : 'Submit Authorized Absence Request'}
                </span>
              </button>
            </form>
          </CardContent>
        </Card>

        {/* Submitted Requests History */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="My Absence Requests"
            description="Only requests submitted by your account are shown here. Faculty decisions sync automatically."
            icon={<FileText className="w-4 h-4" />}
            actions={
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Pending', 'Approved', 'Rejected'] as StatusFilter[]).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                      statusFilter === tab
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            }
          />
          <CardContent className="space-y-3">
            {filteredRequests.length === 0 ? (
              <div className="py-12 px-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-center space-y-2">
                <FileCheck2 className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-xs font-semibold text-slate-700">
                  {statusFilter === 'All'
                    ? 'No absence requests submitted yet'
                    : `No ${statusFilter.toLowerCase()} absence requests`}
                </p>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  Use the form on the left to submit an authorized absence request to your lab faculty.
                </p>
              </div>
            ) : (
              filteredRequests.map((req) => {
                const statusInfo = getDisplayStatus(req.status);
                const linkedMakeupSession = req.makeupLabSessionId
                  ? labSessions.find((ls) => ls.id === req.makeupLabSessionId)
                  : undefined;

                return (
                  <div
                    key={req.id}
                    className="p-4 rounded-xl border border-slate-200 bg-white space-y-3 shadow-2xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-bold text-blue-700 px-2 py-0.5 rounded bg-blue-50 border border-blue-200">
                            {req.subjectCode} · Exp #{req.experimentNumber}
                          </span>
                          <span className="text-xs font-semibold text-slate-700">
                            {req.category}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400">
                            #{req.id}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {req.experimentTitle}
                        </h3>
                      </div>

                      <StatusBadge
                        status={statusInfo.badgeStatus}
                        label={statusInfo.label}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 rounded-lg p-3 border border-slate-100">
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Absence Date: <strong className="text-slate-900">{req.dateOfAbsence}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[11px]">
                        <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>
                          Requested:{' '}
                          <strong className="text-slate-800">
                            {new Date(req.requestedAt).toLocaleDateString()}
                          </strong>
                        </span>
                      </div>
                      <div className="sm:col-span-2 text-xs text-slate-800">
                        <strong>Reason:</strong> {req.reason}
                        {req.eventName && req.eventName !== req.reason ? (
                          <span className="text-slate-500"> ({req.eventName})</span>
                        ) : null}
                      </div>
                      {req.eventDescription && req.eventDescription !== req.reason && (
                        <div className="sm:col-span-2 text-xs text-slate-600">
                          <strong>Details:</strong> {req.eventDescription}
                        </div>
                      )}
                      {req.remarks && (
                        <div className="sm:col-span-2 text-[11px] text-slate-500 italic">
                          Student Notes: {req.remarks}
                        </div>
                      )}
                      {req.attachmentName && (
                        <div className="sm:col-span-2 text-[11px] text-blue-700 inline-flex items-center gap-1 font-medium">
                          <Paperclip className="w-3 h-3" />
                          <span>Attachment: {req.attachmentName}</span>
                        </div>
                      )}
                    </div>

                    {/* Faculty Review Status Footer */}
                    <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                      {req.status === 'Pending Approval' ? (
                        <span className="text-amber-700 font-medium">
                          Assigned to {req.facultyName || cohortFaculty?.name || 'Faculty'} · Awaiting review
                        </span>
                      ) : (
                        <div className="space-y-0.5 text-slate-600">
                          <div>
                            Reviewed by{' '}
                            <strong className="text-slate-900">
                              {req.reviewedBy || req.facultyName || 'Faculty'}
                            </strong>
                            {req.reviewedAt ? (
                              <span className="font-mono text-slate-400 ml-1.5">
                                ({new Date(req.reviewedAt).toLocaleDateString()})
                              </span>
                            ) : null}
                          </div>
                          {req.facultyRemarks && (
                            <p className="text-slate-700">
                              <strong>Faculty Remarks:</strong> {req.facultyRemarks}
                            </p>
                          )}
                          {(req.approvedDeadline || req.makeupScheduledDate) && (
                            <p className="font-mono text-emerald-700">
                              {req.makeupScheduledDate
                                ? `Make-up Date: ${req.makeupScheduledDate}`
                                : ''}
                              {req.makeupScheduledDate && req.approvedDeadline ? ' · ' : ''}
                              {req.approvedDeadline
                                ? `Completion Deadline: ${req.approvedDeadline}`
                                : ''}
                            </p>
                          )}
                        </div>
                      )}

                      {linkedMakeupSession && linkedMakeupSession.status === 'ongoing' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await startLab(linkedMakeupSession.id);
                            setActiveNavTab('editor');
                          }}
                          className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0"
                        >
                          <FlaskConical className="w-3.5 h-3.5" />
                          <span>Join Make-up Lab</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
