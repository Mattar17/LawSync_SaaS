import { useState, useMemo } from "react";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Briefcase,
  CheckSquare,
  X,
} from "lucide-react";
import { Task } from "@/types/task";
import { Case } from "@/types/case";

export const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

export const ARABIC_DAYS_SHORT = [
  "أحد",
  "إثنين",
  "ثلاثاء",
  "أربعاء",
  "خميس",
  "جمعة",
  "سبت",
];

export const WEEKDAYS = [
  "السبت",
  "الأحد",
  "الإثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
];

export const isSameDay = (
  dateStr: string | null | undefined,
  target: Date,
): boolean => {
  if (!dateStr) return false;
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    return (
      target.getFullYear() === year &&
      target.getMonth() === month &&
      target.getDate() === day
    );
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
};

export const parseEventDate = (
  dateStr: string | null | undefined,
): Date | null => {
  if (!dateStr) return null;
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    return new Date(year, month, day);
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
};

export const formatSelectedDateText = (date: Date) => {
  const weekday = ARABIC_DAYS_SHORT[date.getDay()];
  const day = date.getDate();
  const monthName = ARABIC_MONTHS[date.getMonth()];
  return `جدول أعمال ${weekday}، ${day} ${monthName}`;
};

export const formatDueDate = (dateStr: string | null | undefined): string => {
  if (!dateStr) return "";
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = parseInt(match[1], 10);
    const month = parseInt(match[2], 10) - 1;
    const day = parseInt(match[3], 10);
    const date = new Date(year, month, day);
    return date.toLocaleDateString("ar-EG", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

interface DashboardCalendarProps {
  tasks?: Task[];
  cases?: Case[];
  selectedDate: Date | null;
  onSelectDate: (date: Date | null) => void;
  className?: string;
}

export default function DashboardCalendar({
  tasks = [],
  cases = [],
  selectedDate,
  onSelectDate,
  className = "",
}: DashboardCalendarProps) {
  const today = useMemo(() => new Date(), []);
  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [dismissedEventId, setDismissedEventId] = useState<string | null>(null);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const goToPrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  // Find nearest upcoming event (task due_date or case next_court_session_date)
  const nearestEvent = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).getTime();

    const events: {
      id: string;
      type: "task" | "case";
      title: string;
      date: Date;
      time: number;
      rawDateStr: string;
    }[] = [];

    // Tasks
    tasks.forEach((task) => {
      if (!task.due_date) return;
      const d = parseEventDate(task.due_date);
      if (d) {
        events.push({
          id: `task-${task.id}`,
          type: "task",
          title: task.title,
          date: d,
          time: d.getTime(),
          rawDateStr: task.due_date,
        });
      }
    });

    // Cases (next court session)
    cases.forEach((c) => {
      if (!c.next_court_session_date) return;
      const d = parseEventDate(c.next_court_session_date);
      if (d) {
        events.push({
          id: `case-${c.id || c.case_number}`,
          type: "case",
          title: c.title || `جلسة قضية ${c.case_number}`,
          date: d,
          time: d.getTime(),
          rawDateStr: c.next_court_session_date,
        });
      }
    });

    if (events.length === 0) return null;

    // Filter to events that are today or in the future
    const upcoming = events.filter((e) => e.time >= startOfToday);
    if (upcoming.length > 0) {
      upcoming.sort((a, b) => a.time - b.time);
      return upcoming[0];
    }

    // Fallback: closest past event if none in the future
    events.sort(
      (a, b) =>
        Math.abs(a.time - startOfToday) - Math.abs(b.time - startOfToday),
    );
    return events[0];
  }, [tasks, cases]);

  const isTooltipVisible =
    nearestEvent !== null && dismissedEventId !== nearestEvent.id;

  // Build 7-column grid starting with Saturday (السبت)
  const weeks = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // JS getDay(): 0=Sun, 1=Mon, ..., 5=Fri, 6=Sat
    // Saturday index = (getDay() + 1) % 7
    const firstDayIndex = (firstDayOfMonth.getDay() + 1) % 7;

    const rows: (number | null)[][] = [];
    let currentRow: (number | null)[] = [];

    // Empty cells before day 1
    for (let i = 0; i < firstDayIndex; i++) {
      currentRow.push(null);
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      currentRow.push(day);
      if (currentRow.length === 7) {
        rows.push(currentRow);
        currentRow = [];
      }
    }

    // Empty cells after last day
    if (currentRow.length > 0) {
      while (currentRow.length < 7) {
        currentRow.push(null);
      }
      rows.push(currentRow);
    }

    return rows;
  }, [year, month]);

  return (
    <div
      className={`relative rounded-2xl border border-[#eef1f5] bg-white p-5 shadow-[0_6px_20px_rgba(13,27,42,0.05)] transition-all ${className}`}
      dir="rtl"
    >
      {/* Header: Month badge on right (start), Nav arrows on left (end) */}
      <div className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2 rounded-lg bg-[#b89355] px-3.5 py-1.5 text-white shadow-sm">
          <CalendarIcon className="size-4 shrink-0" />
          <span className="text-sm font-bold">
            {ARABIC_MONTHS[month]} {year}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goToNextMonth}
            title="الشهر التالي"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-[#f3f4f6] text-[#0e2038] transition-colors hover:bg-[#e5e7eb] hover:text-[#b89355]"
          >
            <ChevronRight className="size-4.5" />
          </button>
          <button
            type="button"
            onClick={goToPrevMonth}
            title="الشهر السابق"
            className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-[#f3f4f6] text-[#0e2038] transition-colors hover:bg-[#e5e7eb] hover:text-[#b89355]"
          >
            <ChevronLeft className="size-4.5" />
          </button>
        </div>
      </div>

      {/* Weekdays Row */}
      <div className="mb-3 grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((name) => (
          <div
            key={name}
            className="py-1 text-xs font-semibold text-[#94a3b8]"
          >
            {name}
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid gap-2">
        {weeks.map((week, wIdx) => {
          return (
            <div key={wIdx} className="grid grid-cols-7 gap-1">
              {week.map((day, dIdx) => {
                if (day === null) {
                  return <div key={`empty-${dIdx}`} className="h-10" />;
                }

                const cellDate = new Date(year, month, day);

                const isSelectedCell =
                  selectedDate !== null &&
                  selectedDate.getFullYear() === year &&
                  selectedDate.getMonth() === month &&
                  selectedDate.getDate() === day;

                const isTodayCell =
                  today.getFullYear() === year &&
                  today.getMonth() === month &&
                  today.getDate() === day;

                const isNearest =
                  isTooltipVisible &&
                  nearestEvent !== null &&
                  isSameDay(nearestEvent.rawDateStr, cellDate);

                // Check for tasks or court sessions
                const hasTask = tasks.some((t) => isSameDay(t.due_date, cellDate));
                const hasCourtSession = cases.some((c) =>
                  isSameDay(c.next_court_session_date, cellDate),
                );
                const hasEvent = hasTask || hasCourtSession;

                return (
                  <div
                    key={`day-${day}`}
                    className="relative flex flex-col items-center justify-center"
                  >
                    {/* Tooltip for nearest event */}
                    {isNearest && (
                      <div
                        className={`absolute bottom-full mb-2 z-50 min-w-44 max-w-64 rounded-xl border border-[#203a5c] bg-[#0d1b2a] p-2.5 text-white shadow-2xl transition-all ${
                          dIdx === 0
                            ? "right-0"
                            : dIdx === 1
                            ? "-right-4"
                            : dIdx === 5
                            ? "-left-4"
                            : dIdx === 6
                            ? "left-0"
                            : "left-1/2 -translate-x-1/2"
                        }`}
                      >
                        {/* Tooltip Header */}
                        <div className="mb-1.5 flex items-center justify-between border-b border-[#1d2e45] pb-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDismissedEventId(nearestEvent.id);
                            }}
                            className="flex size-4.5 cursor-pointer items-center justify-center rounded bg-[#162840] text-[#94a3b8] hover:text-white"
                            title="إغلاق"
                          >
                            <X className="size-3" />
                          </button>
                          <div className="flex items-center gap-1 text-[11px] font-bold text-[#b89355]">
                            {nearestEvent.type === "case" ? (
                              <>
                                <Briefcase className="size-3" />
                                <span>جلسة محكمة</span>
                              </>
                            ) : (
                              <>
                                <CheckSquare className="size-3" />
                                <span>عمل إداري</span>
                              </>
                            )}
                          </div>
                        </div>

                        {/* Title */}
                        <p className="line-clamp-2 text-right text-xs font-semibold leading-relaxed text-white">
                          {nearestEvent.title}
                        </p>

                        {/* Arrow Pointer */}
                        <div
                          className={`absolute top-full -mt-[1px] size-0 border-x-4 border-t-4 border-x-transparent border-t-[#0d1b2a] ${
                            dIdx === 0
                              ? "right-4"
                              : dIdx === 1
                              ? "right-8"
                              : dIdx === 5
                              ? "left-8"
                              : dIdx === 6
                              ? "left-4"
                              : "left-1/2 -translate-x-1/2"
                          }`}
                        />
                      </div>
                    )}

                    {/* Day button */}
                    <button
                      type="button"
                      onClick={() => {
                        if (isSelectedCell) {
                          onSelectDate(null);
                        } else {
                          onSelectDate(cellDate);
                        }
                      }}
                      className={`relative flex size-9 cursor-pointer items-center justify-center rounded-full text-sm font-semibold transition-all sm:size-10 ${
                        isSelectedCell
                          ? "scale-105 bg-[#b89355] text-white shadow-md shadow-[#b89355]/30"
                          : isTodayCell
                          ? "border-2 border-[#b89355] text-[#b89355] hover:bg-[#b89355]/10"
                          : isNearest
                          ? "bg-[#0d1b2a] text-white hover:bg-[#162840]"
                          : "text-[#1e293b] hover:bg-[#f1f5f9]"
                      }`}
                    >
                      {day}

                      {/* Event Dot */}
                      {!isSelectedCell && hasEvent && (
                        <span
                          className={`absolute bottom-1 size-1.5 rounded-full ${
                            isNearest ? "bg-[#b89355]" : "bg-[#b89355]"
                          }`}
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
