"""Synthetic seed data for development and demonstration.

Includes:
- Synthetic Hospitals
- Synthetic Blood Banks & Blood Inventories
- Synthetic Donors
- Real-time stock inventories
"""

from datetime import date, datetime, timedelta, timezone
from typing import Dict, Any
from sqlalchemy.orm import Session

from app.database.session import SessionLocal, init_db
from app.models.enums import BloodGroup
from app.models.hospital import Hospital
from app.models.blood_bank import BloodBank
from app.models.blood_inventory import BloodInventory
from app.models.donor import Donor


# -----------------------------------------------------------------------------
# 1. Synthetic Hospitals (3 facilities)
# -----------------------------------------------------------------------------
SYNTHETIC_HOSPITALS = [
    {
        "name": "Metro City General Hospital",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "address": "12 Medical Square, Central District, Metro City",
    },
    {
        "name": "St. Jude Emergency Care Center",
        "latitude": 28.6353,
        "longitude": 77.2250,
        "address": "88 Healthcare Boulevard, North Zone, Metro City",
    },
    {
        "name": "Sunrise Trauma & Surgical Hospital",
        "latitude": 28.5900,
        "longitude": 77.2400,
        "address": "45 Lifeline Avenue, South Extension, Metro City",
    },
]

# -----------------------------------------------------------------------------
# 2. Synthetic Blood Banks (4 facilities)
# -----------------------------------------------------------------------------
SYNTHETIC_BLOOD_BANKS = [
    {
        "name": "Red Cross Central Blood Bank",
        "latitude": 28.6180,
        "longitude": 77.2150,
        "address": "5 Humanitarian Way, Civic Center, Metro City",
    },
    {
        "name": "LifeStream Community Blood Center",
        "latitude": 28.6290,
        "longitude": 77.2100,
        "address": "23 Hope Street, West District, Metro City",
    },
    {
        "name": "CityCare Regional Transfusion Facility",
        "latitude": 28.6010,
        "longitude": 77.2300,
        "address": "77 Pulse Circle, East Sector, Metro City",
    },
    {
        "name": "Harborview Community Blood Centre",
        "latitude": 28.6070,
        "longitude": 77.1980,
        "address": "14 Civic Link, West Sector, Metro City",
    },
]

# -----------------------------------------------------------------------------
# 3. Synthetic Donors
# -----------------------------------------------------------------------------
SYNTHETIC_DONORS = [
    {
        "name": "Alex Mercer",
        "blood_group": BloodGroup.O_NEG.value,
        "latitude": 28.6150,
        "longitude": 77.2110,
        "available": True,
        "last_donation_date": date.today() - timedelta(days=120),
    },
    {
        "name": "Priya Sharma",
        "blood_group": BloodGroup.A_POS.value,
        "latitude": 28.6300,
        "longitude": 77.2200,
        "available": True,
        "last_donation_date": date.today() - timedelta(days=95),
    },
]
SYNTHETIC_DONORS.extend(
    {
        "name": f"Synthetic Demo Donor {number:02d}",
        "blood_group": list(BloodGroup)[(number - 1) % len(BloodGroup)].value,
        "latitude": 28.6000 + (number % 15) * 0.002,
        "longitude": 77.2000 + (number % 15) * 0.002,
        "available": number % 5 != 0,
        "last_donation_date": date.today() - timedelta(days=70 + number * 9),
    }
    for number in range(3, 16)
)

def seed_database(db: Session) -> Dict[str, Any]:
    """Populate database with synthetic development records."""
    summary: Dict[str, Any] = {}

    # Seed hospitals
    if db.query(Hospital).count() == 0:
        hospitals = [Hospital(**h) for h in SYNTHETIC_HOSPITALS]
        db.add_all(hospitals)
        db.commit()
        summary["hospitals_created"] = len(hospitals)

    # Seed blood banks
    if db.query(BloodBank).count() == 0:
        blood_banks = [BloodBank(**b) for b in SYNTHETIC_BLOOD_BANKS]
        db.add_all(blood_banks)
        db.commit()
        summary["blood_banks_created"] = len(blood_banks)

    if db.query(BloodInventory).count() == 0:
        today = date.today()
        inventories = [
            BloodInventory(bank_id=bank.bank_id, blood_group=group.value,
                           units_available=max(0, 4 + ((bank.bank_id + idx) % 11)),
                           expiry_date=today + timedelta(days=21 + idx))
            for bank in db.query(BloodBank).all()
            for idx, group in enumerate(BloodGroup)
        ]
        db.add_all(inventories)
        db.commit()
        summary["inventories_created"] = len(inventories)

    # Seed donors
    if db.query(Donor).count() == 0:
        donors = [Donor(**d) for d in SYNTHETIC_DONORS]
        db.add_all(donors)
        db.commit()
        summary["donors_created"] = len(donors)

    counts = {
        "hospitals": db.query(Hospital).count(),
        "blood_banks": db.query(BloodBank).count(),
        "donors": db.query(Donor).count(),
        "inventories": db.query(BloodInventory).count(),
    }
    summary.update(counts)
    summary["status"] = "success" if any(key.endswith("_created") for key in summary) else "already_seeded"
    return summary


if __name__ == "__main__":
    init_db()
    db = SessionLocal()
    try:
        results = seed_database(db)
        print("Database seeded successfully:", results)
    finally:
        db.close()
