"""Synthetic resumes for tests. Every person, employer and result is invented.

Run ``python tests/resume_samples.py`` to regenerate ``tests/fixtures/resumes``.
"""

from pathlib import Path
from xml.sax.saxutils import escape

from docx import Document
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate

FIXTURE_DIR = Path(__file__).resolve().parent / "fixtures" / "resumes"

AI_ML_ENGINEER = """Asha Example
Bengaluru, India | +91 90000 00001 | asha.example@example.test | https://github.com/example-asha
Professional Summary
Machine learning engineer focused on natural language processing and model deployment.
Technical Skills
Python, Machine Learning, Deep Learning, NLP, SQL, Statistics
Work Experience
Machine Learning Engineer | Sample Analytics Labs | Jan 2023 - Present
- Built a text classification service in Python.
- Added automated checks for training data.
Data Science Intern - Example Research Group (Jun 2022 - Dec 2022)
- Prepared datasets for deep learning experiments.
Education
B.Tech in Computer Science, Example Institute of Technology, 2022
Projects
Resume Classifier
- Compared three text classification approaches.
- https://github.com/example-asha/resume-classifier
Certifications
Example Machine Learning Certificate - Sample Provider, 2023
Achievements
Finalist, Example University Hackathon 2021"""

DATA_ANALYST = """Ravi Sample
Hyderabad, India | ravi.sample@example.test
Summary
Data analyst who turns operational data into clear reports.
Skills
SQL, Excel, Power BI, Tableau, Data Analysis, Statistics
Professional Experience
Data Analyst
Example Retail Company
March 2021 - Present
- Maintained weekly sales dashboards in Power BI.
- Wrote SQL queries for monthly reporting.
Education
B.Com in Business Analytics, Sample College, 2020
Projects
Sales Trend Dashboard
Built an interactive dashboard with a synthetic sales dataset."""

SOFTWARE_DEVELOPER = """Meera Placeholder
meera.placeholder@example.test | +91 90000 00003
Objective
Software developer interested in reliable web applications.
Technical Skills
Languages: Python, JavaScript, TypeScript
Frameworks: React, FastAPI
Databases: PostgreSQL, SQL
Employment History
Software Developer at Example Software House, 2020 - 2024
- Developed REST APIs used by an internal booking tool.
- Reviewed code and wrote automated tests.
Education
B.E. in Information Science, Example Engineering College, 2020
Certifications
Example Cloud Practitioner, Sample Provider"""

ENTRY_LEVEL_STUDENT = """Kiran Testperson
kiran.testperson@example.test
Education
B.Sc in Statistics, Example University, 2027
Skills
Excel, Statistics, Communication
Academic Projects
Survey Analysis
- Analysed responses from a class survey in Excel.
Internships
Student Intern, Example Community Library, May 2026 - Jul 2026
- Catalogued books and recorded weekly totals."""

EXPERIENCED_ENGINEER = """Devika Fictional
Pune, India | +91 90000 00005 | devika.fictional@example.test | https://github.com/example-devika
Professional Summary
Software engineer with eight years of experience building backend services.
Technical Skills
Python, Java, SQL, PostgreSQL, Docker, Kubernetes, AWS, REST APIs, Git, Linux
Work Experience
Senior Software Engineer | Sample Payments Platform | Apr 2022 - Present
- Led the move of a billing service to containers, working with
  three teams over two release cycles.
- Mentored two junior engineers.
Software Engineer | Example Logistics Systems | Jul 2019 - Mar 2022
- Built shipment tracking services in Python and PostgreSQL.
Junior Software Engineer | Fictional Web Studio | Jun 2017 - Jun 2019
- Maintained Java services and wrote automated tests.
Education
B.E. in Computer Science, Example College of Engineering, 2017
Certifications
Example Container Certificate - Sample Provider, 2024"""

