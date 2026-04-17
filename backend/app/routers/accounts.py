from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Account
from app.schemas import AccountDetail, AccountOut

router = APIRouter(prefix="/api/accounts", tags=["accounts"])


@router.get("", response_model=list[AccountOut])
def list_accounts(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    segment: str | None = Query(None),
    health_status: str | None = Query(None),
    db: Session = Depends(get_db),
):
    q = db.query(Account)
    if segment:
        q = q.filter(Account.segment == segment)
    if health_status:
        q = q.filter(Account.health_status == health_status)
    return q.order_by(Account.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/{account_id}", response_model=AccountDetail)
def get_account(account_id: int, db: Session = Depends(get_db)):
    account = db.query(Account).filter(Account.id == account_id).first()
    if not account:
        raise HTTPException(status_code=404, detail="Account not found")
    return account
