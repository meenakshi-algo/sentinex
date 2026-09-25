"""Generate and seed synthetic BFSI cyber-risk data into PostgreSQL."""

from __future__ import annotations

import json
import random
import sys
import uuid
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_ROOT))

from app.db import get_connection  # noqa: E402

random.seed(26105)

# ---------------------------------------------------------------------------
# Asset catalog — 14 BFSI assets with criticality and business units
# ---------------------------------------------------------------------------
ASSET_SPECS: list[dict] = [
    {"name": "Core Banking Switch", "criticality_score": 98.0, "business_unit": "Retail Banking"},
    {"name": "Payment Gateway API", "criticality_score": 95.0, "business_unit": "Payments"},
    {"name": "IAM Directory", "criticality_score": 92.0, "business_unit": "Identity & Access"},
    {"name": "Customer Data Lake", "criticality_score": 88.0, "business_unit": "Data & Analytics"},
    {"name": "Vendor VPN Gateway", "criticality_score": 75.0, "business_unit": "Third Party Risk"},
    {"name": "Mobile Banking Backend", "criticality_score": 90.0, "business_unit": "Digital Banking"},
    {"name": "CI/CD Pipeline", "criticality_score": 82.0, "business_unit": "DevOps"},
    {"name": "Branch Network Core", "criticality_score": 85.0, "business_unit": "Infrastructure"},
    {"name": "HR Systems", "criticality_score": 70.0, "business_unit": "Corporate Services"},
    {"name": "SWIFT Messaging Gateway", "criticality_score": 93.0, "business_unit": "Treasury"},
    {"name": "Fraud Detection Engine", "criticality_score": 87.0, "business_unit": "Risk Management"},
    {"name": "ATM Switch Network", "criticality_score": 80.0, "business_unit": "Retail Banking"},
    {"name": "Email Security Gateway", "criticality_score": 78.0, "business_unit": "Infrastructure"},
    {"name": "Backup & DR Site", "criticality_score": 86.0, "business_unit": "Infrastructure"},
]

# parent_name -> [child_names]  (parent depends on child — choke points have high fan-in)
DEPENDENCY_EDGES: dict[str, list[str]] = {
    "Mobile Banking Backend": ["Payment Gateway API", "IAM Directory", "Fraud Detection Engine"],
    "Payment Gateway API": ["Core Banking Switch", "IAM Directory"],
    "Core Banking Switch": ["IAM Directory", "Backup & DR Site"],
    "Branch Network Core": ["Core Banking Switch", "IAM Directory", "Branch Network Core"],
    "ATM Switch Network": ["Core Banking Switch", "Payment Gateway API"],
    "SWIFT Messaging Gateway": ["Core Banking Switch", "IAM Directory"],
    "Fraud Detection Engine": ["Customer Data Lake", "Payment Gateway API"],
    "Customer Data Lake": ["IAM Directory", "Backup & DR Site"],
    "CI/CD Pipeline": ["IAM Directory", "Vendor VPN Gateway"],
    "Vendor VPN Gateway": ["IAM Directory"],
    "HR Systems": ["IAM Directory"],
    "Email Security Gateway": ["IAM Directory"],
    "Backup & DR Site": ["Branch Network Core"],
}

# Fix self-reference typo in Branch Network Core
DEPENDENCY_EDGES["Branch Network Core"] = ["Core Banking Switch", "IAM Directory"]

FINDING_TYPES = [
    "Unpatched CVE",
    "Misconfigured S3 Bucket",
    "Weak TLS Configuration",
    "Exposed Admin Interface",
    "Default Credentials",
    "Missing MFA Enforcement",
    "Overprivileged Service Account",
    "SQL Injection Vector",
    "Outdated SSL Certificate",
    "Open RDP Port",
    "Phishing-Susceptible Endpoint",
    "Legacy API Interface",
    "Cloud Storage Misconfiguration",
    "Third-Party Integration Gap",
    "Insufficient Logging",
]

SOURCE_TOOLS = [
    "Qualys VMDR",
    "Tenable.io",
    "Wiz CNAPP",
    "CrowdStrike Falcon",
    "Microsoft Defender",
    "Splunk ES",
    "Snyk",
    "Checkmarx",
    "Nessus",
    "Rapid7 InsightVM",
]

EXPLOIT_STATUSES = [
    "Active Exploit",
    "PoC Available",
    "No Known Exploit",
    "Unknown",
]

SEVERITY_WEIGHTS = [
    ("critical", 0.05),
    ("high", 0.15),
    ("medium", 0.40),
    ("low", 0.40),
]

