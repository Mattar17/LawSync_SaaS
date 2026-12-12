"use client";

import {
  Briefcase,
  Calendar as CalendarIcon,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  Clock,
  MapPin,
  Sliders,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { TooltipProvider } from "@/components/ui/tooltip";
import { jwtDecode, type JwtPayload } from "jwt-decode";
import { useEffect, useState, useMemo } from "react";
import { useUserStore } from "@/zustandStore/userStore";
import useCases from "@/hooks/useCases";
import { Case } from "@/types/case";
import { Task } from "@/types/task";
import { useNavigate } from "react-router-dom";
import { authStorage } from "@/api/authStorage";
import { getMyOffices } from "@/api/office";
import { getOfficeTasks, updateTask } from "@/api/tasks";
import DashboardCalendar, {
  formatDueDate,
  formatSelectedDateText,
  isSameDay,
} from "@/components/dashboard/DashboardCalendar";

interface MyJwtPayload extends JwtPayload {
  admin?: boolean;
  lawyer_email?: string;
  lawyer_id?: string;
}

export default function LawyerDashboard() {
  const [isOwner, setIsOwner] = useState(false);
  const store = useUserStore();
  const currentOffice = store.currentOffice;
  const user = store.user;
  const navigate = useNavigate();

  const { cases: activeCases } = useCases(currentOffice?.id ?? "");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(() => new Date());

  useEffect(() => {
    async function loadOfficesData() {
      const token = authStorage.getAccessToken();
      const decoded = token ? (jwtDecode(token) as MyJwtPayload) : null;
      const result = await getMyOffices();
      const offices = result.data?.map((item: any) => item.offices ?? item) ?? [];
      store.setUser({
        ...store.user!,
        offices,
      });
      if (offices.length > 0 && !store.currentOffice) {
        store.setCurrentOffice(offices[0]);
      }
      if (decoded?.lawyer_id === (store.currentOffice?.owner_id || offices[0]?.owner_id)) {
        setIsOwner(true);
      }
    }

    loadOfficesData();
  }, []);

  // Fetch real office tasks
  useEffect(() => {
    if (!currentOffice?.id) return;
    setTasksLoading(true);
    getOfficeTasks(currentOffice.id)
      .then((res) => {
        setTasks(res.data || []);
      })
      .catch(() => {
        setTasks([]);
      })
      .finally(() => {
        setTasksLoading(false);
      });
  }, [currentOffice?.id]);

  const handleToggleTask = async (task: Task) => {
    if (!currentOffice?.id) return;
    const isDone = task.status === "مكتملة";
    const nextStatus = isDone ? "قيد التنفيذ" : "مكتملة";

    // Optimistic UI update
    setTasks((prev) =>
      prev.map((t) => (t.id === task.id ? { ...t, status: nextStatus } : t)),
    );

    try {
      await updateTask(currentOffice.id, task.id, { status: nextStatus });
    } catch {
      // Revert if error
      setTasks((prev) =>
        prev.map((t) => (t.id === task.id ? { ...t, status: task.status } : t)),
      );
    }
  };

  const todayStr = useMemo(() => {
    return new Date().toLocaleDateString("ar-EG", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }, []);

  // Filtered lists according to calendar selection
  const filteredCases = useMemo(() => {
    const list = selectedDate
      ? activeCases.filter((c) => isSameDay(c.next_court_session_date, selectedDate))
      : activeCases.filter((c) => Boolean(c.next_court_session_date));

    return list.slice().sort((a, b) => {
      if (!a.next_court_session_date) return 1;
      if (!b.next_court_session_date) return -1;
      return a.next_court_session_date.localeCompare(b.next_court_session_date);
    });
  }, [activeCases, selectedDate]);

  const filteredTasks = useMemo(() => {
    const list = selectedDate
      ? tasks.filter((task) => isSameDay(task.due_date, selectedDate))
      : tasks;

    return list.slice().sort((a, b) => {
      if (!a.due_date) return 1;
      if (!b.due_date) return -1;
      return a.due_date.localeCompare(b.due_date);
    });
  }, [tasks, selectedDate]);

  const hasItemsForDate = filteredCases.length > 0 || filteredTasks.length > 0;

  // Quick Links (Matching mobile app)
  const quickLinks = [
    {
      id: "cases",
      title: "القضايا",
      subtitle: `${activeCases.length} قضايا`,
      icon: Briefcase,
      color: "bg-[#8B5CF6] text-white",
      href: "/dashboard/cases",
    },
    {
      id: "clients",
      title: "الموكلين",
      subtitle: "دليل الموكلين",
      icon: Users,
      color: "bg-[#FB7185] text-white",
      href: "/dashboard/clients",
    },
    {
      id: "tasks",
      title: "الأعمال الإدارية",
      subtitle: `${tasks.length} مهام`,
      icon: CheckSquare,
      color: "bg-[#F59E0B] text-white",
      href: "/dashboard/tasks",
    },
    {
      id: "settings",
      title: "الإعدادات",
      subtitle: "المكتب والصلاحيات",
      icon: Sliders,
      color: "bg-[#38BDF8] text-white",
      href: "/dashboard/office/settings",
    },
  ];

  const caseStatus = [
    {
      label: "قضية جديدة",
      count: activeCases.filter((item: any) => item.case_status === "قضية جديدة").length,
      color: "#b8975a",
    },
    {
      label: "قيد المراجعة",
      count: activeCases.filter((item: any) => item.case_status === "قيد المراجعة").length,
      color: "#3b6fa0",
    },
    {
      label: "انتظار الحكم",
      count: activeCases.filter((item: any) => item.case_status === "انتظار الحكم").length,
      color: "#7c5cbf",
    },
  ];

  return (
    <TooltipProvider>
      <main dir="rtl" className="min-h-screen bg-[#f5f6f8] p-4 sm:p-7 lg:p-8">
        <div className="mx-auto max-w-7xl">
          {/* Header Greeting */}
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="mb-1.5 flex items-center gap-2 text-xs font-semibold text-[#7c879b]">
                <span className="size-2 rounded-full bg-[#2f9e6e] animate-pulse" />
                {currentOffice?.name || "مكتب المحاماة"}
              </p>
              <h1 className="font-heading text-2xl font-bold text-[#0e2038] sm:text-3xl">
                مرحباً، {user?.name?.split(" ")[0] || "سيادة المحامي"}
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-[#7c879b]">
                {isOwner ? "مالك المكتب" : "مساحة عملك اليومية"} — {todayStr}
              </p>
            </div>
          </div>

          {/* Quick Links Row (Matching Mobile Dashboard) */}
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {quickLinks.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-[#e7e9ee] bg-white p-4 text-right shadow-[0_4px_16px_rgba(14,32,56,0.035)] transition-all hover:-translate-y-0.5 hover:border-[#b8975a]/50 hover:shadow-md"
                >
                  <div
                    className={`flex size-10 items-center justify-center rounded-xl ${item.color} shadow-sm transition-transform group-hover:scale-105`}
                  >
                    <Icon className="size-5" />
                  </div>
                  <div className="mt-3">
                    <p className="text-sm font-bold text-[#0e2038] group-hover:text-[#b8975a]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#7c879b]">{item.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Main Grid: Calendar & Status on Right (5 cols), Daily Agenda & Cases on Left (7 cols) */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Column 1: Calendar + Case Status Breakdown */}
            <div className="flex flex-col gap-6 lg:col-span-5">
              {/* Dashboard Calendar Component */}
              <DashboardCalendar
                tasks={tasks}
                cases={activeCases}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
              />

              {/* Case Status Breakdown */}
              <div className="rounded-2xl border border-[#e7e9ee] bg-white p-5 shadow-[0_4px_16px_rgba(14,32,56,0.035)]">
                <div className="mb-4 flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                  <h3 className="text-sm font-bold text-[#0e2038]">
                    توزيع حالات القضايا
                  </h3>
                  <span className="text-xs font-semibold text-[#b8975a]">
                    إجمالي {activeCases.length} قضية
                  </span>
                </div>
                <div className="flex items-center gap-5">
                  <div className="relative size-20 shrink-0">
                    <svg className="size-20 -rotate-90" viewBox="0 0 92 92">
                      <circle
                        cx="46"
                        cy="46"
                        r="34"
                        fill="none"
                        stroke="#eef0f3"
                        strokeWidth="11"
                      />
                      <circle
                        cx="46"
                        cy="46"
                        r="34"
                        fill="none"
                        stroke="#b8975a"
                        strokeWidth="11"
                        strokeDasharray="106.8 213.6"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="46"
                        cy="46"
                        r="34"
                        fill="none"
                        stroke="#3b6fa0"
                        strokeWidth="11"
                        strokeDasharray="53.4 213.6"
                        strokeDashoffset="-106.8"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="46"
                        cy="46"
                        r="34"
                        fill="none"
                        stroke="#7c5cbf"
                        strokeWidth="11"
                        strokeDasharray="53.4 213.6"
                        strokeDashoffset="-160.2"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-base font-bold text-[#0e2038]">
                        {activeCases.length}
                      </span>
                      <span className="text-[10px] text-[#7c879b]">قضايا</span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    {caseStatus.map((status) => (
                      <div
                        key={status.label}
                        className="flex items-center gap-2 text-xs"
                      >
                        <span
                          className="size-2 shrink-0 rounded-full"
                          style={{ backgroundColor: status.color }}
                        />
                        <span className="flex-1 font-medium text-[#16263d]">
                          {status.label}
                        </span>
                        <span className="font-semibold text-[#7c879b]">
                          {status.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Column 2: Selected Date Agenda / Daily Work Items + Recent Cases */}
            <div className="flex flex-col gap-6 lg:col-span-7">
              {/* Daily Agenda Panel (Sessions & Tasks for Selected Date) */}
              <div className="rounded-2xl border border-[#eef1f5] bg-white p-5 shadow-[0_6px_20px_rgba(13,27,42,0.05)]">
                {/* Header */}
                <div className="mb-4 flex items-center justify-between border-b border-[#f1f5f9] pb-3">
                  <div className="flex items-center gap-2">
                    <div className="flex size-8 items-center justify-center rounded-lg bg-[#fbf7ee] text-[#b8975a]">
                      <CalendarIcon className="size-4" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#0e2038]">
                        {selectedDate
                          ? formatSelectedDateText(selectedDate)
                          : "كل الأعمال والجلسات القادمة"}
                      </h2>
                      <p className="text-xs text-[#7c879b]">
                        {selectedDate ? (
                          <button
                            type="button"
                            onClick={() => setSelectedDate(null)}
                            className="cursor-pointer text-[#b8975a] hover:underline"
                          >
                            عرض كل الأيام
                          </button>
                        ) : (
                          "انقر على أي يوم بالتقويم للتصفية"
                        )}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate("/dashboard/tasks")}
                    className="flex items-center gap-1 text-xs font-semibold text-[#b8975a] hover:underline cursor-pointer"
                  >
                    <span>الأعمال الإدارية</span>
                    <ChevronLeft className="size-3.5" />
                  </button>
                </div>

                {/* Content: Sessions and Tasks */}
                {tasksLoading ? (
                  <div className="py-12 text-center text-sm text-[#7c879b]">
                    جارِ التحميل...
                  </div>
                ) : !hasItemsForDate ? (
                  <div className="flex flex-col items-center justify-center py-12 text-center">
                    <div className="flex size-14 items-center justify-center rounded-full bg-[#f8fafc] text-[#94a3b8]">
                      <CalendarIcon className="size-7" />
                    </div>
                    <p className="mt-3 text-sm font-semibold text-[#1e293b]">
                      لا يوجد أعمال أو جلسات
                    </p>
                    <p className="mt-1 text-xs text-[#94a3b8]">
                      {selectedDate
                        ? "هذا اليوم خالٍ من أي مواعيد أو أعمال إدارية مسجلة"
                        : "لا توجد أي جلسات أو مهام قادمة"}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Court Sessions Section */}
                    {filteredCases.length > 0 && (
                      <div>
                        <div className="mb-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Briefcase className="size-4 text-[#b8975a]" />
                            <h3 className="text-xs font-bold text-[#0e2038]">
                              جلسات المحكمة
                            </h3>
                            <span className="flex size-5 items-center justify-center rounded-full bg-[#0284c7]/10 text-[10px] font-bold text-[#0284c7]">
                              {filteredCases.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate("/dashboard/cases")}
                            className="text-[11px] font-semibold text-[#b8975a] hover:underline cursor-pointer"
                          >
                            كل القضايا ‹
                          </button>
                        </div>

                        <div className="space-y-2.5">
                          {filteredCases.map((c) => {
                            const formattedDate = formatDueDate(
                              c.next_court_session_date,
                            );
                            return (
                              <div
                                key={c.id || c.case_number}
                                onClick={() =>
                                  c.id
                                    ? navigate(`/cases/${c.id}`)
                                    : navigate("/dashboard/cases")
                                }
                                className="group flex cursor-pointer flex-col gap-2 rounded-xl border border-[#eef1f5] bg-[#fafbfc] p-3.5 transition-all hover:border-[#b8975a]/50 hover:bg-white hover:shadow-sm"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex-1">
                                    <div className="flex items-center gap-2">
                                      <span className="inline-flex items-center gap-1 rounded-md bg-[#0284c7]/10 px-2 py-0.5 text-[10px] font-bold text-[#0284c7]">
                                        <Briefcase className="size-2.5" />
                                        جلسة محكمة
                                      </span>
                                      <h4 className="font-bold text-xs text-[#0e2038] group-hover:text-[#b8975a] transition-colors">
                                        {c.title || `قضية رقم ${c.case_number}`}
                                      </h4>
                                    </div>
                                    <p className="mt-1 text-[11px] text-[#64748b]">
                                      رقم القضية: {c.case_number} / {c.case_year}
                                      {c.client_name ? ` • الموكل: ${c.client_name}` : ""}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-[#f1f5f9] pt-2 text-[11px]">
                                  <div className="flex items-center gap-3">
                                    {c.court_name && (
                                      <span className="flex items-center gap-1 text-[#64748b]">
                                        <MapPin className="size-3 text-[#94a3b8]" />
                                        {c.court_name}
                                      </span>
                                    )}
                                  </div>
                                  {formattedDate && (
                                    <span className="flex items-center gap-1 font-semibold text-[#0284c7]">
                                      <CalendarIcon className="size-3" />
                                      {formattedDate}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Administrative Tasks Section */}
                    {filteredTasks.length > 0 && (
                      <div>
                        <div className="mb-2.5 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <CheckSquare className="size-4 text-[#b8975a]" />
                            <h3 className="text-xs font-bold text-[#0e2038]">
                              الأعمال الإدارية
                            </h3>
                            <span className="flex size-5 items-center justify-center rounded-full bg-[#f59e0b]/10 text-[10px] font-bold text-[#f59e0b]">
                              {filteredTasks.length}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigate("/dashboard/tasks")}
                            className="text-[11px] font-semibold text-[#b8975a] hover:underline cursor-pointer"
                          >
                            كل الأعمال ‹
                          </button>
                        </div>

                        <div className="space-y-2">
                          {filteredTasks.map((task) => {
                            const isDone = task.status === "مكتملة";
                            const formattedDate = formatDueDate(task.due_date);
                            return (
                              <div
                                key={task.id}
                                className={`flex items-center justify-between gap-3 rounded-xl border border-[#eef1f5] p-3 transition-colors ${
                                  isDone ? "bg-[#f8fafc] opacity-70" : "bg-[#fafbfc] hover:bg-white"
                                }`}
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <Checkbox
                                    id={`task-${task.id}`}
                                    checked={isDone}
                                    onCheckedChange={() => handleToggleTask(task)}
                                    className="size-4.5 rounded-md data-[state=checked]:border-[#2f9e6e] data-[state=checked]:bg-[#2f9e6e]"
                                  />
                                  <div className="min-w-0 flex-1">
                                    <p
                                      onClick={() => navigate(`/tasks/${task.id}`)}
                                      className={`cursor-pointer truncate text-xs font-semibold hover:text-[#b8975a] ${
                                        isDone
                                          ? "text-[#94a3b8] line-through"
                                          : "text-[#0e2038]"
                                      }`}
                                    >
                                      {task.title}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                  {formattedDate ? (
                                    <span className="flex items-center gap-1 rounded-md bg-[#f1f5f9] px-2 py-0.5 text-[10px] font-medium text-[#64748b]">
                                      <Clock className="size-2.5" />
                                      {formattedDate}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] text-[#94a3b8]">
                                      بدون تاريخ
                                    </span>
                                  )}
                                  <Badge
                                    variant={isDone ? "secondary" : "outline"}
                                    className="text-[10px] px-2 py-0.5 font-normal"
                                  >
                                    {task.status || "لم تبدأ"}
                                  </Badge>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Recent Cases Card */}
              <Card className="overflow-hidden rounded-2xl border-[#e7e9ee] bg-white py-0 shadow-[0_4px_16px_rgba(14,32,56,0.035)]">
                <CardHeader className="border-b border-[#eef0ec] px-5 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base text-[#202522]">
                        <Briefcase className="size-4 text-[#b8975a]" />
                        آخر القضايا النشطة
                      </CardTitle>
                      <CardDescription className="mt-0.5 text-xs">
                        القضايا التي تحتاج لمتابعة مستمرة
                      </CardDescription>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate("/dashboard/cases")}
                      className="text-xs font-semibold text-[#b8975a] hover:underline cursor-pointer"
                    >
                      كل القضايا ‹
                    </button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[#eef0ec] hover:bg-transparent">
                        <TableHead className="px-5 text-start text-xs">القضية</TableHead>
                        <TableHead className="text-start text-xs">
                          الجلسة القادمة
                        </TableHead>
                        <TableHead className="px-5 text-end text-xs">الحالة</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {activeCases.slice(0, 5).map((c: any) => (
                        <TableRow
                          key={c.id}
                          onClick={() => navigate(`/cases/${c.id}`)}
                          className="cursor-pointer border-[#eef0ec] hover:bg-[#fdfcf9]"
                        >
                          <TableCell className="px-5 py-3">
                            <div className="font-semibold text-xs text-[#202522] hover:text-[#b8975a]">
                              {c.title}
                            </div>
                            <div className="text-[10px] text-[#89918b]">
                              رقم: {c.case_number} / {c.case_year}
                            </div>
                          </TableCell>
                          <TableCell className="py-3 text-xs text-[#68716b]">
                            {c.next_court_session_date
                              ? formatDueDate(c.next_court_session_date)
                              : "لا يوجد موعد"}
                          </TableCell>
                          <TableCell className="px-5 py-3 text-end">
                            <Badge
                              variant="outline"
                              className="rounded-full px-2.5 py-0.5 text-[10px] font-medium"
                            >
                              {c.case_status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {activeCases.length === 0 && (
                    <p className="px-5 py-8 text-center text-xs text-[#89918b]">
                      لا توجد قضايا مسجلة حالياً
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </TooltipProvider>
  );
}
