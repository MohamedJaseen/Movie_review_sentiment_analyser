from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from app.database import get_db
from app.schemas import UserCreate, UserOut, Token
from app.repositories import UserRepository, AuditRepository
from app.utils.security import verify_password, create_access_token
from app.routers.deps import get_current_user
from app.models import User

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(user_in: UserCreate, db: Session = Depends(get_db)):
    # Check if username or email exists
    if UserRepository.get_by_username(db, username=user_in.username):
        raise HTTPException(status_code=400, detail="Username already registered")
    if UserRepository.get_by_email(db, email=user_in.email):
        raise HTTPException(status_code=400, detail="Email already registered")
        
    # Check if this is the first user (make them Admin)
    all_users = UserRepository.list_users(db, limit=1)
    role = "Admin" if len(all_users) == 0 else "User"
    
    user = UserRepository.create_user(db, user_in=user_in, role=role)
    AuditRepository.log_activity(
        db, 
        user_id=user.id, 
        action="REGISTER", 
        details={"username": user.username, "role": user.role}
    )
    return user

@router.post("/login", response_model=Token)
def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = UserRepository.get_by_username(db, username=form_data.username)
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect username or password"
        )
    if not user.is_active:
        raise HTTPException(status_code=400, detail="Inactive user")
        
    access_token = create_access_token(subject=user.username, role=user.role)
    
    AuditRepository.log_activity(db, user_id=user.id, action="LOGIN")
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "role": user.role,
        "username": user.username
    }

@router.get("/me", response_model=UserOut)
def read_users_me(current_user: User = Depends(get_current_user)):
    return current_user
