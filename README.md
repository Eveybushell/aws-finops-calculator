# aws-finops-calculator

## Architecture Overview & Baseline Workload

The target architecture is a web application hosted on AWS with a baseline cost of $1,362.61 per month. The compute tier is 4 t3.xlarge On-Demand EC2 instances. This is paired with a multi-AZ RDS PostGRES database. Networking accounts for nearly 28% of the bill due to 2 TB of direct internet egress without a CDN and 3 TB of outbound traffic routed through a single-AZ NAT Gateway, which adds data processing and cross-AZ transfer fees.Finally, the application stores 5 TB of object data in S3 Standard with 2.5 million monthly API requests and no lifecycle tiering policies in place.

## Optimization Strategy Table

| Optimization Strategy | Trade-off / SLA Impact | Estimated Monthly Savings | % of Baseline Bill |
| :--- | :--- | ---: | ---: |
| **Compute Right-Sizing + Graviton + 1-Yr Savings Plan** (`4× t3.xlarge` On-Demand → `4× t4g.large` ARM64) | 1-year financial commitment; requires ARM64 compatibility testing; reduces idle CPU/RAM headroom while preserving 4-node HA footprint. | $344.61 | 25.29% |
| **DB Downsizing + 1-Yr RI + Multi-AZ Redis Cache** (`db.m5.large` → `db.t4g.medium` Multi-AZ + `cache.t4g.small` Multi-AZ) | 1-year RI commitment; adds cache invalidation complexity to app code; maintains full production Multi-AZ failover on both RDS and Redis. | $146.73 | 10.77% |
| **Dual-AZ HA NAT + S3 VPC Gateway Endpoint (70% offload) + CloudFront CDN (PAYG)** | Adds CDN cache-invalidation/TTL management; **improves** SLA by removing the Single-AZ NAT single point of failure and eliminating Cross-AZ NAT transfer fees. | $179.27 | 13.16% |
| **S3 Lifecycle Policy** (Transition 60% of 5 TB to Standard-IA, assuming 10% monthly retrieval) | Subject to Standard-IA 30-day minimum storage duration, 128 KB minimum billable object size, and `$0.01/GB` retrieval fees if cold data is accessed unexpectedly. | $29.18 | 2.14% |
| **Total Optimized Plan (Prod-Safe)** | **Baseline: $1,362.61/mo → Optimized: $662.82/mo** | **$699.79** | **51.36%** |