DATA_SCIENCE_STUDENT = """Nikhil Madeup
Mysuru, India | nikhil.madeup@example.test
Career Objective
Final-year data science student looking for an internship.
Education
B.E. in Artificial Intelligence and Data Science, Example Institute of Engineering, 2027
Technical Skills
Python, Pandas, NumPy, scikit-learn, SQL, Statistics, Machine Learning
Projects
House Price Study
- Compared regression models on a public dataset.
Crop Yield Explorer
- Cleaned and charted ten years of synthetic yield records.
Certifications
Example Data Science Certificate, Sample Provider, 2026"""

CIVIL_ENGINEER = """Farhan Pretend
Mysuru, India | +91 90000 00011 | farhan.pretend@example.test
Career Objective
Final-year civil engineering student looking for a site role.
Education
B.E. in Civil Engineering, Example College of Engineering, 2027
Technical Skills
AutoCAD, STAAD Pro, Surveying, Construction Materials, Excel
Internships
Site Engineering Intern | Sample Constructions | Jun 2026 - Jul 2026
- Checked concrete work and kept daily site records.
Projects
Two-Storey House Design
- Calculated loads and drew the plan in AutoCAD.
Certifications
Example AutoCAD Course - Sample Provider, 2026"""

MBA_MARKETING = """Lavanya Madeup
Bengaluru, India | +91 90000 00012 | lavanya.madeup@example.test
Professional Summary
MBA student with one year of work in consumer marketing.
Skills
Market Research, Brand Management, Digital Marketing, Excel, Negotiation
Work Experience
Marketing Executive | Example Foods | Jul 2024 - Jun 2025
- Ran two product surveys and presented the results.
Education
MBA in Marketing, Sample Business School, 2027
B.Com, Example College, 2024"""

UNUSUAL_FORMATTING = """LEELA   INVENTED
leela.invented@example.test   |   Chennai

~~ TECHNICAL SKILLS ~~
Python / SQL / Tableau ; Excel
=== WORK EXPERIENCE ===
Data Analyst\tSample Travel Company\tJan 2021 – Dec 2023
• Prepared occupancy reports
◦ Checked data quality every week
=== EDUCATION ===
B.Sc in Mathematics, Example Arts College, 2020"""

BULLET_ONLY_EXPERIENCE = """Omar Pretend
omar.pretend@example.test
Skills
Excel, Communication
Experience
- Answered customer questions at a help desk.
- Recorded daily call totals in Excel.
- Trained new volunteers."""

INCOMPLETE = """Skills
Excel, Communication"""

SAMPLES = {
    "ai_ml_engineer": AI_ML_ENGINEER,
    "data_analyst": DATA_ANALYST,
    "software_developer": SOFTWARE_DEVELOPER,
    "entry_level_student": ENTRY_LEVEL_STUDENT,
    "experienced_engineer": EXPERIENCED_ENGINEER,
    "data_science_student": DATA_SCIENCE_STUDENT,
    "civil_engineer": CIVIL_ENGINEER,
    "mba_marketing": MBA_MARKETING,
    "unusual_formatting": UNUSUAL_FORMATTING,
    "bullet_only_experience": BULLET_ONLY_EXPERIENCE,
    "incomplete": INCOMPLETE,
}


def write_docx(text: str, path: Path) -> Path:
    document = Document()
    for line in text.splitlines():
        if line.startswith("- "):
            document.add_paragraph(line[2:], style="List Bullet")
        else:
            document.add_paragraph(line)
    document.save(str(path))
    return path


def write_pdf(text: str, path: Path) -> Path:
    styles = getSampleStyleSheet()
    story = [
        Paragraph(
            escape(line.replace("- ", "\u2022 ", 1) if line.startswith("- ") else line), styles["Normal"]
        )
        for line in text.splitlines()
    ]
    SimpleDocTemplate(str(path)).build(story)
    return path


if __name__ == "__main__":
    FIXTURE_DIR.mkdir(parents=True, exist_ok=True)
    for sample_name, sample_text in SAMPLES.items():
        print(write_docx(sample_text, FIXTURE_DIR / f"{sample_name}.docx"))
        print(write_pdf(sample_text, FIXTURE_DIR / f"{sample_name}.pdf"))
