export type CertificationStatus = "highly-recommended" | "recommended" | "redundant" | "saved" | "dismissed";

export interface Certification {
  id: string;
  title: string;
  provider: string;
  matchScore: number;
  impact: string;
  timeEstimate: string;
  why: string;
  status: CertificationStatus;
}

export function generateCertifications(domain: string, targetCareer: string): Certification[] {
  const certs: Certification[] = [];
  const domainLower = (domain || "technology").toLowerCase();

  if (domainLower.includes("data") || domainLower.includes("ai")) {
    certs.push({
      id: "cert_data_1",
      title: "Google Professional Data Engineer",
      provider: "Google Cloud",
      matchScore: 94,
      impact: "+22% Salary Bump",
      timeEstimate: "140 Hours",
      why: `Closes your Data Pipelines gap which is required in 85% of your target ${targetCareer} roles.`,
      status: "highly-recommended"
    });
    certs.push({
      id: "cert_data_2",
      title: "Deep Learning Specialization",
      provider: "Coursera",
      matchScore: 88,
      impact: "+15% Interview Rate",
      timeEstimate: "160 Hours",
      why: "Complements your Python proficiency, elevating you for senior Machine Learning roles.",
      status: "recommended"
    });
    certs.push({
      id: "cert_data_3",
      title: "Data Analysis with Python",
      provider: "IBM",
      matchScore: 45,
      impact: "Low Impact",
      timeEstimate: "80 Hours",
      why: "You already possess 90% of the basic analysis skills covered in this certification. Redundant for your level.",
      status: "redundant"
    });
  } else if (domainLower.includes("finance")) {
    certs.push({
      id: "cert_fin_1",
      title: "CFA Level I Preparation",
      provider: "CFA Institute",
      matchScore: 92,
      impact: "+25% Salary Bump",
      timeEstimate: "300 Hours",
      why: `Establishes fundamental investment analysis credibility required for ${targetCareer} roles.`,
      status: "highly-recommended"
    });
    certs.push({
      id: "cert_fin_2",
      title: "Financial Modeling & Valuation Analyst (FMVA)",
      provider: "CFI",
      matchScore: 85,
      impact: "+18% Interview Rate",
      timeEstimate: "120 Hours",
      why: "Provides practical, applied modeling skills that employers explicitly screen for in technical interviews.",
      status: "recommended"
    });
  } else if (domainLower.includes("marketing")) {
    certs.push({
      id: "cert_mkt_1",
      title: "Google Analytics Certification",
      provider: "Google",
      matchScore: 96,
      impact: "+12% Salary Bump",
      timeEstimate: "40 Hours",
      why: `Data-driven marketing is a non-negotiable requirement for 90% of ${targetCareer} roles.`,
      status: "highly-recommended"
    });
    certs.push({
      id: "cert_mkt_2",
      title: "Meta Certified Digital Marketing Associate",
      provider: "Meta",
      matchScore: 82,
      impact: "+15% Interview Rate",
      timeEstimate: "60 Hours",
      why: "Demonstrates practical proficiency in paid social execution.",
      status: "recommended"
    });
  } else if (domainLower.includes("design")) {
    certs.push({
      id: "cert_des_1",
      title: "Nielsen Norman UX Certification",
      provider: "NN/g",
      matchScore: 95,
      impact: "+15% Salary Bump",
      timeEstimate: "70 Hours",
      why: `Provides gold-standard industry validation for user testing methodologies relevant to ${targetCareer}.`,
      status: "highly-recommended"
    });
    certs.push({
      id: "cert_des_2",
      title: "Google UX Design Professional Certificate",
      provider: "Coursera",
      matchScore: 40,
      impact: "Low Impact",
      timeEstimate: "200 Hours",
      why: "You already have strong foundational design skills. This is too basic for your current trajectory.",
      status: "redundant"
    });
  } else {
    // Default / Technology fallback
    certs.push({
      id: "cert_tech_1",
      title: "AWS Certified Solutions Architect",
      provider: "Amazon Web Services",
      matchScore: 98,
      impact: "+18% Salary Bump",
      timeEstimate: "120 Hours",
      why: `Closes your Cloud gap which is required in 82% of your target ${targetCareer} roles.`,
      status: "highly-recommended"
    });
    certs.push({
      id: "cert_tech_2",
      title: "Certified Kubernetes Administrator",
      provider: "CNCF",
      matchScore: 85,
      impact: "+12% Interview Rate",
      timeEstimate: "160 Hours",
      why: "Complements your Docker proficiency, elevating you to Senior status.",
      status: "recommended"
    });
    certs.push({
      id: "cert_tech_3",
      title: "Meta Front-End Developer",
      provider: "Coursera",
      matchScore: 40,
      impact: "Low Impact",
      timeEstimate: "140 Hours",
      why: "You already possess 95% of the skills covered in this certification. Redundant for your current level.",
      status: "redundant"
    });
  }

  return certs;
}

export interface CertificationState {
  certifications: Certification[];
}

export function loadCertificationState(accountId: string, domain: string, targetCareer: string): CertificationState {
  const key = `glide_certs_${accountId}`;
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as CertificationState;
      // Generate fresh and merge to ensure new data reflects domain changes, but retain statuses
      const fresh = generateCertifications(domain, targetCareer);
      const mergedCerts = fresh.map(f => {
        const existing = parsed.certifications.find(r => r.id === f.id);
        return existing ? { ...f, status: existing.status } : f;
      });
      return { certifications: mergedCerts };
    }
  } catch (e) {
    console.warn("Failed to load certification state", e);
  }
  
  return { certifications: generateCertifications(domain, targetCareer) };
}

export function saveCertificationState(accountId: string, state: CertificationState) {
  const key = `glide_certs_${accountId}`;
  localStorage.setItem(key, JSON.stringify(state));
}
