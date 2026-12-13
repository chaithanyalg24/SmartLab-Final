import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { COLLEGE_CONFIG } from '../../constants/college';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  RotateCcw,
  User as UserIcon,
} from 'lucide-react';
import { isNotificationForTeacher } from '../../utils/facultyScope';

interface NavbarProps {
  onToggleMobileSidebar?: () => void;
}

const TAB_META: Record<string, { group: string; title: string }> = {
  dashboard: { group: 'Workspace', title: 'Overview' },
  profile: { group: 'Account', title: 'My Profile' },
  subjects: { group: 'Workspace', title: 'My Subjects' },
  editor: { group: 'Workspace', title: 'Coding Workspace' },
  my_lab: { group: 'Workspace', title: 'Lab Sessions' },
  attendance: { group: 'Academics', title: 'Attendance' },
  assignments: { group: 'Academics', title: 'Assignments' },
  quizzes: { group: 'Academics', title: 'Quizzes' },
  marks: { group: 'Academics', title: 'My Marks & Evaluation' },
  lab_history: { group: 'Academics', title: 'Activity History' },
  notifications: { group: 'Account', title: 'Notifications' },
  support: { group: 'Account', title: 'Help & Support' },
  // Teacher
  student_monitoring: { group: 'Control & Monitoring', title: 'Student Monitoring' },
  lab_sessions: { group: 'Control & Monitoring', title: 'Live Lab Sessions' },
  lab_management: { group: 'Control & Monitoring', title: 'Live Lab Sessions' },
  my_batches: { group: 'Control & Monitoring', title: 'Student Performance' },
  student_detail: { group: 'Student Performance', title: 'Student Detail View' },
  marks_evaluation: { group: 'Evaluation', title: 'Marks Evaluation' },
  viva_evaluation: { group: 'Evaluation', title: 'Viva Evaluation' },
  faculty_attendance: { group: 'Evaluation', title: 'Attendance Management' },
  lab_assignments: { group: 'Evaluation', title: 'Assignments & Programs' },
  academic_integrity: { group: 'Reports & Policy', title: 'Academic Integrity' },
  scheme_management: { group: 'Reports & Policy', title: 'Evaluation Schemes' },
  faculty_lab_history: { group: 'Reports & Policy', title: 'Student Lab History' },
  teacher_reports: { group: 'Reports & Policy', title: 'Reports' },
  daily_activity_report: { group: 'Reports & Policy', title: 'Daily Lab Activity Report' },
  faculty_notifications: { group: 'Account', title: 'Notifications' },
  // Admin
  admin_students: { group: 'Administration', title: 'Student Management' },
  admin_teachers: { group: 'Administration', title: 'Faculty Management' },
  admin_semesters: { group: 'Administration', title: 'Semesters & Batches' },
  admin_curriculum: { group: 'Administration', title: 'Subjects & Experiments' },
  admin_schedules: { group: 'Administration', title: 'Lab Schedules' },
};

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileSidebar }) => {
  const {
    currentUser,
    currentRole,
    activeNavTab,
    logout,
    resetAllData,
    clipboardEvents,
    studentNotifications,
    facultyNotifications,
    setActiveNavTab,
    markStudentNotificationAsRead,
    markFacultyNotificationAsRead,
  } = useApp();
  const { confirm, toast } = useToast();

  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const scopedFacultyNotifications =
    currentRole === 'teacher'
      ? facultyNotifications.filter((n) => isNotificationForTeacher(n, currentUser))
      : facultyNotifications;

  const studentUnread = studentNotifications.filter((n) => !n.isRead).length;
  const facultyUnread = scopedFacultyNotifications.filter((n) => !n.isRead).length;
  const unreadCount =
    currentRole === 'student'
      ? studentUnread
      : currentRole === 'teacher'
      ? facultyUnread
      : clipboardEvents.length;

  const tabInfo = TAB_META[activeNavTab] || { group: 'Workspace', title: 'Overview' };
  const roleWorkspaceLabel =
    currentRole === 'admin'
      ? 'Admin Console'
      : currentRole === 'teacher'
      ? 'Faculty Portal'
      : 'Student Portal';

  const handleSyncOrReset = async () => {
    if (currentRole === 'admin') {
      const ok = await confirm({
        title: 'Reset Demo Database',
        message: `Reset SmartLab SQLite database to the initial ${COLLEGE_CONFIG.shortAcronym} academic demo state? Unsaved test edits will be cleared.`,
        confirmLabel: 'Reset Database',
        tone: 'danger',
      });
      if (!ok) return;
      setIsSyncing(true);
      await resetAllData();
      setIsSyncing(false);
      toast.success('Database restored to initial academic state.');
    } else {
      setIsSyncing(true);
      await resetAllData();
      setIsSyncing(false);
      toast.info('Synced latest workspace data.');
    }
  };

  return (
    <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 px-4 lg:px-6 flex items-center justify-between gap-4 select-none sticky top-0 z-30 no-print">
      {/* Left: Mobile Trigger & Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        {onToggleMobileSidebar && (
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="md:hidden p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700"
            aria-label="Open navigation menu"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 min-w-0">
            <button
              type="button"
              onClick={() => setActiveNavTab('dashboard')}
              className="hover:text-blue-600 transition-colors shrink-0 font-semibold text-[#0B1528]"
            >
              {roleWorkspaceLabel}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0 hidden sm:inline" />
            <span className="hidden sm:inline truncate text-slate-500">{tabInfo.group}</span>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span className="font-semibold text-blue-700 truncate">{tabInfo.title}</span>
          </div>
          <div className="text-[11px] text-slate-500 truncate hidden sm:block">
            {currentRole === 'admin'
              ? `${COLLEGE_CONFIG.name} · Academic Control`
              : currentRole === 'teacher'
              ? `${currentUser?.labRoom || 'ISE-LAB-01'} · ${COLLEGE_CONFIG.department}`
              : `${currentUser?.usn || ''} · Semester ${currentUser?.semester || 5} (${currentUser?.batch || 'Batch A'})`}
          </div>
        </div>
      </div>

      {/* Right: Actions, Notifications & Profile */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => void handleSyncOrReset()}
          disabled={isSyncing}
          className="h-9 px-3 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
          title={
            currentRole === 'admin'
              ? `Reset demo ${COLLEGE_CONFIG.shortAcronym} database`
              : 'Sync latest data from server'
          }
        >
          <RotateCcw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span className="hidden lg:inline">
            {currentRole === 'admin' ? 'Reset Demo DB' : 'Sync'}
          </span>
        </button>

        {/* Notifications Popover */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowNotifications((prev) => !prev);
              setShowUserDropdown(false);
            }}
            className="w-9 h-9 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-[#0B1528] transition-colors relative flex items-center justify-center"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-[10px] font-bold text-white flex items-center justify-center ring-2 ring-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div
              className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl p-3.5 z-50 text-xs"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">Notifications</span>
                  {unreadCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-blue-50 text-blue-700 border border-blue-200 tabular-nums">
                      {unreadCount} unread
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowNotifications(false);
                    if (currentRole === 'student') setActiveNavTab('notifications');
                    if (currentRole === 'teacher') setActiveNavTab('faculty_notifications');
                    if (currentRole === 'admin') setActiveNavTab('daily_activity_report');
                  }}
                  className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold hover:underline"
                >
                  Open Centre
                </button>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {currentRole === 'student' && (
                  <>
                    {studentNotifications.length === 0 ? (
                      <p className="text-slate-500 text-center py-6">No notifications yet.</p>
                    ) : (
                      studentNotifications.slice(0, 4).map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => {
                            void markStudentNotificationAsRead(notif.id);
                            setShowNotifications(false);
                            setActiveNavTab('notifications');
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                            notif.category === 'integrity'
                              ? 'bg-rose-50 border-rose-200'
                              : !notif.isRead
                              ? 'bg-blue-50/70 border-blue-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="text-[10px] font-mono uppercase font-semibold text-blue-700">
                              {notif.category}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {notif.timestamp}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-900 text-[11px] leading-tight">
                            {notif.title}
                          </p>
                          <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                            {notif.description}
                          </p>
                        </button>
                      ))
                    )}
                  </>
                )}

                {currentRole === 'teacher' && (
                  <>
                    {scopedFacultyNotifications.length === 0 ? (
                      <p className="text-slate-500 text-center py-6">
                        No active alerts for your cohorts.
                      </p>
                    ) : (
                      scopedFacultyNotifications.slice(0, 4).map((notif) => (
                        <button
                          key={notif.id}
                          type="button"
                          onClick={() => {
                            void markFacultyNotificationAsRead(notif.id);
                            setShowNotifications(false);
                            setActiveNavTab(
                              notif.category === 'integrity'
                                ? 'academic_integrity'
                                : 'faculty_notifications'
                            );
                          }}
                          className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                            notif.category === 'integrity'
                              ? 'bg-rose-50 border-rose-200'
                              : !notif.isRead
                              ? 'bg-blue-50/70 border-blue-200'
                              : 'bg-slate-50 border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 mb-0.5">
                            <span className="text-[10px] font-mono uppercase font-semibold text-blue-700">
                              {notif.category}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {notif.timestamp}
                            </span>
                          </div>
                          <p className="font-semibold text-slate-900 text-[11px] leading-tight">
                            {notif.title}
                          </p>
                          <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                            {notif.description}
                          </p>
                        </button>
                      ))
                    )}
                  </>
                )}

                {currentRole === 'admin' && (
                  <>
                    {clipboardEvents.length === 0 ? (
                      <p className="text-slate-500 text-center py-6">No active security alerts.</p>
                    ) : (
                      clipboardEvents.slice(0, 4).map((evt) => (
                        <div
                          key={evt.id}
                          className="p-2.5 rounded-xl bg-slate-50 border border-rose-200 space-y-1"
                        >
                          <div className="flex items-center justify-between font-semibold text-[11px] text-rose-700">
                            <span>
                              {evt.studentName} ({evt.usn})
                            </span>
                            <span className="text-[10px] font-mono text-slate-500">
                              {new Date(evt.timestamp).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-700">{evt.details}</p>
                        </div>
                      ))
                    )}
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setShowUserDropdown((prev) => !prev);
              setShowNotifications(false);
            }}
            className="h-9 flex items-center gap-2 pl-1.5 pr-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-blue-300 transition-colors text-left"
          >
            {currentUser?.avatar ? (
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-6 h-6 rounded-full object-cover border border-blue-200"
              />
            ) : (
              <div className="w-6 h-6 rounded-full bg-[#0B1528] flex items-center justify-center text-[11px] font-bold text-white">
                {currentUser?.name?.charAt(0) || 'U'}
              </div>
            )}
            <div className="hidden md:flex flex-col text-xs leading-tight">
              <span className="font-semibold text-slate-800 max-w-[140px] truncate">
                {currentUser?.name}
              </span>
              <span className="text-[10px] text-slate-500 font-mono">
                {currentUser?.usn || currentUser?.employeeCode || 'ADMIN'}
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {showUserDropdown && (
            <div
              className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-2xl shadow-xl py-2 z-50 text-xs"
              onClick={() => setShowUserDropdown(false)}
            >
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <p className="font-semibold text-slate-900">{currentUser?.name}</p>
                <p className="text-slate-500 text-[11px] truncate">{currentUser?.email}</p>
                {currentUser?.role === 'student' && (
                  <p className="text-[10px] text-blue-700 font-mono mt-1">
                    Semester {currentUser.semester} · {currentUser.batch}
                  </p>
                )}
                {currentUser?.role === 'teacher' && (
                  <p className="text-[10px] text-blue-700 font-mono mt-1">
                    {currentUser.employeeCode} · {currentUser.labRoom || 'ISE-LAB-01'}
                  </p>
                )}
              </div>

              <div className="pt-1.5 px-1.5 space-y-1">
                {currentRole !== 'admin' && (
                  <button
                    type="button"
                    onClick={() => setActiveNavTab('profile')}
                    className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-slate-700 hover:bg-slate-100 transition-colors font-medium"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-blue-600" />
                    <span>My Profile</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="w-full px-2.5 py-2 rounded-xl text-left flex items-center gap-2 text-rose-600 hover:bg-rose-50 transition-colors font-medium"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
