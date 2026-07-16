from fastapi import FastAPI, HTTPException, Depends, Query
import logging
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from sqlmodel import Session, select
from typing import Optional
from backend.database import get_session
from backend.models import Observation
from backend.services.analytics import QCEngine
import csv
import io


app = FastAPI(
    title="BMKG Juanda QC Dashboard API",
    description="Sistem Pemantauan Kualitas Data Meteorologi AWS — Studi Independen UNESA",
    version="1.0.0",
)


def is_qc_error(issues) -> bool:
    """Klasifikasi error: pelanggaran fisik/rule-based (Layer 1)."""
    for issue in issues:
        text = str(issue.get("issue", "")).lower()
        if any(
            kw in text
            for kw in [
                "rule-based error",
                "range error",
                "negatif",
                "inkonsistensi",
                "inconsistency",
            ]
        ):
            return True
    return False

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def read_root():
    return {
        "status": "ok",
        "message": "BMKG Juanda Quality Control Dashboard API",
        "station": "Stasiun Meteorologi Kelas I Juanda Sidoarjo",
    }


def get_filtered_records(session: Session, start_date: Optional[str], end_date: Optional[str]):
    stmt = select(Observation)
    if start_date:
        stmt = stmt.where(Observation.date >= start_date)
    if end_date:
        stmt = stmt.where(Observation.date <= end_date)
    stmt = stmt.order_by(Observation.date)
    try:
        return session.exec(stmt).all()
    except Exception as e:
        logging.error(f"DB query failed: {e}")
        return []


def get_qc_filtered_records(
    session: Session,
    start_date: Optional[str],
    end_date: Optional[str],
    status: Optional[str] = None,
    issue_parameter: Optional[str] = None
):
    records = get_filtered_records(session, start_date, end_date)
    logging.getLogger("uvicorn.access")
    logging.debug(f"get_qc_filtered_records called: start_date={start_date} end_date={end_date} status={status} issue_parameter={issue_parameter} records_before={len(records)}")

    if status is None and issue_parameter is None:
        return records

    eval_results = QCEngine.evaluate_all(records)

    # Log a short sample to help debugging and confirm eval_results mapping
    logging.info(f"Filtering: start_date={start_date} end_date={end_date} status={status!r} issue_parameter={issue_parameter!r} records_before={len(records)}")
    print(f"[DEBUG] get_qc_filtered_records: start_date={start_date} end_date={end_date} status={status!r} issue_parameter={issue_parameter!r} records_before={len(records)}", flush=True)
    for r in records[:5]:
        logging.info(f"sample id={r.id} issues_count={len(eval_results.get(r.id, []))}")
        print(f"[DEBUG] sample id={r.id} issues_count={len(eval_results.get(r.id, []))}", flush=True)

    filtered = []

    for record in records:
        issues = eval_results.get(record.id, [])
        is_error = is_qc_error(issues)
        status_ok = True

        if status:
            status_lower = status.lower()
            if status_lower == "valid":
                status_ok = len(issues) == 0
            elif status_lower == "suspect":
                status_ok = len(issues) > 0 and not is_error
            elif status_lower == "error":
                status_ok = is_error
            else:
                status_ok = True

        if not status_ok:
            continue

        # filter by issue parameter (if requested)
        if issue_parameter:
            ip = issue_parameter.lower().strip()
            # support friendly query values for common parameter names
            alias_map = {
                'kelembapan relatif': 'rhavg',
                'kelembaban relatif': 'rhavg',
                'tekanan udara': 'pressure',
                'arah angin': 'wind_direction',
                'ambient humidity': 'rhavg',
                'multivariate ml': 'multivariate ml'
            }
            ip = alias_map.get(ip, ip)
            if not any(
                ip in str(i.get("parameter", "")).lower()
                or ip in str(i.get("issue", "")).lower()
                for i in issues
            ):
                continue

        filtered.append(record)

    logging.info(f"Filtering result: records_after={len(filtered)}")
    return filtered


