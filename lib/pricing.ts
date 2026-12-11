export const HOURS_PER_MONTH = 730;
export const GB_PER_TB = 1024;

export type ComputeInstanceKey = 't3.xlarge' | 't3.large' | 't4g.xlarge' | 't4g.large';
export type ComputePlanKey = 'on-demand' | 'sp-1yr' | 'sp-3yr';
export type DbInstanceKey = 'db.m5.large' | 'db.m6g.large' | 'db.t4g.large' | 'db.t4g.medium';
export type DbPlanKey = 'on-demand' | 'ri-1yr' | 'ri-3yr';
export type RedisOptionKey = 'none' | 'single-az' | 'multi-az';
export type NatTopologyKey = 'single-az' | 'dual-az';
export type CdnModeKey = 'off' | 'payg' | 'flat-pro';

export interface CalculatorState {
  computeInstance: ComputeInstanceKey;
  computePlan: ComputePlanKey;
  dbInstance: DbInstanceKey;
  dbMultiAz: boolean;
  dbPlan: DbPlanKey;
  provisionedIops: number;
  redisOption: RedisOptionKey;
  natTopology: NatTopologyKey;
  s3VpcEndpoint: boolean;
  natOffloadPct: number;
  cdnMode: CdnModeKey;
  s3Lifecycle: boolean;
  s3IaPct: number;
  s3RetrievalPct: number;
}

export interface CostBreakdown {
  compute: number;
  database: number;
  networking: number;
  storage: number;
  total: number;
  details: {
    rdsCompute: number;
    rdsStorage: number;
    redis: number;
    natHourly: number;
    natData: number;
    crossAz: number;
    publicIpv4: number;
    egress: number;
    s3Storage: number;
    s3Retrieval: number;
    s3Requests: number;
  };
}

export const COMPUTE_RATES: Record<ComputeInstanceKey, { label: string; hourly: number; specs: string }> = {
  't3.xlarge': { label: 't3.xlarge (Baseline)', hourly: 0.1664, specs: '4 vCPU, 16 GB RAM, x86' },
  't3.large': { label: 't3.large', hourly: 0.0832, specs: '2 vCPU, 8 GB RAM, x86' },
  't4g.xlarge': { label: 't4g.xlarge (Graviton)', hourly: 0.1344, specs: '4 vCPU, 16 GB RAM, ARM64' },
  't4g.large': { label: 't4g.large (Graviton)', hourly: 0.0672, specs: '2 vCPU, 8 GB RAM, ARM64' },
};

export const COMPUTE_DISCOUNTS: Record<ComputePlanKey, { label: string; multiplier: number }> = {
  'on-demand': { label: 'On-Demand (0% off)', multiplier: 1.0 },
  'sp-1yr': { label: '1-Yr Compute Savings Plan (~28% off)', multiplier: 0.72 },
  'sp-3yr': { label: '3-Yr Compute Savings Plan (~45% off)', multiplier: 0.55 },
};

export const DB_RATES: Record<DbInstanceKey, { label: string; singleAzHourly: number; specs: string }> = {
  'db.m5.large': { label: 'db.m5.large (Baseline)', singleAzHourly: 0.178, specs: '2 vCPU, 8 GB RAM, x86' },
  'db.m6g.large': { label: 'db.m6g.large (Graviton)', singleAzHourly: 0.158, specs: '2 vCPU, 8 GB RAM, ARM64' },
  'db.t4g.large': { label: 'db.t4g.large (Graviton)', singleAzHourly: 0.129, specs: '2 vCPU, 8 GB RAM, ARM64' },
  'db.t4g.medium': { label: 'db.t4g.medium (w/ Redis)', singleAzHourly: 0.065, specs: '2 vCPU, 4 GB RAM, ARM64' },
};

export const DB_DISCOUNTS: Record<DbPlanKey, { label: string; multiplier: number }> = {
  'on-demand': { label: 'On-Demand (0% off)', multiplier: 1.0 },
  'ri-1yr': { label: '1-Yr No-Upfront RI (~30% off)', multiplier: 0.70 },
  'ri-3yr': { label: '3-Yr No-Upfront RI (~48% off)', multiplier: 0.52 },
};

export const REDIS_OPTIONS: Record<RedisOptionKey, { label: string; monthly: number }> = {
  none: { label: 'None ($0/mo)', monthly: 0 },
  'single-az': { label: 'cache.t4g.small Single-AZ ($23.36/mo)', monthly: 0.032 * HOURS_PER_MONTH },
  'multi-az': { label: 'cache.t4g.small 2-Node Multi-AZ ($46.72/mo)', monthly: 0.064 * HOURS_PER_MONTH },
};

