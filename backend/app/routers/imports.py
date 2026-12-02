import uuid
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from app.auth.dependencies import get_current_user
from app.adapters import get_adapter
from app.services.cost_calculator import CostCalculator
from app.services.alert_service import AlertService
from app.models.usage import UsageRecordCreate, DataSource, AuthenticityType
from app.models.import_log import ImportLogResponse
from app.database import get_database

router = APIRouter(prefix="/api/import", tags=["Data Import"])

@router.post("/csv", response_model=ImportLogResponse)
async def import_csv(
    file: UploadFile = File(...),
    provider_id: str = Form(...),
    project_id: Optional[str] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    contents = await file.read()
    text = contents.decode("utf-8", errors="ignore")
    
    adapter = get_adapter(provider_id)
    records = adapter.parse_export(text, file.filename, extra_meta={"project_id": project_id, "provider_id": provider_id})
    
    return await _process_and_save_records(
        records=records,
        user_id=current_user["_id"],
        filename=file.filename,
        file_type="CSV",
        provider_id=provider_id
    )

@router.post("/json", response_model=ImportLogResponse)
async def import_json(
    file: UploadFile = File(...),
    provider_id: str = Form(...),
    project_id: Optional[str] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    contents = await file.read()
    text = contents.decode("utf-8", errors="ignore")
    
    adapter = get_adapter(provider_id)
    records = adapter.parse_export(text, file.filename, extra_meta={"project_id": project_id, "provider_id": provider_id})
    
    return await _process_and_save_records(
        records=records,
        user_id=current_user["_id"],
        filename=file.filename,
        file_type="JSON",
        provider_id=provider_id
    )

@router.post("/manual")
async def create_manual_usage(record: UsageRecordCreate, current_user: dict = Depends(get_current_user)):
    db = get_database()
    # Calculate cost dynamically if not provided
    if not record.calculated_cost or record.calculated_cost == 0.0:
        record.calculated_cost = await CostCalculator.calculate_cost(
            model_id=record.model_id,
            input_tokens=record.input_tokens,
            output_tokens=record.output_tokens,
            cached_input_tokens=record.cached_input_tokens,
            cache_creation_tokens=record.cache_creation_tokens,
            timestamp=record.timestamp
        )
        
    rec_id = str(uuid.uuid4())
    doc = record.model_dump()
    doc["_id"] = rec_id
    doc["user_id"] = current_user["_id"]
    doc["total_tokens"] = record.input_tokens + record.output_tokens + record.cached_input_tokens + record.cache_creation_tokens
    
    await db.usage_records.insert_one(doc)
    await AlertService.evaluate_user_budgets(current_user["_id"])
    return {**doc, "id": rec_id}

@router.post("/scan-logs")
async def scan_local_logs(
    provider_id: str = Form("antigravity"),
    path: str = Form(...),
    project_id: Optional[str] = Form(None),
    current_user: dict = Depends(get_current_user)
):
    adapter = get_adapter(provider_id)
    records = adapter.parse_local_logs(path, extra_meta={"project_id": project_id})
    
    return await _process_and_save_records(
        records=records,
        user_id=current_user["_id"],
        filename=path,
        file_type="LOG",
        provider_id=provider_id
    )

@router.get("/history", response_model=List[ImportLogResponse])
async def get_import_history(current_user: dict = Depends(get_current_user)):
    db = get_database()
    history = await db.import_history.find({"user_id": current_user["_id"]}).sort("imported_at", -1).to_list(50)
    return [
        ImportLogResponse(
            id=h["_id"],
            user_id=h["user_id"],
            filename=h["filename"],
            file_type=h["file_type"],
            provider_id=h.get("provider_id"),
            rows_parsed=h["rows_parsed"],
            records_inserted=h["records_inserted"],
            duplicates_skipped=h["duplicates_skipped"],
            errors_encountered=h["errors_encountered"],
            error_details=h.get("error_details"),
            imported_at=h["imported_at"]
        ) for h in history
    ]

async def _process_and_save_records(
    records: List[UsageRecordCreate],
    user_id: str,
    filename: str,
    file_type: str,
    provider_id: str
) -> ImportLogResponse:
    db = get_database()
    inserted = 0
    duplicates = 0
    errors = 0
    error_list = []
    
    for r in records:
        try:
            # Check duplicate hash
            if r.raw_payload_hash:
                exists = await db.usage_records.find_one({"raw_payload_hash": r.raw_payload_hash, "user_id": user_id})
                if exists:
                    duplicates += 1
                    continue
                    
            # Compute dynamic cost if missing
            if not r.calculated_cost or r.calculated_cost == 0.0:
                r.calculated_cost = await CostCalculator.calculate_cost(
                    model_id=r.model_id,
                    input_tokens=r.input_tokens,
                    output_tokens=r.output_tokens,
                    cached_input_tokens=r.cached_input_tokens,
                    cache_creation_tokens=r.cache_creation_tokens,
                    timestamp=r.timestamp
                )
                
            doc = r.model_dump()
            doc["_id"] = str(uuid.uuid4())
            doc["user_id"] = user_id
            await db.usage_records.insert_one(doc)
            inserted += 1
        except Exception as e:
            errors += 1
            error_list.append(str(e))
            
    # Trigger alert evaluation after batch insertion
    await AlertService.evaluate_user_budgets(user_id)
    
    log_id = str(uuid.uuid4())
    log_doc = {
        "_id": log_id,
        "user_id": user_id,
        "filename": filename,
        "file_type": file_type,
        "provider_id": provider_id,
        "rows_parsed": len(records),
        "records_inserted": inserted,
        "duplicates_skipped": duplicates,
        "errors_encountered": errors,
        "error_details": error_list[:10],
        "imported_at": datetime.utcnow()
    }
    await db.import_history.insert_one(log_doc)
    
    return ImportLogResponse(
        id=log_id,
        user_id=user_id,
        filename=filename,
        file_type=file_type,
        provider_id=provider_id,
        rows_parsed=len(records),
        records_inserted=inserted,
        duplicates_skipped=duplicates,
        errors_encountered=errors,
        error_details=error_list[:10],
        imported_at=log_doc["imported_at"]
    )
