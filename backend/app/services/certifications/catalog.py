"""Certifications from official provider pages, for every career in GLIDE.

Every page was opened on ``CATALOG_REVIEWED_AT``. A price is given only when the
page states one. ``skills`` are the main skills GLIDE links to a certification, not
the provider's own list.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime

CATALOG_REVIEWED_AT = datetime(2026, 12, 22, tzinfo=UTC)

EXAM = "official_source_linked; verify current availability before purchase"
COURSE = "course completion certificate, not a proctored exam; verify before enrolling"

# How much earlier knowledge each level expects, from 0 (none) to 1.
LEVELS = {"beginner": 0.0, "foundation": 0.0, "early career": 0.4, "associate": 0.5, "professional": 0.9}


@dataclass(frozen=True)
class CertificationEntry:
    name: str
    provider: str
    official_url: str
    level: str
    skills: tuple[str, ...]
    career_slugs: tuple[str, ...]
    prerequisite: str
    price: float | None = None
    currency: str | None = None
    estimated_hours: int | None = None
    exam_status: str = EXAM


def _cert(name, provider, url, level, skills, careers, prerequisite, price=None, currency="USD", hours=None):
    return CertificationEntry(
        name,
        provider,
        url,
        level,
        tuple(skills.split(", ")),
        tuple(dict.fromkeys(careers.split())),
        prerequisite,
        price,
        currency if price is not None else None,
        hours,
    )


def _course(name, provider, url, skills, careers, note="No prior experience is stated as needed.", **details):
    entry = _cert(name, provider, url, "beginner", skills, careers, note, **details)
    return CertificationEntry(**{**entry.__dict__, "exam_status": COURSE})


SEE_PAGE = "See the official page for who can apply."
AWS = "https://aws.amazon.com/certification/"
GCP = "https://cloud.google.com/learn/certification/"
MSL = "https://learn.microsoft.com/en-us/credentials/certifications/"
ASQ = "https://www.asq.org/cert/"
CRS = "https://www.coursera.org/professional-certificates/"
SPEC = "https://www.coursera.org/specializations/"
LRN = "https://www.coursera.org/learn/"
HUB = "https://academy.hubspot.com/courses/"
ADSK = "https://www.autodesk.com/certification/all-certifications/"
CAMB = "https://www.cambridgeenglish.org/educators-organisations/professional-development/teaching-qualifications/"
COMPTIA = "https://www.comptia.org/en-us/certifications/"

_AI = (
    "ai-ml-engineer machine-learning-engineer deep-learning-engineer data-scientist computer-vision-engineer"
)
_GENAI = "generative-ai-engineer ai-automation-engineer nlp-engineer ai-content-creator ai-ml-engineer"
_DEV = "software-developer backend-developer full-stack-developer mobile-app-developer software-test-engineer"
_CLOUD = "cloud-engineer devops-engineer backend-developer network-engineer cybersecurity-analyst"
_CIVIL = (
    "civil-engineer civil-design-engineer structural-engineer site-engineer quantity-surveyor"
    " transportation-engineer geotechnical-engineer"
)
_MECH = (
    "mechanical-engineer mechanical-design-engineer manufacturing-engineer automotive-engineer"
    " aerospace-engineer aeronautical-design-engineer robotics-engineer"
)
_ELEC = "electrical-engineer power-systems-engineer embedded-systems-engineer vlsi-engineer renewable-energy-engineer"
_ENG = (
    f"{_CIVIL} {_MECH} {_ELEC} chemical-engineer environmental-engineer industrial-engineer"
    " quality-engineer biomedical-engineer"
)
_BUSINESS = (
    "project-manager business-analyst management-consultant product-manager operations-coordinator"
    " supply-chain-analyst procurement-specialist"
)
_FINANCE = (
    "financial-analyst accountant auditor tax-consultant cost-accountant investment-analyst banking-associate"
)
_MARKETING = (
    "marketing-specialist brand-manager market-research-analyst business-development-executive"
    " sales-operations-analyst content-writer public-relations-specialist"
)
_PEOPLE = "hr-specialist talent-acquisition-specialist learning-and-development-specialist"
_CARE = (
    "registered-nurse physiotherapist dietitian counselling-psychologist social-worker pharmacist"
    " medical-laboratory-technologist"
)
_SCIENCE = "biotechnologist microbiologist chemist research-assistant"

CERTIFICATIONS: tuple[CertificationEntry, ...] = (
    # Artificial intelligence and data
    _cert(
        "Professional Machine Learning Engineer",
        "Google Cloud",
        GCP + "machine-learning-engineer",
        "professional",
        "Machine Learning, Python, Cloud Computing, MLOps",
        _AI,
        "Recommended hands-on cloud and ML experience; provider states no formal prerequisite.",
        200,
        hours=40,
    ),
    _cert(
        "AWS Certified Machine Learning Engineer - Associate",
        "Amazon Web Services",
        AWS + "certified-machine-learning-engineer-associate/",
        "associate",
        "Machine Learning, Cloud Computing, MLOps, Python",
        _AI,
        "Provider describes the target candidate as having practical AI/ML experience.",
        150,
        hours=30,
    ),
    _cert(
        "AWS Certified AI Practitioner",
        "Amazon Web Services",
        AWS + "certified-ai-practitioner/",
        "foundation",
        "Artificial Intelligence, Machine Learning, Generative AI, Cloud Computing",
        f"{_AI} {_GENAI} business-analyst product-manager",
        "Foundational level; see the official page for the target candidate.",
        100,
    ),
    _cert(
        "NVIDIA-Certified Associate: Generative AI LLMs",
        "NVIDIA",
        "https://www.nvidia.com/en-us/learn/certification/generative-ai-llm-associate/",
        "associate",
        "Generative AI, LLMs, Prompt Engineering, Deep Learning",
        f"{_GENAI} deep-learning-engineer computer-vision-engineer",
        "Basic understanding of generative AI and large language models.",
        125,
        hours=24,
    ),
    _cert(
        "Generative AI Leader",
        "Google Cloud",
        GCP + "generative-ai-leader",
        "foundation",
        "Generative AI, Prompt Engineering, Artificial Intelligence",
        f"{_GENAI} product-manager management-consultant",
        SEE_PAGE,
        99,
    ),
    _cert(
        "Microsoft Certified: Azure AI Cloud Developer Associate",
        "Microsoft",
        MSL + "azure-ai-cloud-developer-associate/",
        "associate",
        "Artificial Intelligence, Python, Cloud Computing, MLOps",
        "ai-ml-engineer generative-ai-engineer ai-automation-engineer",
        "Azure development and AI solution implementation experience are recommended by the provider.",
        hours=30,
    ),
    # Microsoft's Azure Data Scientist Associate and Azure AI Fundamentals are left out
    # on purpose: their official pages state a retirement.
    _cert(
        "Databricks Certified Machine Learning Associate",
        "Databricks",
        "https://www.databricks.com/learn/certification/machine-learning-associate",
        "associate",
        "Machine Learning, Python",
        "data-scientist machine-learning-engineer",
        "None; the provider recommends 6+ months of hands-on experience with the exam tasks.",
        200,
    ),
    _course(
        "IBM AI Engineering Professional Certificate",
        "IBM on Coursera",
        CRS + "ai-engineer",
        "Machine Learning, Deep Learning, Python, PyTorch, Computer Vision",
        f"{_AI} computer-vision-engineer nlp-engineer",
        SEE_PAGE,
    ),
    _course(
        "Deep Learning Specialization",
        "DeepLearning.AI on Coursera",
        "https://www.coursera.org/specializations/deep-learning",
        "Deep Learning, Neural Networks, Computer Vision, NLP, TensorFlow",
        f"{_AI} computer-vision-engineer nlp-engineer",
        SEE_PAGE,
    ),
    _course(
        "IBM Data Science Professional Certificate",
        "IBM on Coursera",
        CRS + "ibm-data-science",
        "Python, SQL, Data Analysis, Machine Learning",
        "data-scientist data-analyst economist research-assistant",
        "No prior experience required, according to the official page.",
        hours=160,
    ),
    _course(
        "Google Data Analytics Professional Certificate",
        "Google on Coursera",
        CRS + "google-data-analytics",
        "Data Analysis, SQL, Tableau, Excel",
        "data-analyst business-analyst market-research-analyst economist policy-analyst research-assistant"
        " public-health-specialist sales-operations-analyst supply-chain-analyst transportation-engineer",
    ),
    _course(
        "IBM Data Analyst Professional Certificate",
        "IBM on Coursera",
        CRS + "ibm-data-analyst",
        "Data Analysis, Excel, SQL, Python",
        "data-analyst financial-analyst market-research-analyst",
    ),
    _course(
        "Google Business Intelligence Professional Certificate",
        "Google on Coursera",
        CRS + "google-business-intelligence",
        "Data Analysis, SQL, Tableau",
        "data-analyst business-analyst",
        SEE_PAGE,
    ),
    _cert(
        "Microsoft Certified: Power BI Data Analyst Associate",
        "Microsoft",
        MSL + "data-analyst-associate/",
        "associate",
        "Power BI, Data Analysis",
        "data-analyst business-analyst financial-analyst economist operations-coordinator quantity-surveyor"
        " supply-chain-analyst sales-operations-analyst industrial-engineer",
        SEE_PAGE,
    ),
    _cert(
        "CompTIA Data+",
        "CompTIA",
        COMPTIA + "data/",
        "early career",
        "Data Analysis, Statistics",
        "data-scientist data-analyst",
        "The provider recommends 18-24 months in a data analyst or similar job role.",
    ),
    # Cloud, networks and security
    _cert(
        "AWS Certified Cloud Practitioner",
        "Amazon Web Services",
        AWS + "certified-cloud-practitioner/",
        "foundation",
        "Cloud Computing, AWS",
        f"{_CLOUD} {_DEV} ai-automation-engineer",
        "Foundational level; see the official page for the target candidate.",
        100,
    ),
    _cert(
        "AWS Certified Solutions Architect - Associate",
        "Amazon Web Services",
        AWS + "certified-solutions-architect-associate/",
        "associate",
        "AWS, Cloud Computing, Networking",
        "cloud-engineer devops-engineer",
        SEE_PAGE,
        150,
    ),
    _cert(
        "AWS Certified Developer - Associate",
        "Amazon Web Services",
        AWS + "certified-developer-associate/",
        "associate",
        "AWS, Cloud Computing, CI/CD",
        "backend-developer full-stack-developer devops-engineer software-developer",
        SEE_PAGE,
        150,
    ),
    _cert(
        "Microsoft Certified: Azure Fundamentals",
        "Microsoft",
        MSL + "azure-fundamentals/",
        "foundation",
        "Cloud Computing",
        f"{_CLOUD} software-developer",
        "Beginner level, according to the official page.",
    ),
    _cert(
        "Associate Cloud Engineer",
        "Google Cloud",
        GCP + "cloud-engineer",
        "associate",
        "Cloud Computing, Linux, Kubernetes",
        "cloud-engineer devops-engineer",
        SEE_PAGE,
        125,
    ),
    _cert(
        "Certified Kubernetes Administrator (CKA)",
        "Linux Foundation",
        "https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/",
        "professional",
        "Kubernetes, Docker, Linux",
        "devops-engineer cloud-engineer",
        "Intermediate level, according to the official page.",
        445,
    ),
    _cert(
        "Linux Foundation Certified System Administrator (LFCS)",
        "Linux Foundation",
        "https://training.linuxfoundation.org/certification/linux-foundation-certified-sysadmin-lfcs/",
        "associate",
        "Linux, Networking",
        "devops-engineer cloud-engineer network-engineer embedded-systems-engineer",
        "Intermediate level, according to the official page.",
        445,
    ),
    _cert(
        "Terraform Associate",
        "HashiCorp",
        "https://developer.hashicorp.com/certifications/infrastructure-automation",
        "associate",
        "Automation, Cloud Computing, CI/CD",
        "devops-engineer cloud-engineer",
        SEE_PAGE,
    ),
    _cert(
        "CCNA",
        "Cisco",
        "https://www.cisco.com/site/us/en/learn/training-certifications/certifications/enterprise/ccna/index.html",
        "associate",
        "Networking, Cybersecurity, Automation",
        "network-engineer cybersecurity-analyst",
        "A new exam version is released on 3 February 2027, according to the official page.",
    ),
    _cert(
        "CompTIA Network+",
        "CompTIA",
        COMPTIA + "network/",
        "early career",
        "Networking",
        "network-engineer cybersecurity-analyst",
        "The provider recommends 9 to 12 months of hands-on experience.",
    ),
    _cert(
        "CompTIA Security+",
        "CompTIA",
        COMPTIA + "security/",
        "early career",
        "Cybersecurity, Risk Management, Networking",
        "cybersecurity-analyst network-engineer",
        SEE_PAGE,
    ),
    _cert(
        "Certified in Cybersecurity (CC)",
        "ISC2",
        "https://www.isc2.org/certifications/cc",
        "foundation",
        "Cybersecurity, Networking",
        "cybersecurity-analyst network-engineer compliance-officer",
        "No work experience required, according to the official page.",
    ),
    _course(
        "Google Cybersecurity Professional Certificate",
        "Google on Coursera",
        CRS + "google-cybersecurity",
        "Cybersecurity, Linux, Python, SQL",
        "cybersecurity-analyst",
    ),
    # Software
    _cert(
        "PCEP - Certified Entry-Level Python Programmer",
        "Python Institute",
        "https://pythoninstitute.org/pcep",
        "foundation",
        "Python",
        f"{_DEV} data-analyst ai-ml-engineer data-scientist robotics-engineer",
        "Entry level, according to the official page.",
    ),
    _cert(
        "PCAP - Certified Associate Python Programmer",
        "Python Institute",
        "https://pythoninstitute.org/pcap",
        "associate",
        "Python",
        "software-developer backend-developer data-scientist machine-learning-engineer ai-automation-engineer",
        SEE_PAGE,
    ),
    _cert(
        "Certified Tester Foundation Level (CTFL)",
        "ISTQB",
        "https://istqb.org/certifications/certified-tester-foundation-level-ctfl-v4-0/",
        "foundation",
        "Software Testing",
        "software-test-engineer software-developer",
        SEE_PAGE,
    ),
    _course(
        "Meta Front-End Developer Professional Certificate",
        "Meta on Coursera",
        CRS + "meta-front-end-developer",
        "JavaScript, React, HTML, CSS",
        "full-stack-developer software-developer ux-designer",
    ),
    _course(
        "Meta Back-End Developer Professional Certificate",
        "Meta on Coursera",
        CRS + "meta-back-end-developer",
        "Python, SQL, REST APIs, Git",
        "backend-developer full-stack-developer",
    ),
    _course(
        "Meta Android Developer Professional Certificate",
        "Meta on Coursera",
        CRS + "meta-android-developer",
        "Mobile App Development, Kotlin, Git",
        "mobile-app-developer",
    ),
    # Engineering
    _cert(
        "Autodesk Certified Professional in AutoCAD for Design and Drafting",
        "Autodesk",
        ADSK + "autocad-design-drafting-professional",
        "professional",
        "AutoCAD, CAD",
        f"{_CIVIL} architect interior-designer mechanical-engineer",
        "The page says about 400 to 1,200 hours of AutoCAD experience are typically needed.",
    ),
    _cert(
        "Autodesk Certified Professional in Civil 3D for Infrastructure Design",
        "Autodesk",
        ADSK + "civil-3d-infrastructure-design-professional",
        "professional",
        "CAD, Civil Engineering, Transportation Planning",
        "civil-design-engineer civil-engineer transportation-engineer",
        SEE_PAGE,
    ),
    _cert(
        "Autodesk Certified Professional in Revit for Structural Design",
        "Autodesk",
        ADSK + "revit-structural-design-professional",
        "professional",
        "BIM, Structural Analysis, CAD",
        "structural-engineer civil-design-engineer",
        SEE_PAGE,
    ),
    _cert(
        "Autodesk Certified Professional in Revit for Architectural Design",
        "Autodesk",
        ADSK + "revit-architectural-design-professional",
        "professional",
        "BIM, Architectural Design, 3D Modelling",
        "architect interior-designer",
        SEE_PAGE,
    ),
    _cert(
        "Autodesk Certified Professional in Inventor for Mechanical Design",
        "Autodesk",
        ADSK + "inventor-mechanical-design-professional",
        "professional",
        "CAD, Mechanical Engineering",
        "mechanical-engineer mechanical-design-engineer automotive-engineer manufacturing-engineer",
        SEE_PAGE,
    ),
    _cert(
        "SOLIDWORKS Design Associate (CSWA)",
        "SOLIDWORKS",
        "https://www.solidworks.com/certifications/cswa-design-associate",
        "associate",
        "SolidWorks, CAD",
        f"{_MECH} biomedical-engineer industrial-engineer",
        "3-hour exam with a 70% pass mark, according to the official page.",
    ),
    _cert(
        "Certified MATLAB Associate",
        "MathWorks",
        "https://www.mathworks.com/learn/training/certification.html",
        "associate",
        "MATLAB",
        f"{_ELEC} robotics-engineer aerospace-engineer aeronautical-design-engineer automotive-engineer"
        " chemical-engineer biomedical-engineer",
        "The provider recommends completing one of its MATLAB courses first.",
    ),
    _cert(
        "FE Exam (Fundamentals of Engineering)",
        "NCEES",
        "https://ncees.org/exams/fe-exam/",
        "early career",
        "Civil Engineering, Mechanical Engineering, Electrical Engineering, Chemical Engineering, Problem Solving",
        _ENG,
        "For final-year students and recent graduates. First step to a United States engineering licence.",
        225,
    ),
    _cert(
        "OSHA Outreach Training Program (10-hour and 30-hour cards)",
        "United States Department of Labor",
        "https://www.osha.gov/training/outreach",
        "beginner",
        "Health and Safety, Construction Management",
        f"{_CIVIL} {_MECH} chemical-engineer industrial-engineer electrical-engineer",
        "Taught by authorised trainers. A completion card, not a licence.",
        hours=30,
    ),
    _cert(
        "NEBOSH International General Certificate",
        "NEBOSH",
        "https://www.nebosh.org.uk/qualifications/international-general-certificate-in-occupational-health-and-safety",
        "foundation",
        "Health and Safety, Risk Management",
        f"{_CIVIL} chemical-engineer manufacturing-engineer environmental-engineer chemist industrial-engineer"
        " environmental-consultant quality-engineer power-systems-engineer biotechnologist food-technologist"
        " microbiologist medical-laboratory-technologist",
        SEE_PAGE,
    ),
    _cert(
        "LEED Green Associate",
        "U.S. Green Building Council",
        "https://www.usgbc.org/credentials/leed-green-associate",
        "foundation",
        "Environmental Assessment, Construction Materials, Architectural Design, Renewable Energy",
        f"{_CIVIL} architect interior-designer environmental-engineer environmental-consultant"
        " renewable-energy-engineer",
        "The page lists a lower fee of US$100 for students.",
        250,
    ),
    _cert(
        "PV Associate Program",
        "NABCEP",
        "https://www.nabcep.org/certifications/associate-program/",
        "associate",
        "Renewable Energy, Electrical Engineering",
        "renewable-energy-engineer electrical-engineer power-systems-engineer",
        SEE_PAGE,
    ),
    _cert(
        "IPC Certification for electronics",
        "IPC",
        "https://certification.ipc.org/",
        "early career",
        "PCB Design, Quality Control",
        "embedded-systems-engineer vlsi-engineer electrical-engineer biomedical-engineer",
        SEE_PAGE,
    ),
    _cert(
        "Esri Technical Certification",
        "Esri",
        "https://www.esri.com/en-us/training/certification",
        "foundation",
        "GIS, Data Analysis",
        "transportation-engineer environmental-consultant environmental-engineer agronomist"
        " public-health-specialist geotechnical-engineer",
        "Foundation exams suit 0-2 years of experience, according to the official page.",
    ),
    # Quality and operations
    _cert(
        "Six Sigma Yellow Belt",
        "ASQ",
        ASQ + "six-sigma-yellow-belt",
        "foundation",
        "Six Sigma, Quality Control, Problem Solving",
        "manufacturing-engineer industrial-engineer quality-engineer chemist microbiologist food-technologist"
        " biotechnologist medical-laboratory-technologist operations-coordinator mechanical-engineer"
        " chemical-engineer pharmacist",
        SEE_PAGE,
        434,
    ),
    _cert(
        "Six Sigma Green Belt",
        "ASQ",
        ASQ + "six-sigma-green-belt",
        "professional",
        "Six Sigma, Quality Control, Statistics, Lean Manufacturing",
        "manufacturing-engineer industrial-engineer quality-engineer operations-coordinator"
        " management-consultant hospital-administrator supply-chain-analyst",
        SEE_PAGE,
        483,
    ),
    _cert(
        "Certified Quality Engineer",
        "ASQ",
        ASQ + "quality-engineer",
        "professional",
        "Quality Control, Statistics, Manufacturing Processes, Regulatory Compliance",
        "quality-engineer manufacturing-engineer biomedical-engineer food-technologist",
        SEE_PAGE,
        550,
    ),
    # Business and management
    _cert(
        "Certified Associate in Project Management (CAPM)",
        "Project Management Institute",
        "https://www.pmi.org/certifications/certified-associate-capm",
        "foundation",
        "Project Management, Agile, Business Analysis",
        f"{_BUSINESS} {_CIVIL} architect event-manager hospital-administrator instructional-designer"
        " policy-analyst mechanical-engineer electrical-engineer hr-specialist interior-designer"
        " industrial-engineer",
        "No experience required, according to the official page.",
    ),
    _course(
        "Google Project Management Professional Certificate",
        "Google on Coursera",
        CRS + "google-project-management",
        "Project Management, Agile, Stakeholder Management, Communication",
        f"{_BUSINESS} event-manager hospital-administrator hotel-operations-executive social-worker"
        " public-relations-specialist learning-and-development-specialist"
        f" {_CIVIL} {_PEOPLE} {_MECH} architect interior-designer clinical-research-associate"
        " environmental-consultant instructional-designer legal-associate policy-analyst",
    ),
    _cert(
        "Professional Scrum Master I",
        "Scrum.org",
        "https://www.scrum.org/assessments/professional-scrum-master-i-certification",
        "foundation",
        "Agile, Team Leadership",
        "project-manager business-analyst product-manager software-developer",
        "Attending a course is recommended but not required, according to the official page.",
        200,
    ),
    _cert(
        "Professional Scrum Product Owner I",
        "Scrum.org",
        "https://www.scrum.org/assessments/professional-scrum-product-owner-i-certification",
        "foundation",
        "Product Management, Agile, Stakeholder Management",
        "product-manager business-analyst",
        SEE_PAGE,
        200,
    ),
    _cert(
        "Entry Certificate in Business Analysis (ECBA)",
        "IIBA",
        "https://www.iiba.org/business-analysis-certifications/ecba/",
        "foundation",
        "Business Analysis, Stakeholder Management",
        "business-analyst management-consultant product-manager",
        "No prior experience required, according to the official page.",
    ),
    _cert(
        "Salesforce Certified Platform Administrator",
        "Salesforce",
        "https://trailhead.salesforce.com/en/credentials/platformadministrator",
        "early career",
        "Customer Relationship Management, Sales",
        "sales-operations-analyst business-development-executive business-analyst",
        SEE_PAGE,
    ),
    _cert(
        "CIPS qualifications in procurement and supply",
        "Chartered Institute of Procurement & Supply",
        "https://www.cips.org/",
        "early career",
        "Procurement, Supply Chain, Negotiation, Contract Law",
        "procurement-specialist supply-chain-analyst operations-coordinator quantity-surveyor",
        "Several levels. The link opens the institute's home page.",
    ),
    # Finance and accounting
    _cert(
        "CFA Program",
        "CFA Institute",
        "https://www.cfainstitute.org/programs/cfa-program",
        "professional",
        "Investment Analysis, Financial Analysis, Economics, Financial Modelling",
        "investment-analyst financial-analyst economist banking-associate",
        "Three exam levels; the page states exam fees from US$1,140 for each.",
    ),
    _cert(
        "Investment Foundations Certificate",
        "CFA Institute",
        "https://www.cfainstitute.org/programs/investment-foundations-certificate",
        "foundation",
        "Investment Analysis, Banking, Financial Analysis",
        "investment-analyst financial-analyst banking-associate",
        SEE_PAGE,
    ),
    _cert(
        "Financial Risk Manager (FRM)",
        "GARP",
        "https://www.garp.org/frm",
        "professional",
        "Risk Management, Statistics, Banking",
        "banking-associate investment-analyst compliance-officer economist financial-analyst",
        SEE_PAGE,
    ),
    _cert(
        "Financial Modeling & Valuation Analyst (FMVA)",
        "Corporate Finance Institute",
        "https://corporatefinanceinstitute.com/certifications/financial-modeling-valuation-analyst-fmva-program/",
        "early career",
        "Financial Modelling, Excel, Financial Analysis, Accounting",
        "financial-analyst investment-analyst management-consultant",
        "Paid yearly subscription; see the official page for the current price.",
    ),
    _cert(
        "ACCA Qualification",
        "ACCA",
        "https://www.accaglobal.com/gb/en/qualifications/glance/acca/overview.html",
        "professional",
        "Accounting, Auditing, Taxation, Financial Analysis",
        "accountant auditor tax-consultant cost-accountant financial-analyst",
        "A full professional qualification with several exams.",
    ),
    _cert(
        "Chartered Accountancy course",
        "Institute of Chartered Accountants of India",
        "https://www.icai.org/",
        "professional",
        "Accounting, Auditing, Taxation, Cost Accounting",
        "accountant auditor tax-consultant cost-accountant",
        "A full professional qualification in India. The link opens the institute's home page.",
    ),
    _cert(
        "Cost and Management Accountancy course",
        "Institute of Cost Accountants of India",
        "https://icmai.in/",
        "professional",
        "Cost Accounting, Accounting, Budgeting",
        "cost-accountant accountant",
        "A full professional qualification in India. The link opens the institute's home page.",
    ),
    _cert(
        "Certified Internal Auditor (CIA)",
        "The Institute of Internal Auditors",
        "https://www.theiia.org/en/certifications/cia/",
        "professional",
        "Auditing, Risk Management, Regulatory Compliance",
        "auditor compliance-officer accountant",
        "Three-part exam with a student pathway; see the official page for eligibility.",
    ),
    _cert(
        "NISM Series certification examinations",
        "National Institute of Securities Markets",
        "https://www.nism.ac.in/",
        "foundation",
        "Investment Analysis, Banking, Regulatory Compliance",
        "banking-associate investment-analyst compliance-officer",
        "For India's securities markets. The link opens the institute's home page.",
    ),
    _course(
        "Tally courses with certification",
        "Tally Education",
        "https://tallyeducation.com/tepl/",
        "Tally, Taxation, Accounting",
        "accountant tax-consultant cost-accountant auditor",
        "Choose a course on the official page.",
    ),
    # Marketing, sales and media
    _course(
        "Digital Marketing Certification Course",
        "HubSpot Academy",
        HUB + "digital-marketing",
        "Digital Marketing, SEO, Social Media Marketing, Marketing",
        f"{_MARKETING} travel-consultant event-manager fashion-designer",
        "Free certification course, according to the official page.",
        price=0,
    ),
    _course(
        "Content Marketing Certification Course",
        "HubSpot Academy",
        HUB + "content-marketing",
        "Content Strategy, Copywriting, SEO",
        "content-writer marketing-specialist public-relations-specialist journalist ai-content-creator"
        " brand-manager",
        "Free certification course, according to the official page.",
        price=0,
    ),
    _course(
        "Inbound Sales Certification Course",
        "HubSpot Academy",
        HUB + "inbound-sales",
        "Sales, Business Development, Customer Relationship Management",
        "business-development-executive sales-operations-analyst banking-associate travel-consultant"
        " hotel-operations-executive",
        "Free certification course, according to the official page.",
        price=0,
    ),
    _course(
        "Google Digital Marketing & E-commerce Professional Certificate",
        "Google on Coursera",
        CRS + "google-digital-marketing-ecommerce",
        "Digital Marketing, SEO, Social Media Marketing",
        f"{_MARKETING} fashion-designer travel-consultant journalist graphic-designer video-editor",
    ),
    _cert(
        "Adobe Certified Professional",
        "Adobe",
        "https://certifiedprofessional.adobe.com/en/home",
        "early career",
        "Adobe Creative Suite, Graphic Design, Video Editing, Animation",
        "graphic-designer animator video-editor fashion-designer interior-designer journalist"
        " public-relations-specialist ux-designer",
        "Separate exams for Photoshop, Illustrator, InDesign, Premiere and more.",
    ),
    _cert(
        "DaVinci Resolve certified training",
        "Blackmagic Design",
        "https://www.blackmagicdesign.com/products/davinciresolve/training",
        "beginner",
        "Video Editing",
        "video-editor animator journalist",
        "Free training books are offered on the page; see it for how to certify.",
    ),
    # Design
    _course(
        "Google UX Design Professional Certificate",
        "Google on Coursera",
        CRS + "google-ux-design",
        "UX Design, User Research, Figma, Product Design",
        "ux-designer graphic-designer product-manager instructional-designer animator",
    ),
    _cert(
        "UX Certification",
        "Nielsen Norman Group",
        "https://www.nngroup.com/ux-certification/",
        "professional",
        "UX Design, User Research",
        "ux-designer",
        "Earned through paid training courses and exams.",
    ),
    _cert(
        "NCIDQ Certification",
        "Council for Interior Design Qualification",
        "https://www.cidq.org/",
        "professional",
        "Interior Design, Construction Materials",
        "interior-designer",
        "Needs education and work experience; see the official page.",
    ),
    # People
    _cert(
        "Associate Professional in Human Resources - International (aPHRi)",
        "HRCI",
        "https://www.hrci.org/certifications/individual-certifications/aphri",
        "foundation",
        "Human Resources, Recruiting, Employee Relations",
        _PEOPLE,
        "No HR experience required, according to the official page. Exam US$300 plus US$100 application fee.",
        400,
    ),
    _cert(
        "SHRM Certified Professional (SHRM-CP)",
        "SHRM",
        "https://www.shrm.org/credentials/certification",
        "professional",
        "Human Resources, People Operations, Employee Relations, Training and Development",
        f"{_PEOPLE} hospital-administrator",
        "The page lists lower member and student fees.",
        450,
    ),
    # Law, compliance and policy
    _course(
        "CS50's Computer Science for Lawyers",
        "Harvard University",
        "https://cs50.harvard.edu/law/",
        "Cybersecurity, Legal Research, Problem Solving",
        "legal-associate compliance-officer policy-analyst",
        "Free to study; see the page for certificate options.",
    ),
    _cert(
        "Certified Information Privacy Professional/Europe (CIPP/E)",
        "IAPP",
        "https://iapp.org/certify/cippe",
        "professional",
        "Regulatory Compliance, Legal Research, Risk Management",
        "legal-associate compliance-officer policy-analyst",
        SEE_PAGE,
    ),
    _cert(
        "Company Secretary course",
        "Institute of Company Secretaries of India",
        "https://www.icsi.edu/",
        "professional",
        "Regulatory Compliance, Contract Law, Legal Drafting",
        "legal-associate compliance-officer",
        "A full professional qualification in India. The link opens the institute's home page.",
    ),
    # Health, science and care
    _course(
        "Protecting Human Research Participants",
        "PHRP Online Training",
        "https://phrptraining.com/",
        "Clinical Research, Research Methods",
        f"{_CARE} {_SCIENCE} clinical-research-associate public-health-specialist lecturer",
        "Online training for people who work on studies with human participants.",
    ),
    _cert(
        "Certified Clinical Research Associate (CCRA)",
        "ACRP",
        "https://acrpnet.org/certification/cra-certification",
        "professional",
        "Clinical Research, Regulatory Compliance, Clinical Documentation",
        "clinical-research-associate pharmacist biotechnologist",
        "Needs 3,000 hours of verified work experience, according to the official page.",
    ),
    _cert(
        "Basic Life Support (BLS) training",
        "American Red Cross",
        "https://www.redcross.org/take-a-class/bls",
        "beginner",
        "Patient Care",
        f"{_CARE} clinical-research-associate hospital-administrator public-health-specialist",
        "In-person skills are needed; look for an accepted provider in your country.",
    ),
    _course(
        "Psychological First Aid",
        "Johns Hopkins University on Coursera",
        "https://www.coursera.org/learn/psychological-first-aid",
        "Counselling, Patient Care, Public Health",
        "counselling-psychologist social-worker registered-nurse public-health-specialist teacher"
        " physiotherapist",
    ),
    _cert(
        "NCLEX nursing licence examination",
        "NCSBN",
        "https://www.nclex.com/",
        "professional",
        "Patient Care, Clinical Documentation",
        "registered-nurse",
        "Needed to work as a nurse in the United States and some other places, after a nursing degree.",
    ),
    # Teaching
    _cert(
        "Central Teacher Eligibility Test (CTET)",
        "Central Board of Secondary Education, India",
        "https://ctet.nic.in/",
        "early career",
        "Teaching, Classroom Management",
        "teacher",
        "For school teachers in India; see the page for eligibility.",
    ),
    _cert(
        "UGC-NET",
        "National Testing Agency, India",
        "https://ugcnet.nta.ac.in/",
        "professional",
        "Teaching, Research Methods",
        "lecturer research-assistant",
        "Eligibility test for college teaching and research fellowships in India.",
    ),
    _cert(
        "TKT (Teaching Knowledge Test)",
        "Cambridge English",
        CAMB + "tkt/",
        "foundation",
        "Teaching, Classroom Management, Curriculum Development",
        "teacher lecturer instructional-designer learning-and-development-specialist",
        "For new and experienced teachers of English, according to the official page.",
    ),
    _cert(
        "CELTA",
        "Cambridge English",
        CAMB + "celta/",
        "early career",
        "Teaching, Classroom Management",
        "teacher lecturer",
        "For teaching English to speakers of other languages.",
    ),
    # Hospitality, food and farming
    _cert(
        "ServSafe Manager",
        "ServSafe",
        "https://www.servsafe.com/ServSafe-Manager",
        "foundation",
        "Food Safety, Hospitality Management",
        "hotel-operations-executive food-technologist dietitian microbiologist event-manager",
        "United States programme; check which food-safety certificate your country accepts.",
    ),
    _cert(
        "Certified Meeting Professional (CMP)",
        "Events Industry Council",
        "https://eventscouncil.org/CMP/About-CMP",
        "professional",
        "Event Planning, Project Management, Budgeting",
        "event-manager hotel-operations-executive",
        "Needs professional experience and education; see the official page.",
    ),
    _course(
        "FAO elearning Academy certified courses",
        "Food and Agriculture Organization of the United Nations",
        "https://elearning.fao.org/",
        "Agronomy, Food Safety, Environmental Assessment, Soil Science",
        "agronomist food-technologist environmental-consultant policy-analyst dietitian",
        "Free certified courses, according to the official page.",
        price=0,
    ),
    _cert(
        "Certified Crop Adviser",
        "American Society of Agronomy",
        "https://www.sciencesocieties.org/certified-crop-adviser",
        "professional",
        "Agronomy, Soil Science",
        "agronomist",
        SEE_PAGE,
    ),
    # More courses with certificates, by field. The provider page shows the current price.
    _course(
        "Google AI Essentials",
        "Google on Coursera",
        SPEC + "ai-essentials-google",
        "Artificial Intelligence, Prompt Engineering, Generative AI",
        "ai-content-creator generative-ai-engineer content-writer teacher journalist project-manager",
        SEE_PAGE,
    ),
    _course(
        "Google Prompting Essentials",
        "Google on Coursera",
        SPEC + "prompting-essentials-google",
        "Prompt Engineering, Generative AI",
        "ai-content-creator generative-ai-engineer content-writer marketing-specialist",
        SEE_PAGE,
    ),
    _course(
        "Meta Social Media Marketing Professional Certificate",
        "Meta on Coursera",
        CRS + "facebook-social-media-marketing",
        "Social Media Marketing, Digital Marketing, Brand Management",
        "marketing-specialist brand-manager content-writer public-relations-specialist journalist travel-consultant fashion-designer ai-content-creator video-editor",
        SEE_PAGE,
    ),
    _course(
        "Meta Marketing Analytics Professional Certificate",
        "Meta on Coursera",
        CRS + "facebook-marketing-analytics",
        "Marketing, Data Analysis, Statistics",
        "marketing-specialist market-research-analyst brand-manager",
        SEE_PAGE,
    ),
    _course(
        "HRCI Human Resource Associate Professional Certificate",
        "HRCI on Coursera",
        CRS + "hrci-human-resource-associate",
        "Human Resources, Recruiting, Training and Development, Employee Relations",
        "hr-specialist talent-acquisition-specialist learning-and-development-specialist hospital-administrator",
        SEE_PAGE,
    ),
    _course(
        "Intuit Academy Bookkeeping Professional Certificate",
        "Intuit on Coursera",
        CRS + "intuit-bookkeeping",
        "Accounting, Financial Analysis",
        "accountant tax-consultant cost-accountant auditor banking-associate",
        SEE_PAGE,
    ),
    _course(
        "IBM Product Manager Professional Certificate",
        "IBM on Coursera",
        CRS + "ibm-product-manager",
        "Product Management, Agile, Stakeholder Management",
        "product-manager brand-manager project-manager",
        SEE_PAGE,
    ),
    _course(
        "Unilever Supply Chain Data Analyst Professional Certificate",
        "Unilever on Coursera",
        CRS + "unilever-supply-chain-data-analyst",
        "Supply Chain, Data Analysis, Inventory Management, Procurement",
        "supply-chain-analyst procurement-specialist operations-coordinator industrial-engineer",
        SEE_PAGE,
    ),
    _course(
        "Supply Chain Management Specialization",
        "Coursera partner university",
        SPEC + "supply-chain-management",
        "Supply Chain, Logistics, Procurement, Inventory Management",
        "supply-chain-analyst procurement-specialist operations-coordinator",
        SEE_PAGE,
    ),
    _course(
        "Successful Negotiation: Essential Strategies and Skills",
        "Coursera partner university",
        LRN + "negotiation-skills",
        "Negotiation, Communication",
        "procurement-specialist business-development-executive talent-acquisition-specialist legal-associate travel-consultant event-manager",
        SEE_PAGE,
    ),
    _course(
        "Strategic Management and Innovation Specialization",
        "Coursera partner university",
        SPEC + "strategic-management",
        "Strategic Planning, Business Analysis",
        "management-consultant product-manager business-development-executive project-manager brand-manager",
        SEE_PAGE,
    ),
    _course(
        "Meta iOS Developer Professional Certificate",
        "Meta on Coursera",
        CRS + "meta-ios-developer",
        "Mobile App Development, Git",
        "mobile-app-developer",
        SEE_PAGE,
    ),
    _course(
        "User Interface Design Specialization",
        "Coursera partner university",
        SPEC + "user-interface-design",
        "UX Design, User Research",
        "ux-designer graphic-designer mobile-app-developer",
        SEE_PAGE,
    ),
    _course(
        "Software Testing and Automation Specialization",
        "Coursera partner university",
        SPEC + "software-testing-automation",
        "Software Testing, Automation",
        "software-test-engineer software-developer",
        SEE_PAGE,
    ),
    _course(
        "Google IT Support Professional Certificate",
        "Google on Coursera",
        CRS + "google-it-support",
        "Networking, Linux, Customer Service",
        "network-engineer cybersecurity-analyst software-test-engineer",
        SEE_PAGE,
    ),
    _course(
        "Construction Management Specialization",
        "Coursera partner university",
        SPEC + "construction-management",
        "Construction Management, Project Management, Quantity Surveying",
        "civil-engineer civil-design-engineer site-engineer quantity-surveyor structural-engineer architect geotechnical-engineer",
        SEE_PAGE,
    ),
    _course(
        "Renewable Energy Specialization",
        "Coursera partner university",
        SPEC + "renewable-energy",
        "Renewable Energy, Power Systems",
        "renewable-energy-engineer power-systems-engineer electrical-engineer environmental-engineer environmental-consultant",
        SEE_PAGE,
    ),
    _course(
        "Power Electronics Specialization",
        "Coursera partner university",
        SPEC + "power-electronics",
        "Power Electronics, Circuit Design",
        "power-systems-engineer electrical-engineer renewable-energy-engineer embedded-systems-engineer vlsi-engineer",
        SEE_PAGE,
    ),
    _course(
        "VLSI CAD Part I: Logic",
        "Coursera partner university",
        LRN + "vlsi-cad-logic",
        "VLSI Design, Digital Electronics",
        "vlsi-engineer embedded-systems-engineer",
        SEE_PAGE,
    ),
    _course(
        "Water Resources Management and Policy",
        "Coursera partner university",
        LRN + "water-management",
        "Water Treatment, Environmental Engineering, Policy Analysis",
        "environmental-engineer environmental-consultant agronomist policy-analyst",
        SEE_PAGE,
    ),
    _course(
        "Geographic Information Systems (GIS) Specialization",
        "Coursera partner university",
        SPEC + "gis",
        "GIS, Data Analysis",
        "agronomist transportation-engineer environmental-consultant public-health-specialist geotechnical-engineer",
        SEE_PAGE,
    ),
    _course(
        "Clinical Trials Operations Specialization",
        "Coursera partner university",
        SPEC + "clinical-trials-operations",
        "Clinical Research, Clinical Documentation, Statistics",
        "clinical-research-associate pharmacist biotechnologist registered-nurse research-assistant",
        SEE_PAGE,
    ),
    _course(
        "Drug Development Product Management Specialization",
        "Coursera partner university",
        SPEC + "drug-development-product-management",
        "Pharmacology, Clinical Research, Biotechnology",
        "pharmacist biotechnologist clinical-research-associate chemist microbiologist",
        SEE_PAGE,
    ),
    _course(
        "Introduction to Chemistry: Structures and Solutions",
        "Coursera partner university",
        LRN + "basic-chemistry",
        "Chemistry",
        "chemist medical-laboratory-technologist pharmacist",
        SEE_PAGE,
    ),
    _course(
        "Anatomy Specialization",
        "Coursera partner university",
        SPEC + "anatomy",
        "Anatomy",
        "physiotherapist registered-nurse biomedical-engineer medical-laboratory-technologist",
        SEE_PAGE,
    ),
    _course(
        "Patient Safety Specialization",
        "Coursera partner university",
        SPEC + "patient-safety",
        "Patient Care, Healthcare Administration, Quality Control",
        "registered-nurse hospital-administrator pharmacist physiotherapist medical-laboratory-technologist",
        SEE_PAGE,
    ),
    _course(
        "Foundations of Public Health Practice Specialization",
        "Coursera partner university",
        SPEC + "foundations-public-health-practice",
        "Public Health, Policy Analysis",
        "public-health-specialist social-worker registered-nurse",
        SEE_PAGE,
    ),
    _course(
        "Stanford Introduction to Food and Health",
        "Stanford University on Coursera",
        LRN + "food-and-health",
        "Nutrition",
        "dietitian physiotherapist food-technologist",
        SEE_PAGE,
    ),
    _course(
        "Introduction to Psychology: Understand Human Behavior",
        "Coursera partner university",
        LRN + "introduction-psychology",
        "Counselling, Research Methods",
        "counselling-psychologist social-worker teacher",
        SEE_PAGE,
    ),
    _course(
        "Arizona State University TESOL Professional Certificate",
        "Arizona State University on Coursera",
        SPEC + "arizona-state-university-tesol",
        "Teaching, Curriculum Development, Assessment Design",
        "teacher lecturer instructional-designer",
        SEE_PAGE,
    ),
    _course(
        "An Introduction to American Law",
        "Coursera partner university",
        LRN + "american-law",
        "Legal Research, Contract Law",
        "legal-associate compliance-officer policy-analyst",
        SEE_PAGE,
    ),
    _course(
        "American Contract Law I",
        "Coursera partner university",
        LRN + "contracts-1",
        "Contract Law, Legal Drafting",
        "legal-associate procurement-specialist quantity-surveyor",
        SEE_PAGE,
    ),
    _course(
        "U.S. Federal Taxation Specialization",
        "Coursera partner university",
        SPEC + "united-states-federal-taxation",
        "Taxation, Accounting",
        "tax-consultant accountant",
        SEE_PAGE,
    ),
    _course(
        "Financial Reporting Specialization",
        "Coursera partner university",
        SPEC + "financial-reporting",
        "Accounting, Financial Analysis, Auditing",
        "auditor accountant financial-analyst cost-accountant",
        SEE_PAGE,
    ),
    _course(
        "Become a Journalist: Report the News! Specialization",
        "Coursera partner university",
        SPEC + "become-a-journalist",
        "Journalism, Editing, Communication",
        "journalist public-relations-specialist content-writer",
        SEE_PAGE,
    ),
    _course(
        "Good with Words: Writing and Editing Specialization",
        "Coursera partner university",
        SPEC + "good-with-words",
        "Copywriting, Editing, Technical Writing",
        "content-writer journalist public-relations-specialist legal-associate research-assistant lecturer",
        SEE_PAGE,
    ),
    _course(
        "Adobe Content Creator Professional Certificate",
        "Adobe on Coursera",
        CRS + "adobe-content-creator",
        "Video Editing, Adobe Creative Suite, Photography",
        "video-editor animator graphic-designer journalist ai-content-creator",
        SEE_PAGE,
    ),
    _course(
        "Adobe Graphic Designer Professional Certificate",
        "Adobe on Coursera",
        CRS + "adobe-graphic-designer",
        "Graphic Design, Adobe Creative Suite, Typography",
        "graphic-designer animator fashion-designer video-editor interior-designer",
        SEE_PAGE,
    ),
    _course(
        "Graphic Design Specialization",
        "Coursera partner university",
        SPEC + "graphic-design",
        "Graphic Design, Typography",
        "graphic-designer animator fashion-designer video-editor",
        SEE_PAGE,
    ),
    _course(
        "Hotel Management: Distribution, Revenue and Demand Management Specialization",
        "Coursera partner school",
        SPEC + "hotel-management",
        "Hospitality Management, Operations Management, Sales",
        "hotel-operations-executive travel-consultant event-manager",
        SEE_PAGE,
    ),
    _course(
        "Food & Beverage Management",
        "Coursera partner university",
        LRN + "food-beverage-management",
        "Hospitality Management, Food Safety, Food Processing",
        "hotel-operations-executive food-technologist",
        SEE_PAGE,
    ),
    _course(
        "Brand Management: Aligning Business, Brand and Behaviour",
        "Coursera partner university",
        LRN + "brand",
        "Brand Management, Marketing",
        "brand-manager marketing-specialist fashion-designer",
        SEE_PAGE,
    ),
)
