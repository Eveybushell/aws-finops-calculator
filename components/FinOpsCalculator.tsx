'use client';

import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import {
  AlertTriangle,
  Cpu,
  Database,
  Globe,
  HardDrive,
  RotateCcw,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import {
  BASELINE_COSTS,
  BASELINE_STATE,
  RECOMMENDED_STATE,
  COMPUTE_DISCOUNTS,
  COMPUTE_RATES,
  DB_DISCOUNTS,
  DB_RATES,
  REDIS_OPTIONS,
  calculateCosts,
  formatCurrency,
  type CalculatorState,
  type CdnModeKey,
  type ComputeInstanceKey,
  type ComputePlanKey,
  type DbInstanceKey,
  type DbPlanKey,
  type NatTopologyKey,
  type RedisOptionKey,
} from '@/lib/pricing';

export default function FinOpsCalculator() {
  const [config, setConfig] = useState<CalculatorState>(RECOMMENDED_STATE);

  const optimized = useMemo(() => calculateCosts(config), [config]);

  const monthlySavings = BASELINE_COSTS.total - optimized.total;
  const annualSavings = monthlySavings * 12;
  const savingsPct =
    BASELINE_COSTS.total > 0 ? (monthlySavings / BASELINE_COSTS.total) * 100 : 0;

  const chartData = useMemo(
    () => [
      {
        name: 'Compute',
        Baseline: Number(BASELINE_COSTS.compute.toFixed(2)),
        Optimized: Number(optimized.compute.toFixed(2)),
      },
      {
        name: 'Database & Cache',
        Baseline: Number(BASELINE_COSTS.database.toFixed(2)),
        Optimized: Number(optimized.database.toFixed(2)),
      },
      {
        name: 'Networking',
        Baseline: Number(BASELINE_COSTS.networking.toFixed(2)),
        Optimized: Number(optimized.networking.toFixed(2)),
      },
      {
        name: 'Storage',
        Baseline: Number(BASELINE_COSTS.storage.toFixed(2)),
        Optimized: Number(optimized.storage.toFixed(2)),
      },
    ],
    [optimized]
  );

  const lineItems = [
    { label: 'EC2 Compute (4 Nodes)', base: BASELINE_COSTS.compute, opt: optimized.compute },
    {
      label: 'RDS PostgreSQL (Compute + GP3)',
      base: BASELINE_COSTS.details.rdsCompute + BASELINE_COSTS.details.rdsStorage,
      opt: optimized.details.rdsCompute + optimized.details.rdsStorage,
    },
    { label: 'ElastiCache Redis', base: BASELINE_COSTS.details.redis, opt: optimized.details.redis },
    {
      label: 'NAT Gateway (Hourly + Data + IPv4)',
      base:
        BASELINE_COSTS.details.natHourly +
        BASELINE_COSTS.details.natData +
        BASELINE_COSTS.details.publicIpv4,
      opt:
        optimized.details.natHourly +
        optimized.details.natData +
        optimized.details.publicIpv4,
    },
    {
      label: 'Cross-AZ Data Transfer',
      base: BASELINE_COSTS.details.crossAz,
      opt: optimized.details.crossAz,
    },
    {
      label: 'Internet / CDN Egress (2 TB)',
      base: BASELINE_COSTS.details.egress,
      opt: optimized.details.egress,
    },
    {
      label: 'S3 Storage, Retrieval & Requests (5 TB)',
      base: BASELINE_COSTS.storage,
      opt: optimized.storage,
    },
  ];

  const update = <K extends keyof CalculatorState>(key: K, value: CalculatorState[K]) => {
    setConfig((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-8 flex flex-col gap-4 border-b border-slate-800 pb-6 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400 ring-1 ring-inset ring-emerald-500/20">
              us-east-1 Audited Pricing · 730 hrs/mo · 1 TB = 1,024 GB
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              AWS FinOps Cost Modeling &amp; Optimization Calculator
            </h1>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setConfig(RECOMMENDED_STATE)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-500"
            >
              <Sparkles className="h-4 w-4" />
              Recommended Plan (Prod-Safe)
            </button>
            <button
              type="button"
              onClick={() => setConfig(BASELINE_STATE)}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Reset to Baseline
            </button>
          </div>
        </header>

        {/* Multi-AZ Availability Guardrail */}
        {!config.dbMultiAz && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-950/50 p-4 text-red-200"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <div className="text-sm">
              <p className="font-semibold text-red-300">
                Production Availability Guardrail Triggered: Single-AZ Primary Database
              </p>
              <p className="mt-1 text-red-200/90">
                Disabling Multi-AZ removes synchronous standby replication and automatic failover.
                Use Single-AZ only for dev/staging environments—keep Multi-AZ enabled for production.
              </p>
            </div>
          </div>
        )}

        {/* Executive KPI Strip */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Audited Monthly Baseline
            </p>
            <p className="mt-2 text-2xl font-bold text-white">
              {formatCurrency(BASELINE_COSTS.total)}
            </p>
            <p className="mt-1 text-xs text-slate-400">Includes Cross-AZ NAT &amp; IPv4 fees</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Monthly Optimized Cost
            </p>
            <p className="mt-2 text-2xl font-bold text-sky-400">
              {formatCurrency(optimized.total)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {formatCurrency(optimized.total * 12)} / year projected
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total Monthly Savings
            </p>
            <p
              className={`mt-2 text-2xl font-bold ${
                monthlySavings >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {monthlySavings >= 0 ? '+' : ''}
              {formatCurrency(monthlySavings)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {formatCurrency(annualSavings)} annualized
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Percentage Saved
              </p>
              <TrendingDown className="h-4 w-4 text-emerald-400" />
            </div>
            <p
              className={`mt-2 text-2xl font-bold ${
                savingsPct >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {savingsPct.toFixed(2)}%
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.max(0, Math.min(100, savingsPct))}%` }}
              />
            </div>
          </div>
        </section>

        {/* Main Workspace: Controls + Charts/Table */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Column: Optimization Levers */}
          <div className="space-y-6 lg:col-span-5">
            {/* Compute Card */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                <Cpu className="h-5 w-5 text-sky-400" />
                <h2>1. Compute (4× EC2 Nodes)</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Instance Type (Baseline: 18% Avg CPU)
                  </label>
                  <select
                    value={config.computeInstance}
                    onChange={(e) => update('computeInstance', e.target.value as ComputeInstanceKey)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  >
                    {(Object.keys(COMPUTE_RATES) as ComputeInstanceKey[]).map((key) => (
                      <option key={key} value={key}>
                        {COMPUTE_RATES[key].label} — ${COMPUTE_RATES[key].hourly}/hr
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    Pricing Model (Multiplicative Discount)
                  </label>
                  <select
                    value={config.computePlan}
                    onChange={(e) => update('computePlan', e.target.value as ComputePlanKey)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-sky-500 focus:outline-none"
                  >
                    {(Object.keys(COMPUTE_DISCOUNTS) as ComputePlanKey[]).map((key) => (
                      <option key={key} value={key}>
                        {COMPUTE_DISCOUNTS[key].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Database & Caching Card */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                <Database className="h-5 w-5 text-indigo-400" />
                <h2>2. Database (RDS PostgreSQL) &amp; Cache</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    RDS Instance Class
                  </label>
                  <select
                    value={config.dbInstance}
                    onChange={(e) => update('dbInstance', e.target.value as DbInstanceKey)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {(Object.keys(DB_RATES) as DbInstanceKey[]).map((key) => (
                      <option key={key} value={key}>
                        {DB_RATES[key].label} — ${DB_RATES[key].singleAzHourly}/hr (1-AZ)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    RDS Commitment
                  </label>
                  <select
                    value={config.dbPlan}
                    onChange={(e) => update('dbPlan', e.target.value as DbPlanKey)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {(Object.keys(DB_DISCOUNTS) as DbPlanKey[]).map((key) => (
                      <option key={key} value={key}>
                        {DB_DISCOUNTS[key].label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5">
                  <span className="text-sm text-slate-200">Multi-AZ Standby (Prod Required)</span>
                  <input
                    type="checkbox"
                    checked={config.dbMultiAz}
                    onChange={(e) => update('dbMultiAz', e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>

                <div>
                  <div className="mb-1 flex justify-between text-xs text-slate-300">
                    <span>GP3 Provisioned IOPS (3,000 free baseline)</span>
                    <span className="font-mono text-indigo-300">
                      {config.provisionedIops.toLocaleString()} IOPS
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2000}
                    max={10000}
                    step={500}
                    value={config.provisionedIops}
                    onChange={(e) => update('provisionedIops', Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    ElastiCache for Redis (Offloads DB Reads)
                  </label>
                  <select
                    value={config.redisOption}
                    onChange={(e) => update('redisOption', e.target.value as RedisOptionKey)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
                  >
                    {(Object.keys(REDIS_OPTIONS) as RedisOptionKey[]).map((key) => (
                      <option key={key} value={key}>
                        {REDIS_OPTIONS[key].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Networking & Egress Card */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                <Globe className="h-5 w-5 text-amber-400" />
                <h2>3. Networking, NAT &amp; Egress</h2>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    NAT Gateway Topology
                  </label>
                  <select
                    value={config.natTopology}
                    onChange={(e) => update('natTopology', e.target.value as NatTopologyKey)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="single-az">Single-AZ NAT (1 GW + 50% Cross-AZ Tax)</option>
                    <option value="dual-az">Dual-AZ HA NAT (2 GWs, $0 Cross-AZ Tax)</option>
                  </select>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5">
                  <span className="text-sm text-slate-200">S3 VPC Gateway Endpoint ($0/mo)</span>
                  <input
                    type="checkbox"
                    checked={config.s3VpcEndpoint}
                    onChange={(e) => update('s3VpcEndpoint', e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                </label>

                {config.s3VpcEndpoint && (
                  <div>
                    <div className="mb-1 flex justify-between text-xs text-slate-300">
                      <span>NAT Traffic Offloaded to S3 Endpoint</span>
                      <span className="font-mono text-amber-300">{config.natOffloadPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      step={5}
                      value={config.natOffloadPct}
                      onChange={(e) => update('natOffloadPct', Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-300">
                    CloudFront CDN (2 TB Internet Egress)
                  </label>
                  <select
                    value={config.cdnMode}
                    onChange={(e) => update('cdnMode', e.target.value as CdnModeKey)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="off">Off — Direct EC2/ALB Egress ($0.09/GB)</option>
                    <option value="payg">CloudFront Pay-As-You-Go (1 TB Free + $0.085/GB)</option>
                    <option value="flat-pro">CloudFront Flat-Rate Pro ($15/mo, up to 50 TB)</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Storage Card */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="mb-4 flex items-center gap-2 text-base font-semibold text-white">
                <HardDrive className="h-5 w-5 text-emerald-400" />
                <h2>4. S3 Storage Lifecycle (5 TB)</h2>
              </div>

              <div className="space-y-4">
                <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5">
                  <span className="text-sm text-slate-200">Transition Cold Data to Standard-IA</span>
                  <input
                    type="checkbox"
                    checked={config.s3Lifecycle}
                    onChange={(e) => update('s3Lifecycle', e.target.checked)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                </label>

                {config.s3Lifecycle && (
                  <>
                    <div>
                      <div className="mb-1 flex justify-between text-xs text-slate-300">
                        <span>Data Tiered to Standard-IA ($0.0125/GB)</span>
                        <span className="font-mono text-emerald-300">{config.s3IaPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={90}
                        step={5}
                        value={config.s3IaPct}
                        onChange={(e) => update('s3IaPct', Number(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-xs text-slate-300">
                        <span>Monthly IA Retrieval Rate ($0.01/GB)</span>
                        <span className="font-mono text-emerald-300">{config.s3RetrievalPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={50}
                        step={5}
                        value={config.s3RetrievalPct}
                        onChange={(e) => update('s3RetrievalPct', Number(e.target.value))}
                        className="w-full accent-emerald-500"
                      />
                    </div>

                    <p className="text-xs text-slate-400">
                      Note: Standard-IA enforces a 128 KB minimum billable object size and 30-day
                      minimum storage duration.
                    </p>
                  </>
                )}
              </div>
            </section>
          </div>

          {/* Right Column: Chart + Breakdown Table */}
          <div className="space-y-6 lg:col-span-7">
            {/* Recharts Grouped Bar Chart */}
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-base font-semibold text-white">
                Monthly Cost Comparison by Pillar (USD)
              </h2>
              <div className="h-80 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={12}
                      tickFormatter={(v: number) => `$${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f8fafc',
                      }}
                      formatter={(value) => formatCurrency(Number(value ?? 0))}
                    />
                    <Legend />
                    <Bar dataKey="Baseline" fill="#64748b" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Optimized" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            {/* Line-Item Comparison Table */}
            <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60">
              <div className="border-b border-slate-800 px-6 py-4">
                <h2 className="text-base font-semibold text-white">Line-Item Monthly Breakdown</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-950/60 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="px-6 py-3">Service / Component</th>
                      <th className="px-4 py-3 text-right">Baseline</th>
                      <th className="px-4 py-3 text-right">Optimized</th>
                      <th className="px-6 py-3 text-right">Monthly Delta</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800">
                    {lineItems.map((item) => {
                      const delta = item.opt - item.base;
                      return (
                        <tr key={item.label} className="hover:bg-slate-800/30">
                          <td className="px-6 py-3.5 font-medium text-slate-200">{item.label}</td>
                          <td className="px-4 py-3.5 text-right font-mono text-slate-400">
                            {formatCurrency(item.base)}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono text-white">
                            {formatCurrency(item.opt)}
                          </td>
                          <td className="px-6 py-3.5 text-right font-mono">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                delta < 0
                                  ? 'bg-emerald-500/15 text-emerald-400'
                                  : delta > 0
                                  ? 'bg-amber-500/15 text-amber-300'
                                  : 'bg-slate-700/40 text-slate-400'
                              }`}
                            >
                              {delta > 0 ? '+' : ''}
                              {formatCurrency(delta)}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot className="bg-slate-950/80 font-semibold text-white">
                    <tr>
                      <td className="px-6 py-4">Total Monthly Spend</td>
                      <td className="px-4 py-4 text-right font-mono">
                        {formatCurrency(BASELINE_COSTS.total)}
                      </td>
                      <td className="px-4 py-4 text-right font-mono text-sky-400">
                        {formatCurrency(optimized.total)}
                      </td>
                      <td className="px-6 py-4 text-right font-mono text-emerald-400">
                        {optimized.total - BASELINE_COSTS.total > 0 ? '+' : ''}
                        {formatCurrency(optimized.total - BASELINE_COSTS.total)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}