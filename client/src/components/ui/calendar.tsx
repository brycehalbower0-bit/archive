import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker } from "react-day-picker"
import { cn } from "@/lib/utils"
import "./ui.css"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn("calendar", className)}
      classNames={{
        months: "calendar-months",
        month: "calendar-month",
        caption: "calendar-caption",
        caption_label: "calendar-caption-label",
        nav: "calendar-nav",
        nav_button: "calendar-nav-btn",
        nav_button_previous: "calendar-nav-btn-prev",
        nav_button_next: "calendar-nav-btn-next",
        table: "calendar-table",
        head_row: "calendar-head-row",
        head_cell: "calendar-head-cell",
        row: "calendar-row",
        cell: "calendar-cell",
        day: "calendar-day",
        day_range_end: "day-range-end",
        day_selected: "calendar-day",
        day_today: "calendar-day-today",
        day_outside: "calendar-day-outside",
        day_disabled: "",
        day_range_middle: "day-range-middle",
        day_hidden: "invisible",
        ...classNames,
      }}
      components={{
        IconLeft: ({ className: cls, ...p }) => (
          <ChevronLeft className={cn("calendar-icon", cls)} {...p} />
        ),
        IconRight: ({ className: cls, ...p }) => (
          <ChevronRight className={cn("calendar-icon", cls)} {...p} />
        ),
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
