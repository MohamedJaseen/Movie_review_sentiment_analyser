from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.database import get_db
from app.schemas import UserOut, UserUpdate
from app.repositories import UserRepository, AuditRepository
from app.routers.deps import get_current_admin
from app.models import User

router = APIRouter(prefix="/api/users", tags=["User Management"])

@router.get("/", response_model=List[UserOut])
def get_users(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    return UserRepository.list_users(db, skip=skip, limit=limit)

@router.put("/{id}", response_model=UserOut)
def update_user_status(
    id: int,
    user_update: UserUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    user = UserRepository.get_by_id(db, id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
        
    # Prevent self modifications of role/is_active to secure primary admin
    if user.id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot alter your own Admin status or roles.")
        
    updated_user = UserRepository.update_user(db, user, user_update.model_dump(exclude_none=True))
    
    AuditRepository.log_activity(
        db,
        user_id=current_admin.id,
        action="UPDATE_USER",
        details={"target_user_id": user.id, "changes": user_update.model_dump(exclude_none=True)}
    )
    
    return updated_user
