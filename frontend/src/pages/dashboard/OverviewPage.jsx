import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquare,
  RefreshCw,
  Repeat,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../api/client';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SystemSetupBanner } from '../../components/common/SystemSetupBanner';

const EMPTY_WEEK = [
  { day: 'Mon', complaints: 0, repeat: 0 },
  { day: 'Tue', complaints: 0, repeat: 0 },
  { day: 'Wed', complaints: 0, repeat: 0 },
  { day: 'Thu', complaints: 0, repeat: 0 },
  { day: 'Fri', complaints: 0, repeat: 0 },
  { day: 'Sat', complaints: 0, repeat: 0 },
  { day: 'Sun', complaints: 0, repeat: 0 },
];

export function OverviewPage() {
  const { health } = useOutletContext();
  const [days, setDays] = useState(30);
  const [trendMode, setTrendMode] = useState('weekly');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const loadOverview = useCallback(() => {
    setLoading(true);
    setErrorMsg('');
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let active = true;
    api
      .getOverviewAnalytics(days)
      .then((res) => {
        if (active) {
          setData(res);
          setErrorMsg('');
        }
      })
      .catch((err) => {
        if (active) {
          setData(null);
          if (err.code !== 'SUPABASE_NOT_CONFIGURED') {
            setErrorMsg(err.message);
          }
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, reloadTick]);

  const kpis = data?.kpis || {
    total_complaints: 0,
    pending: 0,
    resolved: 0,
    repeat: 0,
  };

  const trendSeries =
    trendMode === 'weekly'
      ? data?.trends_weekly?.length
        ? data.trends_weekly
        : EMPTY_WEEK
      : data?.trends_daily?.length
        ? data.trends_daily
        : EMPTY_WEEK;

  const deptSeries = data?.top_departments?.length
    ? data.top_departments
    : [
        { short_name: 'Water', count: 0 },
        { short_name: 'Electricity', count: 0 },
        { short_name: 'Public', count: 0 },
        { short_name: 'Transport', count: 0 },
        { short_name: 'Health', count: 0 },
      ];

  return (
    <div className="space-y-6 animate-fade-up">
      <SystemSetupBanner health={health} />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Get insights into grievance trends and root causes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="h-9 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] focus:outline-none focus:border-[#5252D4]"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>

          <button
            type="button"
            onClick={loadOverview}
            disabled={loading}
            className="h-9 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#374151] hover:bg-[#F6F7FA] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
          {errorMsg}
        </div>
      )}

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={MessageSquare}
          iconBg="#ECECFE"
          iconColor="#5252D4"
          value={kpis.total_complaints.toLocaleString()}
          label="Total Complaints"
        />
        <StatCard
          icon={Clock}
          iconBg="#FEF3C7"
          iconColor="#D97706"
          value={kpis.pending.toLocaleString()}
          label="Pending"
        />
        <StatCard
          icon={CheckCircle2}
          iconBg="#DCFCE7"
          iconColor="#16A34A"
          value={kpis.resolved.toLocaleString()}
          label="Resolved"
        />
        <StatCard
          icon={Repeat}
          iconBg="#E0E7FF"
          iconColor="#4F46E5"
          value={kpis.repeat.toLocaleString()}
          label="Repeat"
        />
      </div>

      {/* 2-Column Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-[#11131B]">Complaint Trends</h2>
            <select
              value={trendMode}
              onChange={(e) => setTrendMode(e.target.value)}
              className="h-8 px-2.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#374151] focus:outline-none focus:border-[#5252D4]"
            >
              <option value="weekly">This Week</option>
              <option value="daily">Last 14 Days</option>
            </select>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart data={trendSeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#EEF0F4" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey={trendMode === 'weekly' ? 'day' : 'date'}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey={trendMode === 'weekly' ? 'complaints' : 'total'}
                  name="Complaints"
                  stroke="#5252D4"
                  strokeWidth={2.2}
                  dot={{ r: 3.5, fill: '#5252D4', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-5">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-base font-semibold text-[#11131B]">Top Departments</h2>
            <Link
              to="/dashboard/analytics"
              className="text-xs font-medium text-[#5252D4] hover:text-[#4341C4]"
            >
              Breakdown →
            </Link>
          </div>

          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={deptSeries} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#EEF0F4" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="short_name"
                  tick={{ fontSize: 11.5, fill: '#64748B' }}
                  axisLine={{ stroke: '#E5E7EB' }}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E5E7EB',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="count"
                  name="Complaints"
                  fill="#A4A4F4"
                  radius={[4, 4, 0, 0]}
                  barSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Summary Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#11131B]">Recent Grievances</h2>
            <Link
              to="/dashboard/complaints"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5252D4] hover:text-[#4341C4]"
            >
              View All
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {data?.recent_complaints?.length ? (
            <div className="divide-y divide-[#EAECEF]">
              {data.recent_complaints.map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAFAFC]"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#11131B] truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-[#64748B] mt-0.5">
                      <span className="font-mono text-[#5252D4]">{item.tracking_code}</span> ·{' '}
                      {item.department} · {item.location}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.is_repeat && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#E8E8FC] text-[#4341C4]">
                        Repeat
                      </span>
                    )}
                    <StatusBadge value={item.status} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-8 text-sm text-[#64748B] text-center">
              No complaints recorded yet. Submit a grievance or seed sample records in Settings.
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#11131B]">Top Root Causes</h2>
            <Link
              to="/dashboard/root-cause"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5252D4] hover:text-[#4341C4]"
            >
              Analyze
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {data?.top_root_causes?.length ? (
            <div className="divide-y divide-[#EAECEF]">
              {data.top_root_causes.map((rc) => (
                <div key={rc.id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-[#11131B]">{rc.issue_title}</span>
                    <span className="text-xs font-semibold text-[#5252D4] tabular-nums">
                      {rc.complaint_count} reports · {Math.round(rc.avg_similarity)}%
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1 line-clamp-2">
                    {rc.possible_root_cause}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="px-5 py-8 text-sm text-[#64748B] text-center">
              No root cause clusters synthesized yet. Run a Gemini scan from Root Cause Analysis.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
