"""
Seed script for Ticket Manager.
Generates ~8,000 accounts, ~20,000 notes, ~20,000 tickets.

Usage:
    python seed/seed.py
    DATABASE_URL=postgresql://... python seed/seed.py
"""

import os
import random
import sys
from datetime import datetime, timedelta

from faker import Faker
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.models import Account, Note, Ticket  # noqa: E402
from app.database import Base  # noqa: E402

fake = Faker()
Faker.seed(42)
random.seed(42)

DATABASE_URL = os.environ.get(
    "DATABASE_URL",
    "postgresql://postgres:postgres@localhost:5432/ticketmanager",
)

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

NUM_ACCOUNTS = 8_000
NUM_NOTES = 20_000
NUM_TICKETS = 20_000

SEGMENTS = ["smb", "smb", "mid-market", "enterprise"]  # weighted
HEALTH_STATUSES = ["healthy", "healthy", "at-risk", "churned"]  # weighted

TICKET_STATUSES = ["open", "open", "in_progress", "resolved", "closed"]
TICKET_PRIORITIES = ["low", "medium", "medium", "high", "critical"]

# High-signal keyword phrases woven into content
SIGNAL_PHRASES = [
    "billing issue",
    "outage",
    "refund request",
    "enterprise renewal",
    "contract expiry",
    "churn risk",
    "SLA breach",
    "escalation needed",
    "onboarding blocked",
    "feature request",
    "data migration",
    "security concern",
    "downtime incident",
    "support backlog",
    "expansion opportunity",
]

# Recurring domain patterns for email-domain matching tests
SPECIAL_DOMAINS = [
    "northstar.io",
    "northstar.io",  # intentional repeats to create density
    "northstar.io",
    "apexcloud.com",
    "apexcloud.com",
    "veridian.co",
]

COMMON_DOMAINS = [
    "gmail.com", "yahoo.com", "outlook.com", "hotmail.com",
    "company.com", "corp.net", "enterprise.io", "business.co",
]

COMPANY_SUFFIXES = ["Inc", "LLC", "Corp", "Group", "Solutions", "Technologies", "Systems", "Partners"]

# Names that should appear multiple times (overlapping name test)
OVERLAPPING_NAMES = [
    ("Jamie", "Chen"),
    ("Alex", "Rivera"),
    ("Jordan", "Kim"),
    ("Morgan", "Patel"),
    ("Taylor", "Johnson"),
    ("Casey", "Williams"),
]


def random_past_date(days_back: int = 730) -> datetime:
    delta = timedelta(days=random.randint(0, days_back), hours=random.randint(0, 23))
    return datetime.utcnow() - delta


def generate_email(full_name: str, domain: str) -> str:
    parts = full_name.lower().split()
    formats = [
        f"{parts[0]}.{parts[-1]}@{domain}",
        f"{parts[0][0]}{parts[-1]}@{domain}",
        f"{parts[0]}_{parts[-1]}@{domain}",
        f"{parts[0]}@{domain}",
    ]
    return random.choice(formats)


def pick_domain(idx: int) -> str:
    # First 200 accounts use special domains for density
    if idx < 200:
        return random.choice(SPECIAL_DOMAINS)
    if idx < 400:
        return random.choice(SPECIAL_DOMAINS + COMMON_DOMAINS)
    return fake.domain_name() if random.random() < 0.3 else random.choice(COMMON_DOMAINS)


def generate_note_content() -> str:
    # Mix structured notes with signal phrases
    templates = [
        "Called with {contact} today. {signal}. Next steps: {next}.",
        "Internal note: {signal}. Team flagged this as {urgency}.",
        "Customer reported {signal}. Assigned to {team} team for review.",
        "QBR notes: account is showing signs of {signal}. {follow_up}.",
        "Escalation log: {signal}. Customer sentiment is {sentiment}.",
        "Follow-up from last week — {signal} still unresolved. {action}.",
        "{signal}. Impact: {impact}. Resolution target: {date}.",
    ]

    phrase = random.choice(SIGNAL_PHRASES)
    t = random.choice(templates)
    note = t.format(
        contact=fake.name(),
        signal=phrase,
        next=fake.sentence(nb_words=6),
        urgency=random.choice(["high priority", "medium risk", "low concern", "critical"]),
        team=random.choice(["support", "engineering", "customer success", "sales"]),
        follow_up=fake.sentence(nb_words=8),
        sentiment=random.choice(["negative", "neutral", "positive", "frustrated"]),
        action=fake.sentence(nb_words=7),
        impact=fake.sentence(nb_words=5),
        date=fake.date_this_year().isoformat(),
    )
    # Optionally append extra sentences
    if random.random() < 0.4:
        note += " " + fake.sentence()
    return note


