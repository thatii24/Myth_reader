from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import AppSettings, Member
from ..schemas import AppSettingsOut, AppSettingsUpdate
from ..security import get_current_member, require_staff
from ..services.bootstrap import ensure_app_settings

router = APIRouter(prefix="/api/settings", tags=["settings"])


def _mask_key(key: str) -> str:
    clean = (key or "").strip()
    if not clean:
        return ""
    if len(clean) <= 8:
        return "•" * len(clean)
    return f"{clean[:4]}{'•' * 8}{clean[-4:]}"


def _settings_to_out(row: AppSettings) -> AppSettingsOut:
    return AppSettingsOut(
        library_name=row.library_name,
        default_membership_plan=row.default_membership_plan,
        auto_expire_memberships=row.auto_expire_memberships,
        progress_calculation_mode=row.progress_calculation_mode,
        scanner_default_dpi=row.scanner_default_dpi,
        scanner_auto_enhance=row.scanner_auto_enhance,
        scanner_output_format=row.scanner_output_format,
        ai_provider=row.ai_provider,
        ai_enhance_model=row.ai_enhance_model,
        ai_cover_model=row.ai_cover_model,
        ai_cover_style=row.ai_cover_style,
        openai_api_key_masked=_mask_key(row.openai_api_key),
        gemini_api_key_masked=_mask_key(row.gemini_api_key),
        replicate_api_key_masked=_mask_key(row.replicate_api_key),
        has_openai_key=bool((row.openai_api_key or "").strip()),
        has_gemini_key=bool((row.gemini_api_key or "").strip()),
        has_replicate_key=bool((row.replicate_api_key or "").strip()),
        storage_dir=row.storage_dir,
        auto_lock_minutes=row.auto_lock_minutes,
        default_theme=row.default_theme,
        updated_at=row.updated_at,
    )


@router.get("", response_model=AppSettingsOut)
def get_app_settings(
    _: Member = Depends(get_current_member),
    db: Session = Depends(get_db),
):
    row = ensure_app_settings(db)
    return _settings_to_out(row)


@router.put("", response_model=AppSettingsOut)
def update_app_settings(
    payload: AppSettingsUpdate,
    _: Member = Depends(require_staff),
    db: Session = Depends(get_db),
):
    row = ensure_app_settings(db)
    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        if value is not None:
            setattr(row, field, value)
    db.commit()
    db.refresh(row)
    return _settings_to_out(row)
