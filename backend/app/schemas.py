from datetime import datetime

from pydantic import BaseModel


class NoteOut(BaseModel):
    id: int
    account_id: int
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}


class TicketOut(BaseModel):
    id: int
    account_id: int
    title: str
    description: str
    status: str
    priority: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AccountOut(BaseModel):
    id: int
    full_name: str
    email: str
    company_name: str
    segment: str
    health_status: str
    created_at: datetime

    model_config = {"from_attributes": True}


class AccountDetail(AccountOut):
    notes: list[NoteOut] = []
    tickets: list[TicketOut] = []


class SearchResult(BaseModel):
    account_id: int
    full_name: str
    email: str
    company_name: str
    segment: str
    health_status: str
    snippet: str | None = None
