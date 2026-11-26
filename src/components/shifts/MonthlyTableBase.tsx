"use client";

import { isHoliday as isHolidayDate } from "@/lib/holidays";
import { cn } from "@/lib/utils";
import { eachDayOfInterval, endOfMonth, format, startOfMonth } from "date-fns";
import { de } from "date-fns/locale";
import React from "react";

export type MonthlyTableRowContext = {
  date: Date;
  dateKey: string;
  rowIndex: number;
  dayPrefix: string;
  isHoliday: boolean;
  isWeekend: boolean;
};

type MonthlyTableBaseProps = {
  month: Date;
  headerCells: React.ReactNode;
  renderCells: (context: MonthlyTableRowContext) => React.ReactNode;
  getRowProps?: (
    context: MonthlyTableRowContext,
  ) => React.HTMLAttributes<HTMLTableRowElement>;
  getDateCellProps?: (
    context: MonthlyTableRowContext,
  ) => React.TdHTMLAttributes<HTMLTableCellElement>;
  renderDateCellContent?: (context: MonthlyTableRowContext) => React.ReactNode;
  wrapperRef?: React.Ref<HTMLDivElement>;
  containerRef?: React.Ref<HTMLDivElement>;
  containerClassName?: string;
  tableClassName?: string;
  containerProps?: React.HTMLAttributes<HTMLDivElement>;
  children?: React.ReactNode;
};

export function getMonthTableDays(month: Date): Date[] {
  return eachDayOfInterval({
    start: startOfMonth(month),
    end: endOfMonth(month),
  });
}

function DefaultDateCellContent({
  date,
  dayPrefix,
  isHoliday,
  isWeekend,
}: MonthlyTableRowContext) {
  return (
    <span className="clinic-roster-date inline-flex items-baseline gap-1.5">
      <span className="w-7 text-right text-[15px] font-bold">
        {format(date, "d.", { locale: de })}
      </span>
      <span
        className={cn(
          "text-xs",
          isHoliday
            ? "font-semibold text-red-700 dark:text-red-300"
            : isWeekend
              ? "font-semibold text-weekend-mark"
              : "text-muted-foreground",
        )}
      >
        {dayPrefix}
      </span>
    </span>
  );
}

export function MonthlyTableBase({
  month,
  headerCells,
  renderCells,
  getRowProps,
  getDateCellProps,
  renderDateCellContent,
  wrapperRef,
  containerRef,
  containerClassName,
  tableClassName,
  containerProps,
  children,
}: MonthlyTableBaseProps) {
  const days = React.useMemo(() => getMonthTableDays(month), [month]);
  const { className: containerPropsClassName, ...restContainerProps } =
    containerProps ?? {};

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div
        ref={containerRef}
        className={cn(
          "max-w-full overflow-auto rounded-lg border bg-card select-none",
          containerClassName,
          containerPropsClassName,
        )}
        {...restContainerProps}
      >
        <table
          className={cn(
            "clinic-roster w-max min-w-full text-sm",
            tableClassName,
          )}
        >
          <thead className="border-b-2 border-foreground/70 bg-card text-[13px] font-semibold">
            <tr>
              <th
                className="w-[72px] border-r border-sheet-rule-strong px-1 py-2 text-left"
                aria-label="Datum"
              />
              {headerCells}
            </tr>
          </thead>
          <tbody className="divide-y divide-sheet-rule">
            {days.map((date, rowIndex) => {
              const dateKey = format(date, "yyyy-MM-dd");
              const isHoliday = isHolidayDate(date);
              const dayName = format(date, "EEEE", { locale: de });
              const dayPrefix = dayName.slice(0, 2);
              const isWeekend = date.getDay() === 0 || date.getDay() === 6;
              const context = {
                date,
                dateKey,
                rowIndex,
                dayPrefix,
                isHoliday,
                isWeekend,
              } satisfies MonthlyTableRowContext;
              const rowProps = getRowProps?.(context) ?? {};
              const { className: rowClassName, ...restRowProps } = rowProps;
              const dateCellProps = getDateCellProps?.(context) ?? {};
              const { className: dateCellClassName, ...restDateCellProps } =
                dateCellProps;

              return (
                <tr
                  key={dateKey}
                  className={cn(
                    (isWeekend || isHoliday) && "bg-weekend",
                    rowClassName,
                  )}
                  {...restRowProps}
                >
                  <td
                    className={cn(
                      "min-w-[72px] border-r border-sheet-rule-strong py-1.5 pr-2 pl-1.5",
                      (isWeekend || isHoliday) &&
                        "shadow-[inset_3px_0_0_var(--color-weekend-mark)]",
                      dateCellClassName,
                    )}
                    {...restDateCellProps}
                  >
                    {renderDateCellContent ? (
                      renderDateCellContent(context)
                    ) : (
                      <DefaultDateCellContent {...context} />
                    )}
                  </td>
                  {renderCells(context)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {children}
    </div>
  );
}
