import { plainText } from "./intentModel.ts";

/** One-line meanings, so Copilot can explain any skill in GLIDE and common career words. */
const MEANINGS: Record<string, string> = {
  "3D Modelling":
    "building a digital three-dimensional shape of an object, used in design, games and engineering",
  Accounting: "recording and reporting a business's money, so that others can trust the figures",
  "Adobe Creative Suite": "Adobe's design programs, such as Photoshop and Illustrator",
  Aerodynamics: "how air moves around objects such as wings, and the forces it creates",
  Agile:
    "building work in short rounds and adjusting after each one, instead of planning everything at the start",
  Agronomy: "the science of growing crops and caring for soil",
  "Aircraft Structures": "how the body and wings of an aircraft are built to carry loads safely",
  "Analytical Chemistry": "finding out what a substance contains and how much of it",
  Anatomy: "the structure of the body and how its parts fit together",
  Animation: "making images appear to move, for film, games or teaching",
  "Architectural Design": "planning buildings that are safe, useful and pleasant",
  "Artificial Intelligence":
    "making computers do tasks that normally need human thinking, such as understanding language or recognising images",
  "Assessment Design": "making tests and tasks that fairly show what someone has learned",
  Auditing: "checking a company's records independently to see if they are true and fair",
  AutoCAD: "a program for accurate 2D and 3D engineering drawings",
  Automation: "letting machines or software do repeated work without a person doing each step",
  "Automotive Engineering": "designing and improving vehicles and their systems",
  AWS: "Amazon's cloud service, where companies rent computers, storage and databases",
  Banking: "how banks take deposits, lend money and manage risk",
  BIM: "Building Information Modelling: one shared 3D model that holds a building's design, quantities and schedule",
  Biology: "the study of living things",
  "Biomedical Engineering": "using engineering to solve medical problems, such as implants and devices",
  Biotechnology: "using living cells to make useful products such as medicines or better crops",
  "Brand Management": "shaping how people see and remember a product",
  Budgeting: "planning how money will be spent and checking it stays on track",
  "Business Analysis": "finding out what a business needs and turning it into clear requirements",
  "Business Development": "finding new customers, partners and markets",
  "C++": "a fast programming language used in games, devices and performance-heavy software",
  CAD: "Computer-Aided Design: drawing and modelling parts on a computer",
  "Chemical Engineering": "turning raw materials into useful products safely and at large scale",
  Chemistry: "the study of substances and how they react",
  "CI/CD": "automatically testing and releasing software every time the code changes",
  "Circuit Design": "planning how electronic parts connect to do a job",
  "Civil Engineering": "designing and building roads, bridges, buildings and water systems",
  "Classroom Management": "keeping a class focused and respectful so that everyone can learn",
  "Clinical Documentation": "writing accurate patient records",
  "Clinical Research": "testing treatments on people carefully and ethically",
  "Cloud Computing":
    "renting computers, storage and software over the internet instead of owning the machines",
  Communication: "sharing ideas clearly, and listening well",
  "Computer Vision": "teaching computers to understand images and video",
  "Construction Management": "running a building project on time, safely and within budget",
  "Construction Materials": "how concrete, steel, soil and other materials behave and are tested",
  "Content Strategy": "deciding what content to make, for whom and why",
  "Contract Law": "the rules that make agreements binding",
  "Control Systems": "making a machine hold a wanted state by measuring and correcting, like a thermostat",
  Copywriting: "writing words that persuade people to act",
  "Cost Accounting": "working out what each product or activity really costs",
  Counselling: "helping people talk through problems and find their own way forward",
  CSS: "the language that controls how a web page looks: colours, spacing and layout",
  "Curriculum Development": "planning what is taught and in what order",
  "Customer Relationship Management":
    "keeping track of customers and looking after them, often with CRM software",
  "Customer Service": "helping customers and solving their problems",
  Cybersecurity: "protecting computers, networks and data from attack",
  "Data Analysis": "cleaning and exploring data to answer a question",
  "Data Science":
    "using statistics, programming and subject knowledge to learn from data and make predictions",
  "Deep Learning": "machine learning with many-layered neural networks; strong with images, speech and text",
  "Digital Electronics": "circuits that work with only two states, 0 and 1",
  "Digital Marketing": "promoting products through search, social media, email and websites",
  Dispensing: "preparing and giving medicines correctly with the right advice",
  Docker: "packing software with everything it needs, so that it runs the same on any computer",
  Economics: "how people, companies and countries use limited resources",
  Editing: "improving text or media so that it is clear and correct",
  "Electrical Engineering": "working with electricity: power, machines and circuits",
  "Embedded C": "C programming for small computers inside devices",
  "Employee Relations": "keeping a fair and healthy relationship between staff and employer",
  "Environmental Assessment": "studying how a project will affect nature and people before it starts",
  "Environmental Engineering": "protecting air, water and land with engineering",
  "Event Planning": "organising events: place, people, budget and timing",
  Excel: "a spreadsheet program for calculations, tables and charts",
  "Experimental Design": "planning a test so that its result can be trusted",
  "Fashion Design": "designing clothes and accessories",
  FastAPI: "a Python tool for building web APIs quickly",
  Figma: "an online tool for designing app and website screens together",
  "Financial Analysis": "reading financial figures to judge how a business is doing",
  "Financial Modelling":
    "building a spreadsheet that predicts a company's finances under different assumptions",
  "Finite Element Analysis":
    "splitting a part into small pieces on a computer to see how it bends, heats or breaks",
  "Flight Mechanics": "how aircraft climb, turn and stay stable",
  Flutter: "Google's toolkit for making Android and iPhone apps from one codebase",
  "Food Processing": "turning raw food into safe products that keep",
  "Food Safety": "preventing food from making people ill",
  "Generative AI": "AI that creates new text, images, sound or code from a request",
  "Geotechnical Engineering": "how soil and rock behave under foundations, tunnels and dams",
  GIS: "Geographic Information Systems: storing and studying data on maps",
  Git: "a tool that records every change to code, so that teams can work together and undo mistakes",
  "Graphic Design": "combining text, images and layout to communicate an idea",
  "Health and Safety": "finding risks at work and preventing injuries",
  "Healthcare Administration": "running hospitals and clinics",
  "Hospitality Management": "running hotels, restaurants and guest services",
  HTML: "the language that gives a web page its structure: headings, text, links and forms",
  "Human Resources": "hiring, supporting and developing an organisation's people",
  "Industrial Engineering": "making production systems faster, safer and less wasteful",
  "Instructional Design": "designing courses that help people really learn",
  "Interior Design": "planning indoor spaces that are useful and pleasant",
  "Inventory Management": "keeping the right amount of stock: not too much, not too little",
  "Investment Analysis": "judging whether an investment is worth its risk",
  Java: "a widely used programming language for company systems and Android apps",
  JavaScript: "the programming language that makes web pages interactive",
  Journalism: "finding, checking and reporting news",
  "Jupyter Notebook": "a page that mixes code, results and notes; popular for data work",
  Kotlin: "the modern language for Android apps",
  Kubernetes: "a system that runs and scales many containers across many computers",
  "Laboratory Techniques": "handling samples and equipment safely and accurately",
  "Lean Manufacturing": "removing waste from production",
  "Legal Drafting": "writing precise legal documents",
  "Legal Research": "finding the laws and past cases that apply to a problem",
  Linux: "a free operating system that runs most servers",
  LLMs: "Large Language Models: AI trained on huge amounts of text that can write, summarise and answer",
  Logistics: "moving and storing goods so that they arrive on time",
  "Machine Learning": "letting a computer find patterns in examples instead of giving it every rule",
  "Manufacturing Processes": "the ways things are made, such as casting, machining and welding",
  "Market Research": "finding out what customers want and what competitors do",
  Marketing: "understanding customers and showing them why a product is worth it",
  MATLAB: "a program for engineering calculations, simulation and plots",
  "Mechanical Engineering": "designing and improving machines and moving parts",
  "Medical Devices": "equipment used to diagnose or treat patients",
  Mentoring: "helping someone grow by sharing experience",
  Microbiology: "the study of bacteria, viruses and other tiny life",
  Microcontrollers: "small computers on one chip that control devices; Arduino boards use them",
  MLOps:
    "keeping machine-learning models running well after they are built: releasing, watching and updating them",
  "Mobile App Development": "building apps for phones",
  MongoDB: "a database that stores flexible documents instead of tables",
  MySQL: "a popular free database that uses SQL",
  Negotiation: "reaching an agreement both sides can accept",
  Networking: "connecting computers so that they can exchange data",
  "Neural Networks":
    "layers of simple connected calculations, loosely inspired by the brain, that learn from examples",
  NLP: "Natural Language Processing: teaching computers to work with human language",
  "Node.js": "a way to run JavaScript on a server",
  NumPy: "a Python library for fast calculations with lists and grids of numbers",
  Nutrition: "how food affects health",
  "Operations Management": "running the daily work of an organisation efficiently",
  Pandas: "a Python library for working with tables of data",
  "Patient Care": "looking after a patient's safety, comfort and treatment",
  "PCB Design": "planning the board that holds and connects electronic parts",
  "People Operations": "running the everyday systems that support employees",
  Pharmacology: "how medicines act in the body",
  Photography: "making images with light, framing and timing",
  Physiotherapy: "restoring movement and reducing pain through exercise and hands-on treatment",
  "Policy Analysis": "studying whether a rule or public plan will work",
  PostgreSQL: "a powerful free database that uses SQL; GLIDE itself runs on it",
  "Power BI": "Microsoft's tool for turning data into dashboards",
  "Power Electronics": "controlling and converting electrical power, as in chargers and motor drives",
  "Power Systems": "how electricity is generated, carried and delivered",
  "Problem Solving": "breaking a difficulty into parts, testing ideas and choosing one that works",
  "Process Design": "planning the steps that turn inputs into a product",
  Procurement: "buying what an organisation needs at the right price and quality",
  "Product Design": "shaping a product so that it is useful, easy to use and possible to make",
  "Product Management": "deciding what a product should do next and why",
  "Project Management": "planning work, people, time and money so that a project finishes well",
  "Prompt Engineering": "writing clear instructions so that an AI model gives useful answers",
  "Public Health": "protecting the health of whole communities",
  "Public Relations": "managing how the public sees an organisation",
  "Public Speaking": "speaking to a group clearly and with confidence",
  Python: "an easy-to-read programming language used for data, AI, automation and websites",
  PyTorch: "a library for building deep-learning models",
  "Quality Control": "checking products so that faults are found early",
  "Quantity Surveying": "estimating and controlling the cost of construction",
  React: "a JavaScript library for building web pages from reusable pieces",
  Recruiting: "finding and choosing the right people for a job",
  "Regulatory Compliance": "making sure an organisation follows the rules",
  "Renewable Energy": "power from sources that don't run out, such as sun and wind",
  "Research Methods": "ways to ask a question and collect evidence properly",
  "REST APIs": "a common way for programs to exchange data over the web using addresses and simple actions",
  "Risk Management": "finding what could go wrong and preparing for it",
  Robotics: "designing machines that sense, decide and move",
  Sales: "helping customers choose and buy",
  "scikit-learn": "a Python library with ready-made machine-learning methods",
  SEO: "Search Engine Optimisation: helping a page appear higher in search results",
  "Six Sigma": "a method that uses data to reduce faults in a process",
  "Social Media Marketing": "promoting something through social networks",
  "Social Work": "supporting people and families through difficult situations",
  "Software Testing": "checking that software does what it should, and finding faults before users do",
  "Soil Science": "what soil is made of and how it supports plants",
  SolidWorks: "a 3D program for designing mechanical parts",
  SQL: "the language used to ask questions of a database",
  "Stakeholder Management": "keeping everyone affected by a project informed and involved",
  Statistics: "collecting and understanding numbers, including how sure you can be",
  "Strategic Planning": "deciding long-term goals and how to reach them",
  "Structural Analysis": "working out whether a building or bridge can carry its loads",
  "Supply Chain": "everything between raw material and the customer",
  Surveying: "measuring land accurately for maps and construction",
  Tableau: "a tool for interactive charts and dashboards",
  Tally: "accounting software widely used by Indian businesses",
  Taxation: "how taxes are calculated and paid",
  Teaching: "helping others understand and practise something",
  "Team Leadership": "guiding a group and helping each person do well",
  "Technical Writing": "explaining technical things so that the reader can use them",
  TensorFlow: "Google's library for building and running machine-learning models",
  Thermodynamics: "how heat and energy move and do work",
  "Training and Development": "helping employees learn what their work needs",
  "Transportation Planning": "planning roads, traffic and public transport",
  "Travel Planning": "organising trips: routes, stays, budget and documents",
  TypeScript: "JavaScript with types, which catches many mistakes before the code runs",
  Typography: "choosing and arranging letters so that text reads well",
  "User Research": "learning what users need by watching and asking them",
  "UX Design": "making a product easy and pleasant to use",
  Verilog: "a language for describing digital circuits",
  "Video Editing": "cutting and arranging footage into a story",
  "VLSI Design": "designing chips that hold a very large number of transistors",
  "Water Treatment": "making water safe to drink or to release",
  // Common words that are not skills in the catalogue
  API: "a fixed way for two programs to ask each other for something",
  RAG: "Retrieval-Augmented Generation: a language model first looks up documents, then answers from them. GLIDE does not use it",
  "Data Engineering": "building the systems that collect and prepare data for others",
  DevOps: "software and operations people working together, with automation, to release often and safely",
  "Internet of Things": "everyday devices with sensors that share data over the internet",
  Blockchain: "a shared record book kept by many computers, where old entries are very hard to change",
  Algorithm: "a clear list of steps that solves a problem",
  "Data Structures": "ways to arrange data, such as lists and trees, so that programs can use it quickly",
  Aptitude: "the number, logic and language questions many companies use in their first round",
  Internship: "a short period of real work where you learn on the job",
  "Soft Skills": "how you work with people: communication, teamwork, being reliable",
  ATS: "Applicant Tracking System: software that reads resumes before a person does, so simple layouts and exact skill words help",
  Portfolio: "a small collection of your own work that shows what you can do",
  "Group Discussion":
    "a round where candidates discuss a topic together; listening and building on others counts as much as talking",
  GATE: "an Indian entrance exam for engineering master's courses and some public-sector jobs",
};

