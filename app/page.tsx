import type { Metadata } from 'next';
import FinOpsCalculator from '@/components/FinOpsCalculator';

export const metadata: Metadata = {
  title: 'AWS FinOps Cost Modeling & Optimization Calculator',
  description:
    'Interactive AWS cloud cost optimization calculator with audited us-east-1 pricing, NAT/Cross-AZ egress modeling, and Multi-AZ availability guardrails.',
};

export default function HomePage() {
  return <FinOpsCalculator />;
}