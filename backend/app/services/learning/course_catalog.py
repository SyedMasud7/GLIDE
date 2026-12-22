"""Free courses from official provider pages, listed by the skills they teach.

Every page was opened on ``REVIEWED_ON``. Costs are only stated where the provider's
own page states them. Courses that need payment to study are left out.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

REVIEWED_ON = date(2026, 12, 22)

FREE_CERTIFICATE = "Free certificate"
OPTIONAL_PAID_CERTIFICATE = "Free course certificate; an edX verified certificate costs extra"
NO_CERTIFICATE = "No certificate"
FREE_STATEMENT = "Free statement of participation"
NOT_STATED = "Not stated on the course page"


@dataclass(frozen=True)
class Course:
    title: str
    provider: str
    url: str
    skills: tuple[str, ...]
    level: str
    certificate: str = NOT_STATED
    reviewed_on: date = REVIEWED_ON


def _mit(title: str, path: str, *skills: str, level: str = "intermediate") -> Course:
    url = f"https://ocw.mit.edu/courses/{path}/"
    return Course(title, "MIT OpenCourseWare", url, skills, level, NO_CERTIFICATE)


def _open(title: str, path: str, level: str, *skills: str) -> Course:
    url = f"https://www.open.edu/openlearn/{path}"
    return Course(title, "The Open University (OpenLearn)", url, skills, level, FREE_STATEMENT)


COURSES = (
    Course(
        "CS50's Introduction to Programming with Python",
        "Harvard University",
        "https://cs50.harvard.edu/python/",
        ("Python", "Problem Solving"),
        "beginner",
        OPTIONAL_PAID_CERTIFICATE,
    ),
    Course(
        "CS50's Introduction to Databases with SQL",
        "Harvard University",
        "https://cs50.harvard.edu/sql/",
        ("SQL", "PostgreSQL", "MySQL"),
        "beginner",
        OPTIONAL_PAID_CERTIFICATE,
    ),
    Course(
        "CS50's Introduction to Artificial Intelligence with Python",
        "Harvard University",
        "https://cs50.harvard.edu/ai/",
        ("Artificial Intelligence", "Machine Learning", "Neural Networks"),
        "intermediate",
        OPTIONAL_PAID_CERTIFICATE,
    ),
    Course(
        "Intro to SQL",
        "Kaggle",
        "https://www.kaggle.com/learn/intro-to-sql",
        ("SQL",),
        "beginner",
    ),
    Course(
        "Intro to Machine Learning",
        "Kaggle",
        "https://www.kaggle.com/learn/intro-to-machine-learning",
        ("Machine Learning", "Data Science"),
        "beginner",
    ),
    Course(
        "Pandas",
        "Kaggle",
        "https://www.kaggle.com/learn/pandas",
        ("Pandas", "Data Analysis", "Jupyter Notebook"),
        "beginner",
    ),
    Course(
        "Machine Learning Crash Course",
        "Google",
        "https://developers.google.com/machine-learning/crash-course",
        ("Machine Learning", "Neural Networks"),
        "beginner",
    ),
    Course(
        "Machine Learning in Python with scikit-learn",
        "Inria",
        "https://inria.github.io/scikit-learn-mooc/",
        ("scikit-learn", "Machine Learning"),
        "intermediate",
    ),
    Course(
        "Practical Deep Learning for Coders",
        "fast.ai",
        "https://course.fast.ai/",
        ("Deep Learning", "PyTorch", "Computer Vision"),
        "intermediate",
    ),
    Course(
        "MIT 6.S191: Introduction to Deep Learning",
        "MIT",
        "https://introtodeeplearning.com/",
        ("Deep Learning", "Neural Networks", "TensorFlow"),
        "intermediate",
    ),
    Course(
        "Learn the Basics",
        "PyTorch",
        "https://docs.pytorch.org/tutorials/beginner/basics/intro.html",
        ("PyTorch",),
        "beginner",
    ),
    Course(
        "LLM Course",
        "Hugging Face",
        "https://huggingface.co/learn/llm-course/chapter1/1",
        ("NLP", "LLMs", "Generative AI"),
        "intermediate",
    ),
    Course(
        "AI Agents Course",
        "Hugging Face",
        "https://huggingface.co/learn/agents-course/unit0/introduction",
        ("Generative AI", "LLMs", "Automation"),
        "intermediate",
        FREE_CERTIFICATE,
    ),
    Course(
        "Community Computer Vision Course",
        "Hugging Face",
        "https://huggingface.co/learn/computer-vision-course/unit0/welcome/welcome",
        ("Computer Vision",),
        "intermediate",
        NO_CERTIFICATE,
    ),
    Course(
        "Generative AI for Beginners",
        "Microsoft",
        "https://github.com/microsoft/generative-ai-for-beginners",
        ("Generative AI", "Prompt Engineering"),
        "beginner",
    ),
    Course(
        "MLOps Zoomcamp",
        "DataTalks.Club",
        "https://github.com/DataTalksClub/mlops-zoomcamp",
        ("MLOps",),
        "intermediate",
        "Free certificate when taken with a live group",
    ),
    _mit(
        "Introduction to Probability and Statistics",
        "18-05-introduction-to-probability-and-statistics-spring-2022",
        "Statistics",
    ),
    Course(
        "AWS Cloud Practitioner Essentials",
        "Amazon Web Services",
        "https://aws.amazon.com/training/learn-about/cloud-practitioner/",
        ("Cloud Computing", "AWS"),
        "beginner",
        "The separate AWS certification exam costs extra",
    ),
    Course(
        "Introduction to Cloud Infrastructure: Describe Cloud Concepts",
        "Microsoft Learn",
        "https://learn.microsoft.com/en-us/training/paths/microsoft-azure-fundamentals-describe-cloud-concepts/",
        ("Cloud Computing",),
        "beginner",
        "The separate Azure certification exam costs extra",
    ),
    Course(
        "Get started with Microsoft data analytics",
        "Microsoft Learn",
        "https://learn.microsoft.com/en-us/training/paths/data-analytics-microsoft/",
        ("Power BI", "Data Analysis"),
        "beginner",
    ),
    Course("Pro Git", "Git project", "https://git-scm.com/book/en/v2", ("Git",), "beginner", NO_CERTIFICATE),
    Course(
        "Introduction to Linux (LFS101)",
        "Linux Foundation",
        "https://training.linuxfoundation.org/training/introduction-to-linux/",
        ("Linux",),
        "beginner",
    ),
    Course(
        "Docker learning resources",
        "Docker",
        "https://docs.docker.com/learn/",
        ("Docker",),
        "beginner",
    ),
    Course(
        "Responsive Web Design",
        "freeCodeCamp",
        "https://www.freecodecamp.org/learn/responsive-web-design-v9/",
        ("HTML", "CSS"),
        "beginner",
        FREE_CERTIFICATE,
    ),
    Course(
        "JavaScript",
        "freeCodeCamp",
        "https://www.freecodecamp.org/learn/javascript-v9/",
        ("JavaScript",),
        "beginner",
        FREE_CERTIFICATE,
    ),
    Course(
        "Back End Development and APIs",
        "freeCodeCamp",
        "https://www.freecodecamp.org/learn/back-end-development-and-apis-v9/",
        ("REST APIs", "Node.js"),
        "intermediate",
        FREE_CERTIFICATE,
    ),
    Course(
        "Full Stack Open",
        "University of Helsinki",
        "https://fullstackopen.com/en/",
        ("React", "Node.js", "TypeScript", "REST APIs"),
        "intermediate",
    ),
    Course(
        "MATLAB Onramp",
        "MathWorks",
        "https://matlabacademy.mathworks.com/details/matlab-onramp/gettingstarted",
        ("MATLAB",),
        "beginner",
    ),
    Course(
        "HDLBits: Verilog practice",
        "HDLBits",
        "https://hdlbits.01xz.net/wiki/Main_Page",
        ("Verilog", "VLSI Design", "Digital Electronics"),
        "beginner",
        NO_CERTIFICATE,
    ),
    _mit("Computation Structures", "6-004-computation-structures-spring-2017", "Digital Electronics"),
    _mit("Circuits and Electronics", "6-002-circuits-and-electronics-spring-2007", "Circuit Design"),
    _mit(
        "Introduction to Electric Power Systems",
        "6-061-introduction-to-electric-power-systems-spring-2011",
        "Power Systems",
        "Electrical Engineering",
    ),
    _mit("Power Electronics", "6-334-power-electronics-spring-2007", "Power Electronics", level="advanced"),
    _mit(
        "Finite Element Analysis of Solids and Fluids I",
        "2-092-finite-element-analysis-of-solids-and-fluids-i-fall-2009",
        "Finite Element Analysis",
        level="advanced",
    ),
    _mit("Solid Mechanics", "1-050-solid-mechanics-fall-2004", "Structural Analysis", "Civil Engineering"),
    _mit("Aerodynamics", "16-100-aerodynamics-fall-2005", "Aerodynamics", level="advanced"),
    _mit(
        "Aircraft Stability and Control",
        "16-333-aircraft-stability-and-control-fall-2004",
        "Flight Mechanics",
        level="advanced",
    ),
    _mit(
        "Unified Engineering I, II, III, & IV",
        "16-01-unified-engineering-i-ii-iii-iv-fall-2005-spring-2006",
        "Aircraft Structures",
        "Aerodynamics",
    ),
    _mit("Thermal Energy", "16-050-thermal-energy-fall-2002", "Thermodynamics"),
    Course(
        "Learn Kubernetes Basics",
        "Kubernetes",
        "https://kubernetes.io/docs/tutorials/kubernetes-basics/",
        ("Kubernetes",),
        "beginner",
        NO_CERTIFICATE,
    ),
    Course(
        "Learn C++",
        "LearnCpp.com",
        "https://www.learncpp.com/",
        ("C++", "Embedded C"),
        "beginner",
        NO_CERTIFICATE,
    ),
    Course(
        "Getting Started with Arduino",
        "Arduino",
        "https://docs.arduino.cc/learn/starting-guide/getting-started-arduino/",
        ("Microcontrollers", "Embedded C"),
        "beginner",
        NO_CERTIFICATE,
    ),
    Course(
        "Getting Started in KiCad",
        "KiCad",
        "https://docs.kicad.org/9.0/en/getting_started_in_kicad/getting_started_in_kicad.html",
        ("PCB Design",),
        "beginner",
        NO_CERTIFICATE,
    ),
    Course(
        "LibreCAD User Manual",
        "LibreCAD",
        "https://docs.librecad.org/en/latest/",
        ("AutoCAD", "CAD"),
        "beginner",
        NO_CERTIFICATE,
    ),
    Course(
        "Blender Studio training",
        "Blender Studio",
        "https://studio.blender.org/training/",
        ("3D Modelling", "Animation"),
        "beginner",
    ),
    Course(
        "Inkscape Tutorials",
        "Inkscape",
        "https://inkscape.org/learn/tutorials/",
        ("Graphic Design",),
        "beginner",
        NO_CERTIFICATE,
    ),
    Course(
        "Fonts Knowledge",
        "Google Fonts",
        "https://fonts.google.com/knowledge",
        ("Typography", "Graphic Design"),
        "beginner",
        NO_CERTIFICATE,
    ),
    _mit(
        "How to Speak",
        "res-tll-005-how-to-speak-january-iap-2018",
        "Public Speaking",
        "Communication",
        level="beginner",
    ),
    _mit("Experimental Projects I", "16-621-experimental-projects-i-spring-2003", "Experimental Design"),
    _mit(
        "Taxes and Business Strategy",
        "15-518-taxes-and-business-strategy-fall-2002",
        "Taxation",
        level="advanced",
    ),
    _mit(
        "Design and Manufacturing I",
        "2-007-design-and-manufacturing-i-spring-2009",
        "Mechanical Engineering",
        "CAD",
    ),
    # Business, law, health, teaching, science, media and more engineering
    Course(
        "CS50's Introduction to Cybersecurity",
        "Harvard University",
        "https://cs50.harvard.edu/cybersecurity/",
        ("Cybersecurity",),
        "beginner",
        OPTIONAL_PAID_CERTIFICATE,
    ),
    Course(
        "Networking Basics",
        "Cisco Networking Academy",
        "https://www.netacad.com/courses/networking-basics",
        ("Networking",),
        "beginner",
    ),
    Course(
        "Learn Flutter",
        "Flutter",
        "https://docs.flutter.dev/get-started/learn-flutter",
        (
            "Flutter",
            "Mobile App Development",
        ),
        "beginner",
    ),
    Course(
        "Android Basics with Compose",
        "Google",
        "https://developer.android.com/courses/android-basics-compose/course",
        (
            "Mobile App Development",
            "Kotlin",
        ),
        "beginner",
    ),
    Course(
        "The Selenium Browser Automation Project",
        "Selenium",
        "https://www.selenium.dev/documentation/",
        ("Software Testing",),
        "intermediate",
        NO_CERTIFICATE,
    ),
    Course(
        "What is Agile?",
        "Atlassian",
        "https://www.atlassian.com/agile",
        (
            "Agile",
            "CI/CD",
        ),
        "beginner",
    ),
    Course(
        "Figma Design for beginners",
        "Figma",
        "https://help.figma.com/hc/en-us/articles/30848209492887-Course-overview-Figma-Design-for-beginners-2025",
        (
            "Figma",
            "UX Design",
        ),
        "beginner",
    ),
    Course(
        "Digital Marketing Certification Course",
        "HubSpot Academy",
        "https://academy.hubspot.com/courses/digital-marketing",
        (
            "Digital Marketing",
            "SEO",
            "Social Media Marketing",
        ),
        "beginner",
        FREE_CERTIFICATE,
    ),
    Course(
        "Content Marketing Certification Course",
        "HubSpot Academy",
        "https://academy.hubspot.com/courses/content-marketing",
        (
            "Content Strategy",
            "Copywriting",
            "SEO",
        ),
        "beginner",
        FREE_CERTIFICATE,
    ),
    Course(
        "Inbound Sales Certification Course",
        "HubSpot Academy",
        "https://academy.hubspot.com/courses/inbound-sales",
        (
            "Sales",
            "Business Development",
            "Customer Relationship Management",
        ),
        "beginner",
        FREE_CERTIFICATE,
    ),
    Course(
        "Google News Initiative training",
        "Google News Initiative",
        "https://newsinitiative.withgoogle.com/resources/trainings/",
        ("Journalism",),
        "beginner",
    ),
    Course(
        "DaVinci Resolve training",
        "Blackmagic Design",
        "https://www.blackmagicdesign.com/products/davinciresolve/training",
        ("Video Editing",),
        "beginner",
    ),
    Course(
        "QGIS Training Manual",
        "QGIS",
        "https://docs.qgis.org/3.44/en/docs/training_manual/",
        (
            "GIS",
            "Surveying",
        ),
        "beginner",
        NO_CERTIFICATE,
    ),
    Course(
        "FAO elearning Academy",
        "Food and Agriculture Organization of the United Nations",
        "https://elearning.fao.org/",
        (
            "Agronomy",
            "Food Safety",
            "Food Processing",
            "Soil Science",
        ),
        "beginner",
        FREE_CERTIFICATE,
    ),
    _open(
        "Fundamentals of accounting",
        "money-business/fundamentals-accounting/content-section-overview",
        "beginner",
        "Accounting",
        "Tally",
    ),
    _open(
        "Introduction to bookkeeping and accounting",
        "money-business/introduction-bookkeeping-and-accounting/content-section-0",
        "beginner",
        "Accounting",
    ),
    _open(
        "Fundamentals of cost accounting and environmental management accounting",
        "money-business/fundamentals-cost-accounting-and-environmental-management-accounting/content-section-0",
        "intermediate",
        "Cost Accounting",
        "Budgeting",
    ),
    _open(
        "Financial statement analysis and interpretation",
        "money-business/financial-statement-analysis-and-interpretation/content-section-0",
        "intermediate",
        "Financial Analysis",
        "Auditing",
    ),
    _open(
        "Risk management",
        "money-business/risk-management/content-section-overview",
        "intermediate",
        "Risk Management",
    ),
    _open(
        "Marketing in the 21st Century",
        "money-business/marketing-the-21st-century/content-section-0",
        "beginner",
        "Marketing",
        "Brand Management",
    ),
    _open(
        "Marketing communications in the digital age",
        "money-business/marketing/marketing-communications-the-digital-age/content-section-0",
        "intermediate",
        "Social Media Marketing",
        "Public Relations",
    ),
    _open(
        "Retail marketing",
        "money-business/business-strategy-studies/retail-marketing/content-section-0",
        "intermediate",
        "Customer Service",
    ),
    _open(
        "Human resources: recruitment and selection",
        "money-business/human-resources/human-resources-recruitment-and-selection/content-section-0",
        "beginner",
        "Recruiting",
        "Human Resources",
    ),
    _open(
        "Human Resource Management and EDI",
        "money-business/human-resource-management-and-edi/content-section-0",
        "intermediate",
        "Employee Relations",
        "People Operations",
    ),
    _open(
        "Exploring career mentoring and coaching",
        "money-business/exploring-career-mentoring-and-coaching/content-section-overview",
        "beginner",
        "Mentoring",
        "Training and Development",
    ),
    _open(
        "Effective communication in the workplace",
        "money-business/effective-communication-the-workplace/content-section-overview",
        "beginner",
        "Communication",
    ),
    _open(
        "Step up to leadership",
        "money-business/leadership-management/step-leadership/content-section-0",
        "beginner",
        "Team Leadership",
    ),
    _open(
        "Project governance and Project Management Office (PMO)",
        "money-business/project-governance-and-project-management-office-pmo/content-section-0",
        "intermediate",
        "Project Management",
        "Stakeholder Management",
    ),
    _open(
        "Business communication: writing a SWOT analysis",
        "money-business/business-communication-writing-swot-analysis/content-section-0",
        "beginner",
        "Business Analysis",
    ),
    _open(
        "Business models in strategic management",
        "money-business/business-models-strategic-management/content-section-0",
        "intermediate",
        "Strategic Planning",
    ),
    _open(
        "First steps in innovation and entrepreneurship",
        "money-business/first-steps-innovation-and-entrepreneurship/content-section-0",
        "beginner",
        "Business Development",
    ),
    _open(
        "Introduction to operations management",
        "money-business/business-strategy-studies/introduction-operations-management/content-section-0",
        "beginner",
        "Operations Management",
    ),
    _open(
        "Supply chain sustainability",
        "money-business/leadership-management/supply-chain-sustainability/content-section-0",
        "intermediate",
        "Supply Chain",
        "Procurement",
        "Logistics",
    ),
    _open(
        "Data analysis: visualisations in Excel",
        "science-maths-technology/data-analysis-visualisations-excel/content-section-0",
        "beginner",
        "Excel",
        "Data Analysis",
    ),
    _open(
        "Starting with law",
        "society-politics-law/starting-law/content-section-0",
        "beginner",
        "Legal Research",
    ),
    _open(
        "Company law in context",
        "society-politics-law/company-law-context/content-section-0",
        "intermediate",
        "Contract Law",
        "Regulatory Compliance",
    ),
    _open(
        "Introducing research in law and beyond",
        "society-politics-law/introducing-research-law-and-beyond/content-section-0",
        "intermediate",
        "Legal Research",
        "Legal Drafting",
    ),
    _open(
        "Carrying out research for policy and advocacy work",
        "society-politics-law/carrying-out-research-policy-and-advocacy-work/content-section-0",
        "intermediate",
        "Policy Analysis",
        "Research Methods",
    ),
    _open(
        "So, you want to be a nurse? A brief introduction to nursing",
        "health-sports-psychology/so-you-want-be-nurse-a-brief-introduction-nursing/content-section-0",
        "beginner",
        "Patient Care",
    ),
    _open(
        "An introduction to data and information in health and social care",
        "health-sports-psychology/an-introduction-data-and-information-health-and-social-care/content-section-0",
        "beginner",
        "Clinical Documentation",
    ),
    _open(
        "Understanding service improvement in healthcare",
        "health-sports-psychology/understanding-service-improvement-healthcare/content-section-0",
        "intermediate",
        "Healthcare Administration",
    ),
    _open(
        "Introducing public health",
        "health-sports-psychology/introducing-public-health/content-section-0",
        "beginner",
        "Public Health",
    ),
    _open(
        "An introduction to social work",
        "health-sports-psychology/social-care-social-work/an-introduction-social-work/content-section-0",
        "beginner",
        "Social Work",
    ),
    _open(
        "Making sense of mental health problems",
        "health-sports-psychology/making-sense-mental-health-problems/content-section-0",
        "beginner",
        "Counselling",
    ),
    _open(
        "The science of nutrition and healthy eating",
        "health-sports-psychology/health/the-science-nutrition-and-healthy-eating/content-section-overview",
        "beginner",
        "Nutrition",
    ),
    _open(
        "Medical statistics",
        "science-maths-technology/medical-statistics/content-section-0",
        "intermediate",
        "Clinical Research",
        "Statistics",
    ),
    _open(
        "Learning to teach: making sense of learning to teach",
        "education-development/learning-teach-making-sense-learning-teach/content-section-0",
        "beginner",
        "Teaching",
        "Classroom Management",
    ),
    _open(
        "Teaching and learning tricky topics",
        "education-development/learning/teaching-and-learning-tricky-topics/content-section-overview",
        "intermediate",
        "Curriculum Development",
        "Assessment Design",
    ),
    _open(
        "Take your teaching online",
        "education-development/education/take-your-teaching-online/content-section-overview",
        "beginner",
        "Instructional Design",
        "Teaching",
    ),
    _open(
        "Becoming an ethical researcher",
        "education-development/becoming-ethical-researcher/content-section-overview",
        "beginner",
        "Research Methods",
    ),
    _open(
        "Essay and report writing skills",
        "education-development/essay-and-report-writing-skills/content-section-0",
        "beginner",
        "Technical Writing",
        "Editing",
    ),
    _open(
        "Creative writing and critical reading",
        "history-the-arts/creative-writing-and-critical-reading/content-section-0",
        "intermediate",
        "Copywriting",
        "Editing",
    ),
    _open(
        "Design thinking",
        "science-maths-technology/design-innovation/design-thinking/content-section-0",
        "beginner",
        "Product Design",
        "Problem Solving",
    ),
    _open(
        "An introduction to interaction design",
        "science-maths-technology/an-introduction-interaction-design/content-section-0",
        "beginner",
        "UX Design",
        "User Research",
    ),
    _open(
        "Manufacturing",
        "science-maths-technology/design-innovation/manufacturing/content-section-0",
        "beginner",
        "Manufacturing Processes",
    ),
    _open(
        "Introducing engineering",
        "science-maths-technology/introducing-engineering/content-section-0",
        "beginner",
        "Mechanical Engineering",
        "Civil Engineering",
    ),
    _open(
        "Integrated safety, health and environmental management: An introduction",
        "digital-computing/integrated-safety-health-and-environmental-management-an-introduction/content-section-0",
        "beginner",
        "Health and Safety",
    ),
    _open(
        "Health and safety in the laboratory and field",
        "science-maths-technology/health-and-safety-the-laboratory-and-field/content-section-0",
        "beginner",
        "Laboratory Techniques",
        "Health and Safety",
    ),
    _open(
        "Understanding water quality",
        "nature-environment/environmental-studies/understanding-water-quality/content-section-0",
        "beginner",
        "Water Treatment",
    ),
    _open(
        "Environmental management and organisations",
        "nature-environment/environmental-management-and-organisations/content-section-0",
        "intermediate",
        "Environmental Assessment",
        "Environmental Engineering",
    ),
    _open(
        "Can renewable energy sources power the world?",
        "science-maths-technology/can-renewable-energy-sources-power-the-world/content-section-overview",
        "beginner",
        "Renewable Energy",
    ),
    _open(
        "Discovering chemistry",
        "science-maths-technology/chemistry/discovering-chemistry/content-section-overview",
        "beginner",
        "Chemistry",
    ),
    _open(
        "Can tourism be both responsible and sustainable?",
        "nature-environment/can-tourism-be-both-responsible-and-sustainable/content-section-0",
        "beginner",
        "Hospitality Management",
        "Travel Planning",
    ),
    _mit(
        "Finance Theory I", "15-401-finance-theory-i-fall-2008", "Financial Modelling", "Investment Analysis"
    ),
    _mit("Investments", "15-433-investments-spring-2003", "Investment Analysis", level="advanced"),
    _mit("Financial Management", "15-414-financial-management-summer-2003", "Financial Analysis", "Banking"),
    _mit("Principles of Microeconomics", "14-01sc-principles-of-microeconomics-fall-2011", "Economics"),
    _mit("Listening to the Customer", "15-821-listening-to-the-customer-fall-2002", "Market Research"),
    _mit("Strategic Management I", "15-902-strategic-management-i-fall-2006", "Strategic Planning"),
    _mit(
        "Negotiation and Conflict Management",
        "15-667-negotiation-and-conflict-management-spring-2001",
        "Negotiation",
    ),
    _mit(
        "Product Design and Development",
        "15-783j-product-design-and-development-spring-2006",
        "Product Management",
        "Product Design",
    ),
    _mit(
        "Supply Chain Planning",
        "15-762j-supply-chain-planning-spring-2011",
        "Supply Chain",
        "Inventory Management",
        level="advanced",
    ),
    _mit(
        "Optimization Methods in Management Science",
        "15-053-optimization-methods-in-management-science-spring-2013",
        "Industrial Engineering",
        "Operations Management",
    ),
    _mit(
        "Project Management",
        "1-040-project-management-spring-2009",
        "Construction Management",
        "Project Management",
        "Quantity Surveying",
    ),
    _mit(
        "Mechanics and Design of Concrete Structures",
        "1-054-mechanics-and-design-of-concrete-structures-spring-2004",
        "Structural Analysis",
        "Construction Materials",
        level="advanced",
    ),
    _mit(
        "Advanced Soil Mechanics",
        "1-361-advanced-soil-mechanics-fall-2004",
        "Geotechnical Engineering",
        "Soil Science",
        level="advanced",
    ),
    _mit(
        "Transportation Systems Analysis: Demand and Economics",
        "1-201j-transportation-systems-analysis-demand-and-economics-fall-2008",
        "Transportation Planning",
        level="advanced",
    ),
    _mit(
        "Water and Wastewater Treatment Engineering",
        "1-85-water-and-wastewater-treatment-engineering-spring-2006",
        "Water Treatment",
        "Environmental Engineering",
        level="advanced",
    ),
    _mit(
        "Ecology I: The Earth System",
        "1-018j-ecology-i-the-earth-system-fall-2009",
        "Environmental Assessment",
    ),
    _mit(
        "Chemical and Biological Reaction Engineering",
        "10-37-chemical-and-biological-reaction-engineering-spring-2007",
        "Chemical Engineering",
        "Process Design",
        level="advanced",
    ),
    _mit(
        "Internal Combustion Engines",
        "2-61-internal-combustion-engines-spring-2017",
        "Automotive Engineering",
        level="advanced",
    ),
    _mit("Introduction to Robotics", "2-12-introduction-to-robotics-fall-2005", "Robotics"),
    _mit(
        "Analysis and Design of Feedback Control Systems",
        "2-14-analysis-and-design-of-feedback-control-systems-spring-2014",
        "Control Systems",
        level="advanced",
    ),
    _mit(
        "Control of Manufacturing Processes (SMA 6303)",
        "2-830j-control-of-manufacturing-processes-sma-6303-spring-2008",
        "Quality Control",
        "Six Sigma",
        "Lean Manufacturing",
        level="advanced",
    ),
    _mit(
        "Fundamentals of Photovoltaics", "2-627-fundamentals-of-photovoltaics-fall-2013", "Renewable Energy"
    ),
    _mit(
        "Design of Medical Devices and Implants",
        "2-782j-design-of-medical-devices-and-implants-spring-2006",
        "Medical Devices",
        "Biomedical Engineering",
        level="advanced",
    ),
    _mit(
        "Principles of Pharmacology",
        "hst-151-principles-of-pharmacology-spring-2005",
        "Pharmacology",
        "Dispensing",
        level="advanced",
    ),
    _mit(
        "Musculoskeletal Pathophysiology",
        "hst-021-musculoskeletal-pathophysiology-january-iap-2006",
        "Anatomy",
        "Physiotherapy",
        level="advanced",
    ),
    _mit("Introductory Biology", "7-016-introductory-biology-fall-2018", "Biology", "Biotechnology"),
    _mit("Systems Microbiology", "20-106j-systems-microbiology-fall-2006", "Microbiology"),
    _mit(
        "Chemistry Laboratory Techniques",
        "5-301-chemistry-laboratory-techniques-january-iap-2012",
        "Laboratory Techniques",
        "Analytical Chemistry",
    ),
    _mit("Introduction to Psychology", "9-00sc-introduction-to-psychology-fall-2011", "Counselling"),
    _mit(
        "Introduction to Architecture & Environmental Design",
        "4-111-introduction-to-architecture-environmental-design-spring-2014",
        "Architectural Design",
        "Interior Design",
    ),
    _mit(
        "Introduction to Photography and Related Media",
        "4-341-introduction-to-photography-and-related-media-fall-2007",
        "Photography",
    ),
    _mit("Computer Networks", "6-829-computer-networks-fall-2002", "Networking", level="advanced"),
    _mit("Software Construction", "6-005-software-construction-spring-2016", "Software Testing", "Java"),
)


def courses_for(skill: str, *, limit: int = 2) -> list[Course]:
    """Courses that teach a skill, in catalogue order, with closest match first."""

    key = skill.casefold()
    matches = [
        ([name.casefold() for name in course.skills].index(key), position, course)
        for position, course in enumerate(COURSES)
        if key in {name.casefold() for name in course.skills}
    ]
    return [course for _, _, course in sorted(matches, key=lambda item: item[:2])[:limit]]