const ALIASES: Record<string, string> = {
  ai: "Artificial Intelligence",
  ml: "Machine Learning",
  dl: "Deep Learning",
  llm: "LLMs",
  "large language model": "LLMs",
  "natural language processing": "NLP",
  "gen ai": "Generative AI",
  genai: "Generative AI",
  fea: "Finite Element Analysis",
  hr: "Human Resources",
  js: "JavaScript",
  iot: "Internet of Things",
  dsa: "Data Structures",
  vlsi: "VLSI Design",
  ux: "UX Design",
  "rest api": "REST APIs",
  crm: "Customer Relationship Management",
  pcb: "PCB Design",
  gd: "Group Discussion",
  cloud: "Cloud Computing",
  algorithms: "Algorithm",
  "cyber security": "Cybersecurity",
  "power bi": "Power BI",
  spreadsheet: "Excel",
};

const TERMS = [
  ...Object.keys(MEANINGS).map((name) => [plainText(name), name] as const),
  ...Object.entries(ALIASES),
].sort((a, b) => b[0].length - a[0].length);

/** Names of the known terms in a question, in the order they are written. */
export function termsIn(question: string): string[] {
  let text = ` ${plainText(question)} `;
  const found: Array<[number, string]> = [];
  for (const [phrase, name] of TERMS) {
    const at = text.indexOf(` ${phrase} `);
    if (at < 0) continue;
    if (!found.some(([, known]) => known === name)) found.push([at, name]);
    // Blank it out, so that "machine learning" is not also read as a shorter term.
    text = text.replace(` ${phrase} `, ` ${"_".repeat(phrase.length)} `);
  }
  return found.sort((a, b) => a[0] - b[0]).map(([, name]) => name);
}

