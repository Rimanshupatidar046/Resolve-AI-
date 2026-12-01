import {
  CheckCircle2,
  Clock,
  Download,
  MessageSquare,
  Repeat,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../api/client';
import { EmptyState } from '../../components/common/EmptyState';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SystemSetupBanner } from '../../components/common/SystemSetupBanner';

export function AnalyticsPage() {
  const { health } = useOutletContext();
  const [days, setDays] = useState(30);
  const [trendGranularity, setTrendGranularity] = useState('monthly');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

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
  }, [days]);

  const kpis = data?.kpis || {
    total_complaints: 0,
    pending: 0,
    resolved: 0,
    repeat: 0,
    resolution_rate: 0,
    repeat_rate: 0,
    active_root_causes: 0,
    verified_preventions: 0,
  };

  const monthly = data?.trends_monthly || [];
  const daily = data?.trends_daily || [];
  const departments = data?.all_departments || [];
  const locations = data?.location_hotspots || [];
  const recurringIssues = data?.recurring_issues || [];

  const trendSeries = trendGranularity === 'monthly' ? monthly : daily;
  const trendXKey = trendGranularity === 'monthly' ? 'month' : 'date';

  return (
    <div className="space-y-6 animate-fade-up">
      <SystemSetupBanner health={health} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-[#11131B] tracking-tight">
            Analytics
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Live database telemetry across grievance volumes, monthly trends, locations, and recurring root causes.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={days}
            onChange={(e) => {
              setLoading(true);
              setDays(Number(e.target.value));
            }}
            className="h-9 px-3 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B]"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last 12 months</option>
          </select>

          <a
            href={api.exportUrl}
            className="h-9 px-3.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#11131B] hover:bg-[#F6F7FA] inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {errorMsg && (
        <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] text-sm rounded-lg px-4 py-3">
          {errorMsg}
        </div>
      )}

      {/* 5 Core KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
          label="Pending Complaints"
        />
        <StatCard
          icon={CheckCircle2}
          iconBg="#DCFCE7"
          iconColor="#16A34A"
          value={kpis.resolved.toLocaleString()}
          label="Resolved Complaints"
        />
        <StatCard
          icon={Repeat}
          iconBg="#E0E7FF"
          iconColor="#4F46E5"
          value={kpis.repeat.toLocaleString()}
          label="Repeat Complaints"
          sublabel={`${kpis.repeat_rate}%`}
        />
        <StatCard
          icon={TrendingUp}
          iconBg="#F3F4F6"
          iconColor="#11131B"
          value={`${kpis.resolution_rate}%`}
          label="Resolution Rate"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-[#E5E7EB] rounded-lg p-6 h-72 animate-pulse">
              <div className="h-4 w-40 bg-[#EEF0F4] rounded mb-6" />
              <div className="h-48 w-full bg-[#F6F7FA] rounded" />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Row 1: Monthly Complaint Trends + Department-wise Complaints */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-lg p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold text-[#11131B]">
                  {trendGranularity === 'monthly'
                    ? 'Monthly Complaint Trends'
                    : '14-Day Complaint Trends'}
                </h2>
                <select
                  value={trendGranularity}
                  onChange={(e) => setTrendGranularity(e.target.value)}
                  className="h-8 px-2.5 rounded-md border border-[#E5E7EB] bg-white text-xs font-medium text-[#374151]"
                >
                  <option value="monthly">Monthly (6M)</option>
                  <option value="daily">Daily (14D)</option>
                </select>
              </div>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart data={trendSeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#EEF0F4" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey={trendXKey}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={{ stroke: '#E5E7EB' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#64748B' }}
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
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line
                      type="monotone"
                      dataKey="total"
                      name="Total"
                      stroke="#11131B"
                      strokeWidth={2}
                      dot={{ r: 3, fill: '#11131B' }}
                    />
                    <Line
                      type="monotone"
                      dataKey="resolved"
                      name="Resolved"
                      stroke="#16A34A"
                      strokeWidth={2}
                      dot={false}
                    />
                    <Line
                      type="monotone"
                      dataKey="repeat"
                      name="Repeat"
                      stroke="#5252D4"
                      strokeWidth={2.2}
                      dot={{ r: 3, fill: '#5252D4' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-lg p-5">
              <h2 className="text-base font-semibold text-[#11131B] mb-4">
                Department-wise Complaints
              </h2>
              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={departments} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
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
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="count" name="Total" fill="#A4A4F4" radius={[4, 4, 0, 0]} barSize={18} />
                    <Bar dataKey="resolved" name="Resolved" fill="#11131B" radius={[4, 4, 0, 0]} barSize={18} />
                    <Bar dataKey="repeat" name="Repeat" fill="#5252D4" radius={[4, 4, 0, 0]} barSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 2: Location-wise Patterns + Most Recurring Issues */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-lg p-5">
              <h2 className="text-base font-semibold text-[#11131B] mb-4">
                Location-wise Complaint Patterns
              </h2>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart data={locations} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#EEF0F4" strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="location"
                      tick={{ fontSize: 11, fill: '#64748B' }}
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
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="total" name="Total" fill="#A4A4F4" radius={[4, 4, 0, 0]} barSize={22} />
                    <Bar dataKey="repeat" name="Repeat" fill="#5252D4" radius={[4, 4, 0, 0]} barSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-lg p-5">
              <h2 className="text-base font-semibold text-[#11131B] mb-4">
                Most Recurring Issues
              </h2>
              {recurringIssues.length === 0 ? (
                <div className="h-[250px] flex items-center justify-center">
                  <EmptyState
                    title="No recurring issue clusters yet"
                    description="Run a Root Cause Scan in Root Cause Analysis to populate recurring issue volumes."
                  />
                </div>
              ) : (
                <div className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart
                      layout="vertical"
                      data={recurringIssues}
                      margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                    >
                      <CartesianGrid stroke="#EEF0F4" strokeDasharray="3 3" horizontal={false} />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#64748B' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="issue_title"
                        width={145}
                        tick={{ fontSize: 11, fill: '#11131B' }}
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
                        dataKey="complaint_count"
                        name="Complaints"
                        fill="#5252D4"
                        radius={[0, 4, 4, 0]}
                        barSize={18}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Regional Hotspots & Recurring Issues Detail Tables */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#11131B]">Location Summary</h2>
              </div>
              {locations.length === 0 ? (
                <div className="p-8 text-sm text-[#64748B] text-center">
                  No location records available yet.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#EAECEF] bg-[#FAFAFC] text-xs text-[#64748B]">
                      <th className="py-2.5 px-4">Location</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                      <th className="py-2.5 px-4 text-right">Repeat</th>
                      <th className="py-2.5 px-4 text-right">Pending</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF]">
                    {locations.map((loc) => (
                      <tr key={loc.location}>
                        <td className="py-3 px-4 font-medium text-[#11131B]">{loc.location}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{loc.total}</td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#5252D4] font-semibold">
                          {loc.repeat}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-[#64748B]">
                          {loc.pending}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="lg:col-span-6 bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-[#E5E7EB]">
                <h2 className="text-base font-semibold text-[#11131B]">Recurring Issue Breakdown</h2>
              </div>
              {recurringIssues.length === 0 ? (
                <div className="p-8 text-sm text-[#64748B] text-center">
                  No recurring clusters synthesized yet.
                </div>
              ) : (
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#EAECEF] bg-[#FAFAFC] text-xs text-[#64748B]">
                      <th className="py-2.5 px-4">Issue</th>
                      <th className="py-2.5 px-4">Department</th>
                      <th className="py-2.5 px-4 text-right">Count</th>
                      <th className="py-2.5 px-4 text-right">Similarity</th>
                      <th className="py-2.5 px-4 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAECEF]">
                    {recurringIssues.map((rc) => (
                      <tr key={rc.id}>
                        <td className="py-3 px-4 font-medium text-[#11131B]">{rc.issue_title}</td>
                        <td className="py-3 px-4 text-[#525866]">{rc.department}</td>
                        <td className="py-3 px-4 text-right tabular-nums font-medium">
                          {rc.complaint_count}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#5252D4]">
                          {Math.round(rc.avg_similarity)}%
                        </td>
                        <td className="py-3 px-4 text-right">
                          <StatusBadge value={rc.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
