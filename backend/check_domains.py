import asyncio
from app.db.session import SessionLocal
from app.models.career import CareerDomain

def main():
    db = SessionLocal()
    try:
        domains = db.query(CareerDomain.name).all()
        for d in domains:
            print(d.name)
    finally:
        db.close()

if __name__ == "__main__":
    main()