# ---------------------------------------------------------
# QC SUMMARY (Untuk Header Dashboard)
# ---------------------------------------------------------
@app.get("/api/qc-summary")
def get_qc_summary(
    start_date: Optional[str] = Query(None), 
    end_date: Optional[str] = Query(None), 
    status: Optional[str] = Query(None),
    issue_parameter: Optional[str] = Query(None),
    session: Session = Depends(get_session)
):
    records = get_qc_filtered_records(session, start_date, end_date, status, issue_parameter)
    if not records:
        return {"total": 0, "valid": 0, "validPct": 0, "suspect": 0, "suspectPct": 0, "error": 0, "errorPct": 0}

    total = len(records)
    valid_count = 0
    suspect_count = 0
    error_count = 0
    eval_results = QCEngine.evaluate_all(records)

    for record in records:
        issues = eval_results.get(record.id, [])
        if not issues:
            valid_count += 1
        else:
            if is_qc_error(issues):
                error_count += 1
            else:
                suspect_count += 1

    return {
        "total": total,
        "valid": valid_count,
        "validPct": round((valid_count / total) * 100, 1) if total else 0,
        "suspect": suspect_count,
        "suspectPct": round((suspect_count / total) * 100, 1) if total else 0,
        "error": error_count,
        "errorPct": round((error_count / total) * 100, 1) if total else 0,
    }


# ---------------------------------------------------------
# QC OVERVIEW (Untuk Tab Overview Pie Chart)
# ---------------------------------------------------------
@app.get("/api/qc-overview")
def get_qc_overview(
    start_date: Optional[str] = Query(None), 
    end_date: Optional[str] = Query(None), 
    status: Optional[str] = Query(None),
    issue_parameter: Optional[str] = Query(None),
    session: Session = Depends(get_session)
):
    records = get_qc_filtered_records(session, start_date, end_date, status, issue_parameter)
    if not records:
        return {"distribution": [], "trends": []}

    valid_count = 0
    suspect_count = 0
    error_count = 0

    trends = []
    
    eval_results = QCEngine.evaluate_all(records)

    for record in records:
        issues = eval_results.get(record.id, [])
        if not issues:
            valid_count += 1
            status = "VALID"
        else:
            if is_qc_error(issues):
                error_count += 1
                status = "ERROR"
            else:
                suspect_count += 1
                status = "SUSPECT"
                
        trends.append({
            "date": record.date,
            "QC_Status": status
        })

    distribution = [
        {"name": "Valid", "value": valid_count},
        {"name": "Suspect", "value": suspect_count},
        {"name": "Error", "value": error_count}
    ]

    return {
        "distribution": distribution,
        "trends": trends
    }


# ---------------------------------------------------------
# QC CHART DATA (Untuk Tab Parameter Line/Bar Charts)
# ---------------------------------------------------------
@app.get("/api/qc-chart-data")
def get_qc_chart_data(
    start_date: Optional[str] = Query(None), 
    end_date: Optional[str] = Query(None), 
    status: Optional[str] = Query(None),
    issue_parameter: Optional[str] = Query(None),
    session: Session = Depends(get_session)
):
    records = get_qc_filtered_records(session, start_date, end_date, status, issue_parameter)
    
    chart_data = []
    
    for r in records:
        chart_data.append({
            "date": r.date,
            "tmax": r.tmax,
            "tavg": r.tavg,
            "tmin": r.tmin,
            "t07": r.t07,
            "t13": r.t13,
            "t18": r.t18,
            "rh07": r.rh07,
            "rh13": r.rh13,
            "rh18": r.rh18,
            "rhavg": r.rhavg,
            "sunshine_duration": r.sunshine_duration,
            "wind_avg": r.wind_avg,
            "wind_max": r.wind_max,
            "wind_direction": r.wind_direction,
            "pressure": r.pressure,
            "rainfall": r.rainfall,
            "station_id": r.station_id
        })
        
    return chart_data


