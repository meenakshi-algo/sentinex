"""Load telemetry and GRC entities from PostgreSQL."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from typing import Any

from app.db import get_connection
from risk_engine.fair import AssetInput, FindingInput
from risk_engine.optimizer import InvestmentOption


@dataclass
class DbControl:
    id: str
    name: str
    effectiveness_score: float
    framework_mapping: dict[str, list[str]]
    ccm_status: str


@dataclass
class DbInvestment:
    id: str
    name: str
    cost: float
    ale_reduction: float
    rosi: float


def _avg_control_effectiveness(cur) -> float:
    cur.execute("SELECT COALESCE(AVG(effectiveness_score), 70.0) FROM controls")
    (score,) = cur.fetchone()
    return float(score)


def load_asset_inputs(cur) -> list[AssetInput]:
    avg_control = _avg_control_effectiveness(cur)
    cur.execute(
        """
        SELECT id, name, criticality_score, business_unit
        FROM assets
        ORDER BY criticality_score DESC
        """
    )
    assets = cur.fetchall()

    cur.execute(
        """
        SELECT asset_id, finding_type, severity, cvss_score, exploit_status
        FROM findings
        """
    )
    findings_by_asset: dict[str, list[FindingInput]] = {}
    for asset_id, _ftype, severity, cvss, exploit in cur.fetchall():
        key = str(asset_id)
        findings_by_asset.setdefault(key, []).append(
            FindingInput(
                cvss_score=float(cvss),
                exploit_status=exploit,
                severity=severity,
            )
        )

    return [
        AssetInput(
            asset_id=str(asset_id),
            name=name,
            criticality_score=float(criticality),
            business_unit=business_unit,
            findings=findings_by_asset.get(str(asset_id), []),
            control_effectiveness=avg_control,
        )
        for asset_id, name, criticality, business_unit in assets
    ]


def load_controls(cur) -> list[DbControl]:
    cur.execute(
        """
        SELECT id, name, effectiveness_score, framework_mapping, ccm_status
        FROM controls
        ORDER BY name
        """
    )
    controls: list[DbControl] = []
    for cid, name, eff, mapping, ccm in cur.fetchall():
        if isinstance(mapping, str):
            mapping = json.loads(mapping)
        controls.append(
            DbControl(
                id=str(cid),
                name=name,
                effectiveness_score=float(eff),
                framework_mapping=mapping,
                ccm_status=ccm,
            )
        )
    return controls


def load_investments(cur) -> list[InvestmentOption]:
    cur.execute(
        """
        SELECT id, name, cost, projected_ale_reduction, rosi
        FROM investments
        ORDER BY rosi DESC
        """
    )
    return [
        InvestmentOption(
            id=str(iid),
            name=name,
            cost=float(cost),
            ale_reduction=float(reduction),
        )
        for iid, name, cost, reduction, _rosi in cur.fetchall()
    ]


def count_critical_findings(cur) -> int:
    cur.execute(
        "SELECT COUNT(*) FROM findings WHERE severity IN ('critical', 'high')"
    )
    (count,) = cur.fetchone()
    return int(count)


def load_dependency_graph(cur) -> tuple[list[dict[str, Any]], list[dict[str, str]]]:
    cur.execute(
        "SELECT id, name, criticality_score, business_unit FROM assets"
    )
    nodes = [
        {
            "id": str(aid),
            "name": name,
            "criticality_score": float(crit),
            "business_unit": bu,
        }
        for aid, name, crit, bu in cur.fetchall()
    ]
    cur.execute(
        """
        SELECT parent_asset_id, child_asset_id
        FROM asset_dependencies
        """
    )
    edges = [
        {"source": str(src), "target": str(tgt)}
        for src, tgt in cur.fetchall()
    ]
    return nodes, edges


def load_evidence_feed(cur, limit: int = 20) -> list[dict[str, Any]]:
    cur.execute(
        """
        SELECT e.id, e.control_id, c.name, e.timestamp, e.effectiveness_score, e.source
        FROM control_evidence e
        JOIN controls c ON c.id = e.control_id
        ORDER BY e.timestamp DESC
        LIMIT %s
        """,
        (limit,),
    )
    return [
        {
            "id": str(eid),
            "control_id": str(cid),
            "control_name": cname,
            "timestamp": ts,
            "effectiveness_score": float(score),
            "source": source,
        }
        for eid, cid, cname, ts, score, source in cur.fetchall()
    ]


def load_risk_acceptances(cur) -> list[dict[str, Any]]:
    cur.execute(
        """
        SELECT id, description, owner, approval_chain, expiry_date, status, created_at
        FROM risk_acceptances
        ORDER BY created_at DESC
        """
    )
    rows = []
    for rid, desc, owner, chain, expiry, status, created in cur.fetchall():
        if isinstance(chain, str):
            chain = json.loads(chain)
        rows.append(
            {
                "id": str(rid),
                "description": desc,
                "owner": owner,
                "approval_chain": chain,
                "expiry_date": expiry,
                "status": status,
                "created_at": created,
            }
        )
    return rows


def insert_risk_acceptance(cur, payload: dict[str, Any]) -> dict[str, Any]:
    cur.execute(
        """
        INSERT INTO risk_acceptances
            (description, owner, approval_chain, expiry_date, status)
        VALUES (%s, %s, %s::jsonb, %s, %s)
        RETURNING id, created_at
        """,
        (
            payload["description"],
            payload["owner"],
            json.dumps(payload["approval_chain"]),
            payload["expiry_date"],
            payload["status"],
        ),
    )
    rid, created = cur.fetchone()
    return {
        **payload,
        "id": str(rid),
        "created_at": created,
    }


def driver_scores_from_findings(cur) -> dict[str, float]:
    """Map finding types to the six SHAP driver buckets."""
    cur.execute("SELECT finding_type, severity, COUNT(*) FROM findings GROUP BY finding_type, severity")
    buckets = {
        "unpatched_cves": 0.0,
        "third_party_access": 0.0,
        "iam_sprawl": 0.0,
        "legacy_interfaces": 0.0,
        "phishing_susceptible_endpoints": 0.0,
        "cloud_misconfiguration": 0.0,
    }
    severity_weight = {"critical": 4.0, "high": 3.0, "medium": 2.0, "low": 1.0}
    mapping = {
        "Unpatched CVE": "unpatched_cves",
        "Third-Party Integration Gap": "third_party_access",
        "Overprivileged Service Account": "iam_sprawl",
        "Missing MFA Enforcement": "iam_sprawl",
        "Legacy API Interface": "legacy_interfaces",
        "Phishing-Susceptible Endpoint": "phishing_susceptible_endpoints",
        "Misconfigured S3 Bucket": "cloud_misconfiguration",
        "Cloud Storage Misconfiguration": "cloud_misconfiguration",
        "Default Credentials": "iam_sprawl",
        "Exposed Admin Interface": "legacy_interfaces",
    }

    for finding_type, severity, count in cur.fetchall():
        bucket = mapping.get(finding_type, "unpatched_cves")
        buckets[bucket] += count * severity_weight.get(severity, 1.0)

    max_score = max(buckets.values()) if buckets.values() else 1.0
    return {
        key: round(min(100.0, (val / max(max_score, 1.0)) * 85 + 15), 1)
        for key, val in buckets.items()
    }