export const BASELINE_STATE: CalculatorState = {
  computeInstance: 't3.xlarge',
  computePlan: 'on-demand',
  dbInstance: 'db.m5.large',
  dbMultiAz: true,
  dbPlan: 'on-demand',
  provisionedIops: 2000,
  redisOption: 'none',
  natTopology: 'single-az',
  s3VpcEndpoint: false,
  natOffloadPct: 0,
  cdnMode: 'off',
  s3Lifecycle: false,
  s3IaPct: 0,
  s3RetrievalPct: 0,
};

export const RECOMMENDED_STATE: CalculatorState = {
  computeInstance: 't4g.large',
  computePlan: 'sp-1yr',
  dbInstance: 'db.t4g.medium',
  dbMultiAz: true,
  dbPlan: 'ri-1yr',
  provisionedIops: 2000,
  redisOption: 'multi-az',
  natTopology: 'dual-az',
  s3VpcEndpoint: true,
  natOffloadPct: 70,
  cdnMode: 'payg',
  s3Lifecycle: true,
  s3IaPct: 60,
  s3RetrievalPct: 10,
};

export function calculateCosts(state: CalculatorState): CostBreakdown {
  // 1. Compute: 4 nodes * hourly * 730 * commitment multiplier (multiplicative)
  const compute =
    4 *
    COMPUTE_RATES[state.computeInstance].hourly *
    HOURS_PER_MONTH *
    COMPUTE_DISCOUNTS[state.computePlan].multiplier;

  // 2. Database + Caching
  const azMultiplier = state.dbMultiAz ? 2 : 1;
  const rdsCompute =
    DB_RATES[state.dbInstance].singleAzHourly *
    azMultiplier *
    HOURS_PER_MONTH *
    DB_DISCOUNTS[state.dbPlan].multiplier;

  // GP3 includes 3,000 IOPS free; extra IOPS billed at $0.02/IOPS (doubled for Multi-AZ)
  const billableIops = Math.max(0, state.provisionedIops - 3000);
  const rdsStorage = 500 * 0.115 * azMultiplier + billableIops * 0.02 * azMultiplier;
  const redis = REDIS_OPTIONS[state.redisOption].monthly;
  const database = rdsCompute + rdsStorage + redis;

  // 3. Networking & Egress
  const natCount = state.natTopology === 'dual-az' ? 2 : 1;
  const natHourly = natCount * 0.045 * HOURS_PER_MONTH;
  const publicIpv4 = natCount * 0.005 * HOURS_PER_MONTH;

  const totalNatGb = 3 * GB_PER_TB; // 3,072 GB
  const effectiveOffload = state.s3VpcEndpoint ? state.natOffloadPct / 100 : 0;
  const remainingNatGb = Math.max(0, totalNatGb * (1 - effectiveOffload));
  const natData = remainingNatGb * 0.045;

  // Single-AZ NAT incurs ~$0.02/GB round-trip Cross-AZ tax on ~50% of traffic
  const crossAz = state.natTopology === 'single-az' ? remainingNatGb * 0.5 * 0.02 : 0;

  // Internet Egress (2 TB = 2,048 GB)
  const totalEgressGb = 2 * GB_PER_TB;
  let egress = 0;
  if (state.cdnMode === 'off') {
    egress = Math.max(0, totalEgressGb - 100) * 0.09; // 100 GB AWS free tier
  } else if (state.cdnMode === 'payg') {
    egress = Math.max(0, totalEgressGb - 1024) * 0.085; // 1 TB CloudFront free tier
  } else {
    egress = 15.0; // CloudFront Flat-Rate Pro (up to 50 TB)
  }

  const networking = natHourly + natData + crossAz + publicIpv4 + egress;

  // 4. S3 Storage (5 TB = 5,120 GB, 500k PUT, 2M GET)
  const totalS3Gb = 5 * GB_PER_TB;
  const iaFraction = state.s3Lifecycle ? state.s3IaPct / 100 : 0;
  const iaGb = totalS3Gb * iaFraction;
  const stdGb = totalS3Gb - iaGb;

  const s3Storage = stdGb * 0.023 + iaGb * 0.0125;
  const s3Retrieval = state.s3Lifecycle ? iaGb * (state.s3RetrievalPct / 100) * 0.01 : 0;
  const s3Requests = 500 * 0.005 + 2000 * 0.0004; // $2.50 PUT + $0.80 GET = $3.30
  const storage = s3Storage + s3Retrieval + s3Requests;

  return {
    compute,
    database,
    networking,
    storage,
    total: compute + database + networking + storage,
    details: {
      rdsCompute,
      rdsStorage,
      redis,
      natHourly,
      natData,
      crossAz,
      publicIpv4,
      egress,
      s3Storage,
      s3Retrieval,
      s3Requests,
    },
  };
}

export const BASELINE_COSTS = calculateCosts(BASELINE_STATE);

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}