CONTROL_SPECS: list[dict] = [
    {
        "name": "MFA",
        "effectiveness_score": 82.0,
        "ccm_status": "Implemented",
        "framework_mapping": {
            "ISO 27001": ["A.9.4.2", "A.9.2.1"],
            "NIST CSF": ["PR.AC-7", "PR.AC-1"],
            "RBI CSF": ["ID.AM-1", "PR.AC-5"],
            "SEBI CSCRF": ["CC6.1", "CC6.2"],
        },
    },
    {
        "name": "EDR",
        "effectiveness_score": 76.5,
        "ccm_status": "Implemented",
        "framework_mapping": {
            "ISO 27001": ["A.12.2.1", "A.12.6.1"],
            "NIST CSF": ["DE.CM-1", "RS.MI-1"],
            "RBI CSF": ["DE.CM-4", "RS.RP-1"],
            "SEBI CSCRF": ["CC7.1", "CC7.2"],
        },
    },
    {
        "name": "PAM",
        "effectiveness_score": 68.0,
        "ccm_status": "Partial",
        "framework_mapping": {
            "ISO 27001": ["A.9.2.3", "A.9.4.1"],
            "NIST CSF": ["PR.AC-4", "PR.PT-3"],
            "RBI CSF": ["PR.AC-4", "PR.DS-5"],
            "SEBI CSCRF": ["CC6.3", "CC6.7"],
        },
    },
    {
        "name": "Patch Management",
        "effectiveness_score": 71.0,
        "ccm_status": "Implemented",
        "framework_mapping": {
            "ISO 27001": ["A.12.6.1", "A.14.2.2"],
            "NIST CSF": ["PR.IP-12", "DE.CM-8"],
            "RBI CSF": ["PR.IP-12", "DE.CM-3"],
            "SEBI CSCRF": ["CC7.4", "CC8.1"],
        },
    },
    {
        "name": "Vendor Risk Assessment",
        "effectiveness_score": 64.5,
        "ccm_status": "Partial",
        "framework_mapping": {
            "ISO 27001": ["A.15.1.1", "A.15.2.1"],
            "NIST CSF": ["ID.SC-1", "ID.SC-2"],
            "RBI CSF": ["ID.SC-1", "ID.SC-4"],
            "SEBI CSCRF": ["CC9.2", "CC2.3"],
        },
    },
    {
        "name": "DLP",
        "effectiveness_score": 73.5,
        "ccm_status": "Implemented",
        "framework_mapping": {
            "ISO 27001": ["A.13.2.1", "A.8.2.3"],
            "NIST CSF": ["PR.DS-5", "PR.DS-2"],
            "RBI CSF": ["PR.DS-1", "PR.DS-6"],
            "SEBI CSCRF": ["CC6.7", "CC6.8"],
        },
    },
]

INVESTMENT_SPECS: list[dict] = [
    {"name": "Enterprise MFA Rollout", "cost": 450_000, "projected_ale_reduction": 1_200_000},
    {"name": "EDR Agent Deployment (Remaining Endpoints)", "cost": 320_000, "projected_ale_reduction": 890_000},
    {"name": "PAM Vault Upgrade", "cost": 280_000, "projected_ale_reduction": 750_000},
    {"name": "Accelerated Patch SLA Program", "cost": 180_000, "projected_ale_reduction": 620_000},
    {"name": "Third-Party Risk Platform", "cost": 150_000, "projected_ale_reduction": 410_000},
    {"name": "Cloud DLP Expansion", "cost": 220_000, "projected_ale_reduction": 530_000},
    {"name": "Legacy API Decommissioning", "cost": 390_000, "projected_ale_reduction": 980_000},
    {"name": "Security Awareness Training", "cost": 95_000, "projected_ale_reduction": 280_000},
]

EVIDENCE_SOURCES = [
    "CCM Automated Scan",
    "Internal Audit",
    "Penetration Test Report",
    "SOC 2 Type II Assessment",
    "GRC Platform Sync",
    "Continuous Control Monitoring",
]

RISK_ACCEPTANCE_SPECS: list[dict] = [
    {
        "description": "Legacy SWIFT interface on messaging gateway — migration deferred to Q3",
        "owner": "CISO Office",
        "approval_chain": ["Security Architect", "CRO", "CISO"],
        "expiry_date": date.today() + timedelta(days=90),
        "status": "approved",
    },
    {
        "description": "Temporary vendor VPN exception for payment processor integration",
        "owner": "Third Party Risk",
        "approval_chain": ["Vendor Risk Manager", "CISO"],
        "expiry_date": date.today() + timedelta(days=45),
        "status": "pending",
    },
    {
        "description": "Unpatched CVE on isolated DR site test environment",
        "owner": "Infrastructure",
        "approval_chain": ["IT Director", "CISO"],
        "expiry_date": date.today() + timedelta(days=30),
        "status": "approved",
    },
]


