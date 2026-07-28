from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas import ChatQuery, ChatResponse
from app.services import AssistantService
from app.routers.deps import get_current_user
from app.models import User
from typing import Optional

router = APIRouter(prefix="/api/assistant", tags=["AI Chat Assistant"])

@router.post("/query", response_model=ChatResponse)
def query_assistant(
    query: ChatQuery,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user)
):
    user_id = current_user.id if current_user else 0
    response_text = AssistantService.answer_query(db, user_id, query.message)
    return {"response": response_text}
