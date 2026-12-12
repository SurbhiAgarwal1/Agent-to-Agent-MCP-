"""Natural Language API Endpoint (Part 14)."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from app.database.session import get_db
from app.agents.nl_interface import NLInterfaceAgent
from app.models.user import User, UserRole
from app.auth.dependencies import require_role
from app.auth.authorization import active_hospital_ids, primary_hospital_id

router = APIRouter()


class NLRequestInput(BaseModel):
    text: str = Field(
        ...,
        description="Free-form emergency blood request description",
        json_schema_extra={"example": "We urgently need 2 units of A+ at General Hospital"},
    )


@router.post("/nl-request", tags=["Natural Language Interface"])
def process_natural_language_request(
    payload: NLRequestInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_role([UserRole.HOSPITAL_STAFF, UserRole.ADMIN])),
):
    """Parse natural language blood request, validate, coordinate, and summarize."""
    from app.agents.a2a.mode import get_execution_mode
    use_network = get_execution_mode() == "distributed"
    agent = NLInterfaceAgent(db=db, network=use_network)
    allowed = None if current_user.role == UserRole.ADMIN else active_hospital_ids(db, current_user.id)
    own_hospital = None
    if current_user.role != UserRole.ADMIN:
        own_hospital = primary_hospital_id(db, current_user.id)
        if own_hospital is None:
            from fastapi import HTTPException, status
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                                detail="Your account is not linked to a hospital. Ask an admin to link it.")
    result = agent.process_request(
        payload.text,
        current_user_id=current_user.id,
        allowed_hospital_ids=allowed,
        default_hospital_id=own_hospital,
    )
    structured_result = result.get("structured_result") or {}

    if structured_result.get("failed_at") == "AUTHORIZATION":
        from fastapi import HTTPException, status
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Active membership in the requested hospital is required.")
    if result.get("status") == "FAILED":
        from fastapi import HTTPException, status
        import os
        detail = "Natural-language request workflow could not be completed."
        if os.getenv("ENVIRONMENT", "development").lower() != "production":
            detail += f" Reason: {str(result.get('message'))[:400]}"
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=detail)
    return result
