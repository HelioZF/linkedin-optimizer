export interface LinkedInProfile {
  fullName: string;
  headline: string;
  location: string;
  about: string;
  profileUrl: string;
  photoUrl?: string;
  connectionCount?: string;
  experience: Experience[];
  education: Education[];
  skills: string[];
  certifications: Certification[];
  languages: Language[];
  recommendations: Recommendation[];
  featuredItems: string[];
  rawSections: Record<string, string>;
}

export interface Experience {
  title: string;
  company: string;
  companyUrl?: string;
  duration: string;
  location?: string;
  description: string;
  isCurrent: boolean;
}

export interface Education {
  school: string;
  degree: string;
  field?: string;
  duration: string;
  description?: string;
}

export interface Certification {
  name: string;
  issuer: string;
  date?: string;
}

export interface Language {
  name: string;
  proficiency?: string;
}

export interface Recommendation {
  author: string;
  relationship?: string;
  text: string;
}

export interface ProfileAnalysis {
  overallScore: number;
  sections: SectionAnalysis[];
  quickWins: string[];
  strategicImprovements: string[];
  keywordSuggestions: string[];
  rewrittenHeadline?: string;
  rewrittenAbout?: string;
}

export interface SectionAnalysis {
  section: string;
  score: number;
  strengths: string[];
  improvements: string[];
}
