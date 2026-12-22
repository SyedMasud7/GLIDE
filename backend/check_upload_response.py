import uuid
import datetime
from app.models.resume import Resume
from app.api.v1.routers.resume import _resume_response

def main():
    resume = Resume(
        id=uuid.uuid4(),
        profile_id=uuid.uuid4(),
        file_name="test.pdf",
        content_type="application/pdf",
        file_size_bytes=1000,
        status="uploaded",
        uploaded_at=datetime.datetime.now()
    )
    response = _resume_response(resume)
    print("Response Dump By Alias:", response.model_dump(by_alias=True))
    print("Response Dump Default:", response.model_dump())

if __name__ == "__main__":
    main()
