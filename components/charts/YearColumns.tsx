'use client';
import { Bar, BarChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { SeriesRow } from '@/types';
import { exact, lakh } from '@/lib/format';

type Metric = 'revenue' | 'profit';
type ColumnProps = { x?: number; y?: number; width?: number; height?: number; payload?: SeriesRow };

function Column({ metric, ...p }: ColumnProps & { metric: Metric }) {
  const value = p.payload?.[metric];
  if (value === null || value === undefined || p.x === undefined || p.y === undefined || !p.width) return null;
  const size = Math.max(Math.abs(p.height ?? 0), 1.5);
  const zero = value < 0 ? Math.min(p.y, p.y + (p.height ?? 0)) : Math.max(p.y, p.y + (p.height ?? 0));
  const r = Math.min(4, size / 2);
  const d = value < 0 ? 1 : -1;
  const [x, x2, end] = [p.x, p.x + p.width, zero + d * size];
  const fill = p.payload?.status === 'corrected' ? 'var(--color-warning)' : value < 0 ? 'var(--color-negative)' : 'var(--color-accent)';
  return (
    <g>
      <path d={`M${x} ${zero}V${end - d * r}Q${x} ${end} ${x + r} ${end}H${x2 - r}Q${x2} ${end} ${x2} ${end - d * r}V${zero}Z`} fill={fill} />
      <text x={(x + x2) / 2} y={value < 0 ? end + 16 : end - 8} textAnchor="middle" className="fill-ink text-[12px] tabular-nums md:text-[13px]">
        {/* Whole numbers keep labels apart on a phone. Exact figures are in the table. */}
        <tspan className="hidden md:inline">{lakh(value)}</tspan>
        <tspan className="md:hidden">{lakh(value, Math.abs(value) < 10 ? 1 : 0)}</tspan>
      </text>
    </g>
  );
}

function Tip({ active, payload, metric, literal }: { active?: boolean; payload?: readonly { payload?: SeriesRow }[]; metric: Metric; literal: boolean }) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  const value = row[metric];
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-sm leading-snug">
      <p className="text-muted">{row.fy}</p>
      <p className="font-medium">{value === null ? 'No accounts on file' : `${metric === 'revenue' ? 'Revenue' : value < 0 ? 'Loss' : 'Profit'} ${exact(Math.abs(value))}`}</p>
      {row.sourceId && <p className="text-muted">Filing {row.sourceId}{row.status === 'corrected' && (literal ? ', unit as filed' : ', unit corrected')}</p>}
    </div>
  );
}

export function YearColumns({ rows, metric, literal, height }: { rows: SeriesRow[]; metric: Metric; literal: boolean; height: number }) {
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 26, right: 0, bottom: 0, left: 0 }} title={`${metric === 'revenue' ? 'Revenue' : 'Profit or loss'} by financial year, in lakh rupees`}>
          <XAxis dataKey="label" axisLine={false} tickLine={false} interval={0} tickMargin={metric === 'profit' ? 14 : 6} tick={({ x, y, payload }) => (
            <text x={x} y={Number(y) + 10} textAnchor="middle" className="fill-muted text-[12px] md:text-[13px]">
              <tspan className="hidden md:inline">{payload.value}</tspan><tspan className="md:hidden">{String(payload.value).replace('FY', '’')}</tspan>
            </text>
          )} />
          <YAxis hide domain={[(min: number) => Math.min(0, min), 'dataMax']} />
          <Tooltip cursor={{ fill: 'var(--color-ink)', fillOpacity: 0.04 }} isAnimationActive={false} content={(p) => <Tip active={p.active} payload={p.payload as never} metric={metric} literal={literal} />} />
          <ReferenceLine y={0} stroke="var(--color-muted)" />
          {rows.filter((r) => r.status === 'missing').map((r) => (
            <ReferenceLine key={r.fy} x={r.label} stroke="var(--color-muted)" strokeDasharray="4 4" label={{ value: 'No accounts', position: 'top', fill: 'var(--color-muted)', fontSize: 12 }} />
          ))}
          <Bar dataKey={metric} maxBarSize={28} isAnimationActive={false} shape={(p: unknown) => <Column {...(p as ColumnProps)} metric={metric} />} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