# ---------------------------------------------------------
# QC LOGS (Untuk Tab Anomaly Detail Logs)
# ---------------------------------------------------------
@app.get("/api/qc-logs")
def get_qc_logs(
    start_date: Optional[str] = Query(None), 
    end_date: Optional[str] = Query(None), 
    status: Optional[str] = Query(None),
    issue_parameter: Optional[str] = Query(None),
    session: Session = Depends(get_session)
):
    records = get_qc_filtered_records(session, start_date, end_date, status, issue_parameter)
    all_logs = []
    
    eval_results = QCEngine.evaluate_all(records)
    
    for record in records:
        issues = eval_results.get(record.id, [])
        if issues:
            is_error = is_qc_error(issues)

            def infer_rule(issue):
                issue_text = str(issue.get("issue", "")).lower()
                if "step change" in issue_text:
                    return "Step Change"
                if "persistence" in issue_text:
                    return "Persistence"
                if "spatial" in issue_text:
                    return "Spatial Consistency"
                if "z-score" in issue_text or "outlier statistik" in issue_text:
                    return "Statistical Outlier"
                if "isolation forest" in issue_text or "anomaly" in issue_text:
                    return "IsolationForest"
                if "dew point" in issue_text:
                    return "Dew Point Consistency"
                if "inkonsistensi" in issue_text or "inconsistency" in issue_text:
                    return "Internal Consistency"
                if "range" in issue_text or "nilai" in issue_text:
                    return "Range Check"
                return "Rule-Based"

            all_logs.append({
                "date": record.date,
                "station_id": record.station_id,
                "status": "error" if is_error else "suspect",
                "tmax": record.tmax,
                "tavg": record.tavg,
                "tmin": record.tmin,
                "rhavg": record.rhavg,
                "pressure": record.pressure,
                "wind_avg": record.wind_avg,
                "wind_max": record.wind_max,
                "rainfall": record.rainfall,
                "sunshine_duration": record.sunshine_duration,
                "wind_direction": record.wind_direction,
                "issues": [
                    {
                        "parameter": i.get('parameter', 'Variabel'),
                        "rule": infer_rule(i),
                        "keterangan": i.get('issue', '-'),
                        "nilai": i.get('value', '-')
                    }
                    for i in issues
                ]
            })
            
    # Urutkan dari yang terbaru
    all_logs.sort(key=lambda x: x["date"], reverse=True)
    
    return all_logs


@app.get("/api/qc-logs/export")
def export_qc_logs(
    start_date: Optional[str] = Query(None), 
    end_date: Optional[str] = Query(None), 
    status: Optional[str] = Query(None),
    issue_parameter: Optional[str] = Query(None),
    session: Session = Depends(get_session)
):
    records = get_qc_filtered_records(session, start_date, end_date, status, issue_parameter)
    eval_results = QCEngine.evaluate_all(records)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "date",
        "station_id",
        "status",
        "parameter",
        "issue",
        "value",
        "tmax",
        "tavg",
        "tmin",
        "rhavg",
        "pressure",
        "wind_avg",
        "wind_max",
        "rainfall",
        "sunshine_duration",
        "wind_direction"
    ])

    for record in records:
        issues = eval_results.get(record.id, [])
        if not issues:
            continue

        status = "error" if is_qc_error(issues) else "suspect"

        for issue in issues:
            writer.writerow([
                    record.date,
                    record.station_id,
                    status,
                    issue.get("parameter", ""),
                    issue.get("issue", ""),
                    issue.get("value", ""),
                    record.tmax,
                    record.tavg,
                    record.tmin,
                    record.rhavg,
                    record.pressure,
                    record.wind_avg,
                    record.wind_max,
                    record.rainfall,
                    record.sunshine_duration,
                    record.wind_direction
                ])

    output.seek(0)
    filename = f"qc_logs_{start_date or 'all'}_{end_date or 'all'}.csv"
    return StreamingResponse(
        output,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