def weighted_severity() -> str:
    roll = random.random()
    cumulative = 0.0
    for severity, weight in SEVERITY_WEIGHTS:
        cumulative += weight
        if roll <= cumulative:
            return severity
    return "low"


def cvss_for_severity(severity: str) -> float:
    ranges = {
        "critical": (9.0, 10.0),
        "high": (7.0, 8.9),
        "medium": (4.0, 6.9),
        "low": (0.1, 3.9),
    }
    low, high = ranges[severity]
    return round(random.uniform(low, high), 1)


def exploit_for_severity(severity: str) -> str:
    if severity == "critical":
        return random.choice(["Active Exploit", "PoC Available"])
    if severity == "high":
        return random.choice(["Active Exploit", "PoC Available", "No Known Exploit"])
    return random.choice(EXPLOIT_STATUSES)


def clear_tables(cur) -> None:
    tables = [
        "control_evidence",
        "findings",
        "asset_dependencies",
        "risk_acceptances",
        "investments",
        "controls",
        "assets",
    ]
    for table in tables:
        cur.execute(f"TRUNCATE TABLE {table} RESTART IDENTITY CASCADE;")


def seed_assets(cur) -> dict[str, uuid.UUID]:
    asset_ids: dict[str, uuid.UUID] = {}
    for spec in ASSET_SPECS:
        asset_id = uuid.uuid4()
        asset_ids[spec["name"]] = asset_id
        cur.execute(
            """
            INSERT INTO assets (id, name, criticality_score, business_unit)
            VALUES (%s, %s, %s, %s)
            """,
            (str(asset_id), spec["name"], spec["criticality_score"], spec["business_unit"]),
        )
    return asset_ids


def seed_dependencies(cur, asset_ids: dict[str, uuid.UUID]) -> int:
    count = 0
    for parent_name, children in DEPENDENCY_EDGES.items():
        parent_id = asset_ids[parent_name]
        for child_name in children:
            child_id = asset_ids[child_name]
            cur.execute(
                """
                INSERT INTO asset_dependencies (parent_asset_id, child_asset_id)
                VALUES (%s, %s)
                ON CONFLICT DO NOTHING
                """,
                (str(parent_id), str(child_id)),
            )
            count += 1
    return count


