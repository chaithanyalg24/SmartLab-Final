import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { COLLEGE_CONFIG } from '../../constants/college';
import {
  Activity,
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Code2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  History,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Radio,
  ShieldAlert,
  TrendingUp,
  User,
  Users2,
  X,
} from 'lucide-react';
import { isAlertForTeacher, isNotificationForTeacher } from '../../utils/facultyScope';

interface SidebarProps {
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

interface NavItemDef {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  badgeTone?: 'blue' | 'amber' | 'rose' | 'cyan';
  activeMatches?: string[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const {
    currentRole,
    activeNavTab,
    setActiveNavTab,
    logout,
    currentUser,
    studentNotifications,
    facultyNotifications,
    integrityAlerts,
    authorizedAbsenceRequests,
    makeupRequests,
  } = useApp();

  const [isCollapsed, setIsCollapsed] = useState(false);

  const navigate = (tab: string) => {
    setActiveNavTab(tab);
    onCloseMobile?.();
  };

  const studentUnreadCount = studentNotifications.filter((n) => !n.isRead).length;
  const facultyUnreadCount = facultyNotifications.filter(
    (n) => !n.isRead && isNotificationForTeacher(n, currentUser)
  ).length;
  const pendingIntegrityAlerts = integrityAlerts.filter(
    (a) => a.status === 'Pending Review' && isAlertForTeacher(a, currentUser)
  ).length;
  const pendingEvaluationActions =
    authorizedAbsenceRequests.filter((r) => r.status === 'Pending Approval').length +
    makeupRequests.filter((r) => r.status === 'Pending').length;

  const studentGroups: Array<{ title: string; items: NavItemDef[] }> = [
    {
      title: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
        { id: 'editor', label: 'Coding Workspace', icon: Code2 },
        { id: 'my_lab', label: 'Lab Sessions', icon: FlaskConical },
        { id: 'subjects', label: 'My Subjects', icon: BookOpen },
      ],
    },
    {
      title: 'Academics & Marks',
      items: [
        { id: 'assignments', label: 'Assignments', icon: ClipboardCheck },
        { id: 'quizzes', label: 'Quizzes', icon: ClipboardList },
        { id: 'marks', label: 'My Marks & Evaluation', icon: Award },
        { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
        { id: 'lab_history', label: 'Activity History', icon: History },
      ],
    },
    {
      title: 'Account',
      items: [
        { id: 'profile', label: 'My Profile', icon: User },
        {
          id: 'notifications',
          label: 'Notifications',
          icon: Bell,
          badge: studentUnreadCount > 0 ? studentUnreadCount : undefined,
          badgeTone: 'rose',
        },
        { id: 'support', label: 'Help & Support', icon: HelpCircle },
      ],
    },
  ];

  const teacherGroups: Array<{ title: string; items: NavItemDef[] }> = [
    {
      title: 'Control & Monitoring',
      items: [
        { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
        {
          id: 'student_monitoring',
          label: 'Student Monitoring',
          icon: Radio,
        },
        {
          id: 'lab_sessions',
          label: 'Live Lab Sessions',
          icon: Activity,
          activeMatches: ['lab_sessions', 'lab_management'],
        },
        {
          id: 'my_batches',
          label: 'Student Performance',
          icon: TrendingUp,
          activeMatches: ['my_batches', 'student_detail'],
        },
      ],
    },
    {
      title: 'Evaluation & Teaching',
      items: [
        {
          id: 'marks_evaluation',
          label: 'Marks Evaluation',
          icon: Award,
          badge: pendingEvaluationActions > 0 ? pendingEvaluationActions : undefined,
          badgeTone: 'amber',
        },
        { id: 'viva_evaluation', label: 'Viva Evaluation', icon: MessageSquare },
        { id: 'faculty_attendance', label: 'Attendance Management', icon: CalendarCheck },
        { id: 'lab_assignments', label: 'Assignments', icon: ClipboardCheck },
        { id: 'quizzes', label: 'Quiz Management', icon: ClipboardList },
      ],
    },
    {
      title: 'Reports & Administration',
      items: [
        {
          id: 'teacher_reports',
          label: 'Reports',
          icon: FileSpreadsheet,
          activeMatches: ['teacher_reports', 'daily_activity_report'],
        },
        {
          id: 'academic_integrity',
          label: 'Academic Integrity',
          icon: ShieldAlert,
          badge: pendingIntegrityAlerts > 0 ? pendingIntegrityAlerts : undefined,
          badgeTone: 'rose',
        },
        { id: 'scheme_management', label: 'Evaluation Schemes', icon: Layers },
        { id: 'faculty_lab_history', label: 'Student Lab History', icon: History },
        {
          id: 'faculty_notifications',
          label: 'Notifications',
          icon: Bell,
          badge: facultyUnreadCount > 0 ? facultyUnreadCount : undefined,
          badgeTone: 'cyan',
        },
        { id: 'profile', label: 'My Profile', icon: User },
      ],
    },
  ];

  const adminGroups: Array<{ title: string; items: NavItemDef[] }> = [
    {
      title: 'Platform Administration',
      items: [
        { id: 'dashboard', label: 'Admin Overview', icon: LayoutDashboard },
        { id: 'admin_students', label: 'Student Management', icon: GraduationCap },
        { id: 'admin_teachers', label: 'Faculty Management', icon: Users2 },
        { id: 'admin_semesters', label: 'Semesters & Batches', icon: Layers },
        { id: 'admin_curriculum', label: 'Subjects & Experiments', icon: BookOpen },
        { id: 'admin_schedules', label: 'Lab Schedules', icon: CalendarDays },
        { id: 'daily_activity_report', label: 'Daily Activity Report', icon: FileText },
      ],
    },
  ];

  const groups =
    currentRole === 'teacher'
      ? teacherGroups
      : currentRole === 'admin'
      ? adminGroups
      : studentGroups;

  const badgeToneClass = (tone: NavItemDef['badgeTone'], active: boolean) => {
    if (active) return 'bg-white/20 text-white';
    if (tone === 'rose') return 'bg-rose-500/20 text-rose-200 border border-rose-400/30';
    if (tone === 'amber') return 'bg-amber-500/20 text-amber-200 border border-amber-400/30';
    if (tone === 'cyan') return 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/30';
    return 'bg-blue-500/20 text-blue-200 border border-blue-400/30';
  };

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs md:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 bg-[#0B1528] text-slate-200 border-r border-slate-800/90 flex flex-col shrink-0 select-none transition-all duration-200 md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        } ${isCollapsed ? 'md:w-[74px] w-64' : 'w-64'}`}
      >
        {/* Brand Header */}
        <div className="h-16 px-3.5 border-b border-slate-800/90 bg-[#08101E] flex items-center justify-between gap-2">
          <div className={`flex items-center gap-3 min-w-0 ${isCollapsed ? 'md:justify-center md:w-full' : ''}`}>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center shrink-0 shadow-sm shadow-blue-950/60">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            {(!isCollapsed || isMobileOpen) && (
              <div className="min-w-0 flex-1">
                <span className="text-sm font-bold text-white block truncate tracking-tight">
                  Smart<span className="text-cyan-400">Lab</span>
                </span>
                <span className="text-[10px] text-blue-300/90 font-mono block truncate">
                  {COLLEGE_CONFIG.shortName} · {currentRole.toUpperCase()}
                </span>
              </div>
            )}
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="md:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed((c) => !c)}
            className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 py-4 px-2.5 space-y-5 overflow-y-auto">
          {groups.map((group) => (
            <div key={group.title}>
              {!isCollapsed && (
                <div className="px-3 mb-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  {group.title}
                </div>
              )}
              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.activeMatches
                    ? item.activeMatches.includes(activeNavTab)
                    : activeNavTab === item.id;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigate(item.id)}
                      title={isCollapsed ? item.label : undefined}
                      className={`w-full flex items-center ${
                        isCollapsed ? 'md:justify-center md:px-2' : 'justify-between px-3'
                      } gap-2.5 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 whitespace-nowrap ${
                        isActive
                          ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/50'
                          : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-white' : 'text-blue-300/80'
                          }`}
                        />
                        {!isCollapsed && <span className="truncate">{item.label}</span>}
                      </div>

                      {!isCollapsed && item.badge !== undefined && (
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded tabular-nums ${badgeToneClass(
                            item.badgeTone,
                            isActive
                          )}`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer Profile & Sign Out */}
        <div className="p-3 border-t border-slate-800/90 bg-[#08101E] space-y-2.5 text-xs">
          {!isCollapsed && (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-white truncate">
                  {currentUser?.name || currentRole.toUpperCase()}
                </div>
                <div className="text-[10px] font-mono text-slate-400 truncate">
                  {currentUser?.usn || currentUser?.employeeCode || currentUser?.email}
                </div>
              </div>
              {currentRole === 'student' && (
                <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                  S{currentUser?.semester || 5} · {currentUser?.batch || 'A'}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => void logout()}
            title="Sign Out"
            className={`w-full h-9 px-3 rounded-xl bg-white/[0.06] hover:bg-rose-500/20 text-slate-200 hover:text-rose-200 border border-slate-700/80 hover:border-rose-400/40 transition-colors flex items-center justify-center gap-2 text-xs font-semibold`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!isCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