def generate_ticket_title() -> str:
    prefix_with_phrase = [
        "Billing issue: {detail}",
        "Outage report: {detail}",
        "Refund request — {detail}",
        "Enterprise renewal discussion: {detail}",
        "Feature request: {detail}",
        "Bug: {detail}",
        "Question about {detail}",
        "Follow-up: {detail}",
        "SLA breach — {detail}",
        "Cannot access {detail}",
        "Data migration issue: {detail}",
    ]
    no_phrase = [
        "Login problem",
        "API rate limit exceeded",
        "Export not working",
        "Dashboard loading slowly",
        "Integration broken",
        "Email notifications not sending",
        "Account settings unresponsive",
        "Sync failure",
        "Permission denied error",
    ]
    if random.random() < 0.55:
        t = random.choice(prefix_with_phrase)
        return t.format(detail=fake.sentence(nb_words=4).rstrip("."))
    return random.choice(no_phrase)


def generate_ticket_description(title: str) -> str:
    lines = [
        f"Customer reported: {fake.sentence()}",
        f"Details: {fake.paragraph(nb_sentences=2)}",
    ]
    if random.random() < 0.4:
        lines.append(f"Related to: {random.choice(SIGNAL_PHRASES)}.")
    if random.random() < 0.3:
        lines.append(f"Steps to reproduce: {fake.sentence()}")
    return "\n".join(lines)


def build_accounts() -> list[dict]:
    accounts = []
    used_emails: set[str] = set()

    # Inject overlapping names spread throughout the dataset
    overlap_positions = random.sample(range(NUM_ACCOUNTS), len(OVERLAPPING_NAMES) * 4)
    overlap_map: dict[int, tuple[str, str]] = {}
    for i, name_pair in enumerate(OVERLAPPING_NAMES):
        for pos in overlap_positions[i * 4:(i + 1) * 4]:
            overlap_map[pos] = name_pair

    for idx in range(NUM_ACCOUNTS):
        if idx in overlap_map:
            first, last = overlap_map[idx]
        else:
            first = fake.first_name()
            last = fake.last_name()
        full_name = f"{first} {last}"

        domain = pick_domain(idx)
        email = generate_email(full_name, domain)
        # Deduplicate emails
        attempts = 0
        while email in used_emails and attempts < 10:
            email = f"{fake.user_name()}{random.randint(1, 999)}@{domain}"
            attempts += 1
        used_emails.add(email)

        company = f"{fake.company().split(',')[0]} {random.choice(COMPANY_SUFFIXES)}"

        accounts.append({
            "full_name": full_name,
            "email": email,
            "company_name": company,
            "segment": random.choice(SEGMENTS),
            "health_status": random.choice(HEALTH_STATUSES),
            "created_at": random_past_date(730),
        })

    return accounts


def main():
    print(f"Connecting to {DATABASE_URL!r}...")
    engine = create_engine(DATABASE_URL, pool_pre_ping=True)
    Base.metadata.create_all(bind=engine)
    Session = sessionmaker(bind=engine)

    with Session() as session:
        # Wipe existing data
        print("Clearing existing data...")
        session.execute(text("TRUNCATE accounts, notes, tickets RESTART IDENTITY CASCADE"))
        session.commit()

        # Accounts
        print(f"Seeding {NUM_ACCOUNTS} accounts...")
        account_dicts = build_accounts()
        account_objs = [Account(**d) for d in account_dicts]
        session.bulk_save_objects(account_objs, return_defaults=True)
        session.flush()

        account_ids = [a.id for a in session.query(Account.id).all()]
        print(f"  Inserted {len(account_ids)} accounts.")

        # Notes
        print(f"Seeding {NUM_NOTES} notes...")
        notes = []
        for _ in range(NUM_NOTES):
            notes.append(Note(
                account_id=random.choice(account_ids),
                content=generate_note_content(),
                created_at=random_past_date(500),
            ))
        session.bulk_save_objects(notes)
        session.flush()
        print(f"  Inserted {NUM_NOTES} notes.")

        # Tickets
        print(f"Seeding {NUM_TICKETS} tickets...")
        tickets = []
        for _ in range(NUM_TICKETS):
            title = generate_ticket_title()
            tickets.append(Ticket(
                account_id=random.choice(account_ids),
                title=title,
                description=generate_ticket_description(title),
                status=random.choice(TICKET_STATUSES),
                priority=random.choice(TICKET_PRIORITIES),
                created_at=random_past_date(500),
            ))
        session.bulk_save_objects(tickets)
        session.commit()
        print(f"  Inserted {NUM_TICKETS} tickets.")

    print("Seed complete.")


if __name__ == "__main__":
    main()
