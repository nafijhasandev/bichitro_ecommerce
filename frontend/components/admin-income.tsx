"use client";

import { useState, type CSSProperties } from "react";
import { money } from "@/lib/api";

export type MonthRevenue = { month: string; revenue_bdt: string };

const shortMonth = new Intl.DateTimeFormat("en-BD", { month: "short", timeZone: "UTC" });
const longMonth = new Intl.DateTimeFormat("en-BD", { month: "long", year: "numeric", timeZone: "UTC" });
const compactMoney = new Intl.NumberFormat("en-BD", { notation: "compact", maximumFractionDigits: 1 });
const monthDate = (month: string) => new Date(`${month}-01T00:00:00Z`);

function chartMaximum(peak: number) {
  const rawStep = Math.max(peak / 4, 1);
  const unit = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 2.5, 5, 10].find((candidate) => candidate * unit >= rawStep) ?? 10;
  return step * unit * 4;
}

export function AdminIncome({
  months, thisMonth, previousMonth, profitNote,
}: {
  months: MonthRevenue[];
  thisMonth: string;
  previousMonth: string;
  profitNote: string;
}) {
  const [activeMonth, setActiveMonth] = useState("");
  const selected = months.find(({ month }) => month === activeMonth) ?? months.at(-1);
  const total = months.reduce((sum, { revenue_bdt }) => sum + Number(revenue_bdt), 0);
  const peak = Math.max(0, ...months.map(({ revenue_bdt }) => Number(revenue_bdt)));
  const upper = chartMaximum(peak);
  const ticks = Array.from({ length: 5 }, (_, index) => upper * (4 - index) / 4);

  return (
    <>
      <div className="income-totals">
        <article className="metric-card"><span>This month to date</span><strong>{money(thisMonth)}</strong></article>
        <article className="metric-card"><span>Previous month</span><strong>{money(previousMonth)}</strong></article>
        <article className="metric-card"><span>Last six months</span><strong>{money(total)}</strong></article>
      </div>
      <div className="income-layout">
        <section className="admin-report-card" aria-labelledby="income-chart-title">
          <div className="income-chart-heading">
            <div>
              <h2 id="income-chart-title">Monthly revenue</h2>
              <p>Paid orders · Last six months · BDT</p>
            </div>
            {selected && <div className="income-selection" aria-live="polite">
              <span>{longMonth.format(monthDate(selected.month))}</span>
              <strong>{money(selected.revenue_bdt)}</strong>
            </div>}
          </div>
          {peak === 0 && <p className="income-empty">No paid orders in this period.</p>}
          {months.length > 0 && (
            <div className="income-chart" style={{ "--income-month-count": months.length } as CSSProperties}>
              <div className="income-axis" aria-hidden="true">
                {ticks.map((tick) => <span key={tick}>৳{compactMoney.format(tick)}</span>)}
              </div>
              <div className="income-plot" role="group" aria-label="Monthly paid revenue">
                <div className="income-grid-lines" aria-hidden="true">
                  {ticks.map((tick) => <span key={tick} />)}
                </div>
                {months.map(({ month, revenue_bdt }) => (
                  <button
                    className="income-bar"
                    key={month}
                    type="button"
                    aria-pressed={selected?.month === month}
                    aria-label={`${longMonth.format(monthDate(month))}: ${money(revenue_bdt)}`}
                    onClick={() => setActiveMonth(month)}
                  >
                    <span className="income-bar-fill" style={{ height: `${Math.max(0, Number(revenue_bdt)) / upper * 100}%` }} aria-hidden="true" />
                    <span className="income-bar-month" aria-hidden="true">{shortMonth.format(monthDate(month))}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
        <section className="admin-report-card income-breakdown" aria-labelledby="income-breakdown-title">
          <h2 id="income-breakdown-title">By month</h2>
          <dl>
            {[...months].reverse().map(({ month, revenue_bdt }) => (
              <div className="income-month-row" data-selected={selected?.month === month} key={month}>
                <dt>{longMonth.format(monthDate(month))}</dt>
                <dd>{money(revenue_bdt)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
      <p className="admin-note">Income includes paid orders only. {profitNote}</p>
    </>
  );
}