export const meaningOf = (term: string): string | undefined => MEANINGS[term];

const PLURAL = new Set([
  "LLMs",
  "Neural Networks",
  "Medical Devices",
  "Microcontrollers",
  "Soft Skills",
  "Data Structures",
  "Research Methods",
  "Manufacturing Processes",
]);

/** An explanation of one term, or of several next to each other. */
export function explain(terms: string[]): string {
  return terms
    .slice(0, 3)
    .map((term) => `**${term}** ${PLURAL.has(term) ? "are" : "is"} ${MEANINGS[term]}.`)
    .join("\n\n");
}

const DEFINITION_WORDS =
  /\b(what|whats|is|are|does|do|mean|means|meaning|of|the|a|an|define|definition|explain|difference|different|between|and|or|vs|versus|compare|with|in|simple|words|me|tell|about|to|how|work|works|basically|exactly|by|you|can|please|stand|stands|for|full|form|from|term|concept)\b/g;

/** The terms of a question such as "what is SQL?"; empty when the question asks for something else. */
export function definitionTerms(question: string): string[] {
  const text = plainText(question);
  if (!/\b(what|whats|define|definition|explain|meaning|mean|difference|vs|versus|full form)\b/.test(text))
    return [];
  const terms = termsIn(question);
  let rest = ` ${text} `;
  for (const [phrase] of TERMS) rest = rest.replace(` ${phrase} `, " ");
  return rest.replace(DEFINITION_WORDS, " ").trim() ? [] : terms;
}