def seed_findings(cur, asset_ids: dict[str, uuid.UUID], total: int = 300) -> dict[str, int]:
    asset_list = list(asset_ids.values())
    asset_names = list(asset_ids.keys())
    # Weight findings toward higher-criticality assets
    weights = []
    for spec in ASSET_SPECS:
        weights.append(spec["criticality_score"])

    severity_counts: dict[str, int] = {s: 0 for s, _ in SEVERITY_WEIGHTS}
    now = datetime.now(timezone.utc)

    for _ in range(total):
        asset_name = random.choices(asset_names, weights=weights, k=1)[0]
        asset_id = asset_ids[asset_name]
        severity = weighted_severity()
        severity_counts[severity] += 1
        finding_type = random.choice(FINDING_TYPES)
        cvss = cvss_for_severity(severity)
        source = random.choice(SOURCE_TOOLS)
        exploit = exploit_for_severity(severity)
        ts = now - timedelta(days=random.randint(0, 364), hours=random.randint(0, 23))

        cur.execute(
            """
            INSERT INTO findings
                (id, asset_id, finding_type, severity, cvss_score, source_tool, timestamp, exploit_status)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                str(uuid.uuid4()),
                str(asset_id),
                finding_type,
                severity,
                cvss,
                source,
                ts,
                exploit,
            ),
        )

    return severity_counts


def seed_controls(cur) -> dict[str, uuid.UUID]:
    control_ids: dict[str, uuid.UUID] = {}
    for spec in CONTROL_SPECS:
        control_id = uuid.uuid4()
        control_ids[spec["name"]] = control_id
        cur.execute(
            """
            INSERT INTO controls (id, name, effectiveness_score, framework_mapping, ccm_status)
            VALUES (%s, %s, %s, %s::jsonb, %s)
            """,
            (
                str(control_id),
                spec["name"],
                spec["effectiveness_score"],
                json.dumps(spec["framework_mapping"]),
                spec["ccm_status"],
            ),
        )
    return control_ids


def seed_control_evidence(cur, control_ids: dict[str, uuid.UUID], per_control: int = 5) -> int:
    now = datetime.now(timezone.utc)
    count = 0
    for name, control_id in control_ids.items():
        base_score = next(c["effectiveness_score"] for c in CONTROL_SPECS if c["name"] == name)
        for i in range(per_control):
            drift = random.uniform(-8.0, 5.0)
            score = max(40.0, min(98.0, base_score + drift))
            ts = now - timedelta(days=i * 14 + random.randint(0, 3))
            cur.execute(
                """
                INSERT INTO control_evidence
                    (id, control_id, timestamp, effectiveness_score, source)
                VALUES (%s, %s, %s, %s, %s)
                """,
                (
                    str(uuid.uuid4()),
                    str(control_id),
                    ts,
                    round(score, 1),
                    random.choice(EVIDENCE_SOURCES),
                ),
            )
            count += 1
    return count


def seed_investments(cur) -> int:
    for spec in INVESTMENT_SPECS:
        rosi = round(spec["projected_ale_reduction"] / spec["cost"], 4)
        cur.execute(
            """
            INSERT INTO investments (id, name, cost, projected_ale_reduction, rosi)
            VALUES (%s, %s, %s, %s, %s)
            """,
            (
                str(uuid.uuid4()),
                spec["name"],
                spec["cost"],
                spec["projected_ale_reduction"],
                rosi,
            ),
        )
    return len(INVESTMENT_SPECS)


def seed_risk_acceptances(cur) -> int:
    for spec in RISK_ACCEPTANCE_SPECS:
        cur.execute(
            """
            INSERT INTO risk_acceptances
                (id, description, owner, approval_chain, expiry_date, status)
            VALUES (%s, %s, %s, %s::jsonb, %s, %s)
            """,
            (
                str(uuid.uuid4()),
                spec["description"],
                spec["owner"],
                json.dumps(spec["approval_chain"]),
                spec["expiry_date"],
                spec["status"],
            ),
        )
    return len(RISK_ACCEPTANCE_SPECS)


def print_summary(cur) -> None:
    queries = {
        "assets": "SELECT COUNT(*) FROM assets",
        "asset_dependencies": "SELECT COUNT(*) FROM asset_dependencies",
        "findings": "SELECT COUNT(*) FROM findings",
        "controls": "SELECT COUNT(*) FROM controls",
        "control_evidence": "SELECT COUNT(*) FROM control_evidence",
        "investments": "SELECT COUNT(*) FROM investments",
        "risk_acceptances": "SELECT COUNT(*) FROM risk_acceptances",
    }
    print("\n=== Seed summary ===")
    for label, sql in queries.items():
        cur.execute(sql)
        (count,) = cur.fetchone()
        print(f"  {label}: {count}")

    cur.execute(
        """
        SELECT severity, COUNT(*) AS cnt
        FROM findings
        GROUP BY severity
        ORDER BY CASE severity
            WHEN 'critical' THEN 1
            WHEN 'high' THEN 2
            WHEN 'medium' THEN 3
            ELSE 4
        END
        """
    )
    print("\n  Findings by severity:")
    for severity, cnt in cur.fetchall():
        print(f"    {severity}: {cnt}")

    cur.execute(
        """
        SELECT a.name, COUNT(d.child_asset_id) AS fan_in
        FROM assets a
        JOIN asset_dependencies d ON a.id = d.child_asset_id
        GROUP BY a.name
        ORDER BY fan_in DESC
        LIMIT 3
        """
    )
    print("\n  Top dependency choke points (fan-in):")
    for name, fan_in in cur.fetchall():
        print(f"    {name}: {fan_in} dependents")


def main() -> None:
    with get_connection() as conn:
        with conn.cursor() as cur:
            clear_tables(cur)
            asset_ids = seed_assets(cur)
            dep_count = seed_dependencies(cur, asset_ids)
            severity_counts = seed_findings(cur, asset_ids, total=300)
            control_ids = seed_controls(cur)
            evidence_count = seed_control_evidence(cur, control_ids)
            investment_count = seed_investments(cur)
            acceptance_count = seed_risk_acceptances(cur)

            print("Seed complete.")
            print(f"  Assets: {len(asset_ids)}")
            print(f"  Dependencies: {dep_count}")
            print(f"  Findings: 300 (critical={severity_counts['critical']}, "
                  f"high={severity_counts['high']}, medium={severity_counts['medium']}, "
                  f"low={severity_counts['low']})")
            print(f"  Controls: {len(control_ids)}")
            print(f"  Control evidence entries: {evidence_count}")
            print(f"  Investments: {investment_count}")
            print(f"  Risk acceptances: {acceptance_count}")

            print_summary(cur)


if __name__ == "__main__":
    main()
