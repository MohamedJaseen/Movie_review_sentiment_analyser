from sqlalchemy.orm import Session
from sqlalchemy import desc
from app.models import AuditLog
from typing import List, Optional
import json

class AuditRepository:
    @staticmethod
    def log_activity(
        db: Session,
        user_id: Optional[int],
        action: str,
        details: Optional[dict] = None,
        ip_address: Optional[str] = None
    ) -> AuditLog:
        details_str = json.dumps(details) if details else None
        db_log = AuditLog(
            user_id=user_id,
            action=action,
            details=details_str,
            ip_address=ip_address
        )
        db.add(db_log)
        db.commit()
        db.refresh(db_log)
        return db_log

    @staticmethod
    def list_activities(db: Session, skip: int = 0, limit: int = 100) -> List[AuditLog]:
        return db.query(AuditLog).order_by(desc(AuditLog.created_at)).offset(skip).limit(limit).all()
