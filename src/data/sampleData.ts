import { MasterProfile, JobPostingData } from '../types';

export const DEFAULT_MASTER_PROFILE: MasterProfile = {
  personalInfo: {
    fullName: 'Alex Morgan',
    email: 'alex.morgan.dev@gmail.com',
    phone: '(415) 892-4190',
    city: 'San Francisco',
    state: 'CA',
    linkedin: 'linkedin.com/in/alexmorgan-eng',
    github: 'github.com/alexmorgan-dev',
    portfolio: 'alexmorgan.dev',
    currentTitle: 'Staff Software Engineer & Technical Lead',
    photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
    showPhoto: true,
    photoShape: 'circle',
  },
  professionalSummary:
    'High-velocity software engineer and technical leader with 8+ years of experience architecting distributed cloud applications, resilient microservices, and reactive frontend experiences. Proven track record scaling platforms from 50k to 5M+ daily active users, slashing API latency by 45%, and leading cross-functional squads across product, design, and infrastructure.',
  detailedBiography:
    'I fell in love with computing and systems engineering when I first automated high-throughput data processing pipelines during university research. Since then, I have dedicated my career to building dependable, mission-critical software where reliability, compliance, and user empathy are paramount. Over the past 8+ years, I have thrived at the intersection of engineering craftsmanship and team leadership—taking pride not just in writing resilient code, but in mentoring rising developers and translating ambitious product goals into pragmatic, scalable systems. What drives me most is collaborating with teams that embrace empirical problem-solving and continuous improvement. When joining an organization, I bring a rigorous work ethic, deep respect for quality and testing protocols, and an eagerness to solve complex challenges that make a genuine difference in the world.',
  experiences: [
    {
      id: 'exp-1',
      company: 'Apex Cloud Systems',
      title: 'Senior Staff Software Engineer',
      location: 'San Francisco, CA',
      workMode: 'Hybrid',
      startDate: '2021',
      endDate: 'Present',
      isCurrent: true,
      bullets: [
        'Spearheaded architectural redesign of core event-processing pipeline handling 140M daily Kafka events, decreasing P99 latency from 320ms to 48ms.',
        'Mentored a high-performing squad of 11 engineers, establishing CI/CD automation and code review standards that elevated sprint velocity by 34%.',
        'Partnered with product managers and enterprise clients to launch automated tenant billing and usage metrics, unlocking $4.2M in annual recurring revenue.',
        'Championed migration from monolithic legacy backend to containerized Go/TypeScript microservices on Kubernetes, reducing AWS cloud infrastructure spend by 28%.',
      ],
    },
    {
      id: 'exp-2',
      company: 'Nova Digital Technologies',
      title: 'Lead Frontend & Full-Stack Engineer',
      location: 'New York, NY',
      workMode: 'Remote',
      startDate: '2018',
      endDate: '2021',
      isCurrent: false,
      bullets: [
        'Built enterprise design system in React, TypeScript, and Tailwind CSS adopted by 6 distributed product teams, cutting UI feature delivery cycles in half.',
        'Engineered real-time collaborative workspace canvas using WebSockets and CRDTs, supporting concurrent editing by up to 250 enterprise users per room.',
        'Optimized core web vitals and client-side rendering bundle sizes, improving Lighthouse performance score from 58 to 98 and boosting search conversion by 22%.',
        'Implemented rigorous end-to-end testing with Playwright and Jest, slashing production regression incidents by 40%.',
      ],
    },
    {
      id: 'exp-3',
      company: 'Vanguard Interactive',
      title: 'Software Engineer',
      location: 'Boston, MA',
      workMode: 'On-site',
      startDate: '2016',
      endDate: '2018',
      isCurrent: false,
      bullets: [
        'Developed RESTful and GraphQL APIs in Node.js and PostgreSQL for customer-facing fin-tech onboarding flows processing $15M+ in weekly transactions.',
        'Designed caching layer with Redis that reduced primary database query spikes by 60% during peak market open volatility.',
        'Collaborated with security compliance auditors to achieve SOC2 Type II certification.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      institution: 'University of California, Berkeley',
      degree: 'Bachelor of Science',
      fieldOfStudy: 'Computer Science & Engineering',
      graduationDate: '2016',
      honorsOrGpa: 'Magna Cum Laude (GPA: 3.84)',
      bullets: [
        'Relevant Coursework: Algorithms & Data Structures, Operating Systems, Database Management Systems',
        'Senior Project: Automated high-throughput data processing pipeline',
        'Member, Association for Computing Machinery (ACM)',
      ],
    },
  ],
  skills: {
    categories: [
      {
        category: 'Core Technical Skills',
        items: [
          'TypeScript',
          'JavaScript (ESNext)',
          'Go',
          'Python',
          'SQL / PostgreSQL',
          'Distributed Systems',
          'Microservices Architecture',
          'REST & GraphQL APIs',
          'Event-Driven Systems',
        ],
      },
      {
        category: 'Tools, Libraries & Frameworks',
        items: [
          'React 19',
          'Next.js',
          'Node.js / Express',
          'Tailwind CSS',
          'Docker & Kubernetes',
          'Kafka / RabbitMQ',
          'Redis',
          'AWS (ECS, Lambda, S3, RDS)',
          'CI/CD (GitHub Actions)',
        ],
      },
      {
        category: 'Leadership & Methodologies',
        items: [
          'Technical Strategy & Architecture',
          'Engineering Mentorship',
          'Cross-Functional Leadership',
          'System Scalability & Performance',
          'Agile / Scrum Delivery',
        ],
      },
    ],
  },
  projects: [
    {
      id: 'proj-1',
      name: 'Chronos Stream Engine',
      subtitle: 'High-throughput telemetry collector',
      bullets: [
        'Open-source distributed telemetry collector with zero-allocation buffer pools.',
        'Achieved sub-millisecond serialization latency.',
      ],
      technologies: ['Go', 'gRPC', 'Protobuf', 'Prometheus'],
      link: 'github.com/alexmorgan-dev/chronos-stream',
    },
    {
      id: 'proj-2',
      name: 'OmniUI Design System',
      subtitle: 'Accessible multi-tenant UI library',
      bullets: [
        'Accessible, multi-tenant UI component library with zero runtime CSS.',
        'Implemented automated WCAG AAA color contrast validation.',
      ],
      technologies: ['React', 'TypeScript', 'Tailwind', 'Storybook'],
      link: 'github.com/alexmorgan-dev/omni-ui',
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect – Professional',
      issuer: 'Amazon Web Services',
      year: '2023',
    },
    {
      id: 'cert-2',
      name: 'Certified Kubernetes Administrator (CKA)',
      issuer: 'Cloud Native Computing Foundation',
      year: '2022',
    },
  ],
};

export const SAMPLE_JOB_POSTINGS: JobPostingData[] = [
  {
    companyName: 'Stripe',
    jobTitle: 'Staff Software Engineer - Developer Platform',
    location: 'San Francisco, CA / Seattle, WA / Remote',
    employmentType: 'Full-time',
    department: 'Core Infrastructure & Developer Velocity',
    summary:
      'Stripe is building the financial infrastructure for the internet. The Developer Platform team builds the foundational runtime, developer tooling, and distributed services that power billions of transactions daily across millions of businesses worldwide.',
    keyRequirements: [
      '8+ years of professional software engineering experience in distributed systems',
      'Deep fluency in modern TypeScript/Node.js or Go/Java with high concurrency',
      'Proven expertise architecting fault-tolerant microservices and high-throughput event pipelines',
      'Track record driving large-scale architectural migrations across multi-team organizations',
      'Strong empathy for developer experience and API design ergonomics',
    ],
    responsibilities: [
      'Architect and scale the core developer services and telemetry pipelines processing millions of events per second',
      'Drive P99 latency reductions and 99.999% availability across critical payment paths',
      'Mentor senior engineers and influence engineering-wide architectural guidelines and standards',
      'Collaborate with product and security leadership to design resilient multi-region architectures',
    ],
    preferredQualifications: [
      'Experience with Kafka, Kubernetes, and cloud infrastructure at scale',
      'Prior contributions to developer tooling or open-source infrastructure',
    ],
    companyValuesAndCulture: [
      'Operating with macro optimism and micro urgency',
      'Deep craft and uncompromising code quality',
      'Users first: relentless focus on developer ergonomics and reliability',
    ],
    atsKeywords: [
      'Distributed Systems',
      'Microservices',
      'High Concurrency',
      'Kafka',
      'Kubernetes',
      'High-Throughput',
      'P99 Latency',
      'TypeScript',
      'Go',
      'AWS',
      'API Design',
      'Fault Tolerance',
      'Scalability',
      'Developer Velocity',
    ],
    salaryRange: '$225,000 - $310,000 + Equity + Comprehensive Benefits',
    url: 'https://stripe.com/jobs/staff-software-engineer-developer-platform',
  },
  {
    companyName: 'Vercel',
    jobTitle: 'Lead Full-Stack Engineer - Next.js & AI Runtime',
    location: 'Remote (Global)',
    employmentType: 'Full-time',
    department: 'Product Engineering',
    summary:
      'Vercel provides the developer platform to build, scale, and secure a faster web. We are looking for an experienced Lead Full-Stack Engineer to drive the next evolution of our web runtime and generative AI streaming integration.',
    keyRequirements: [
      '6+ years developing modern web applications with React, Next.js, and TypeScript',
      'Expertise in frontend performance optimization, SSR/SSG/ISR, and streaming protocols (SSE, WebSockets)',
      'Solid experience with Node.js backends, edge runtimes, and distributed caches',
      'Demonstrated experience leading feature development from concept to global scale',
    ],
    responsibilities: [
      'Lead design and implementation of real-time streaming interfaces for next-generation AI workflows',
      'Collaborate with design and product teams to deliver accessible, pixel-perfect user experiences',
      'Benchmark and optimize client bundle footprints and server rendering times',
    ],
    preferredQualifications: [
      'Prior work on design systems or web frameworks',
      'Experience with AI SDKs and streaming chunk transformers',
    ],
    companyValuesAndCulture: [
      'Speed and simplicity in everything we ship',
      'Extreme attention to aesthetic and performance details',
      'Open-source first mindset',
    ],
    atsKeywords: [
      'React 19',
      'Next.js',
      'TypeScript',
      'Streaming Protocols',
      'Edge Runtime',
      'Web Performance',
      'Lighthouse',
      'Design Systems',
      'Tailwind CSS',
      'Node.js',
      'Distributed Caching',
    ],
    salaryRange: '$190,000 - $260,000 + Stock Options',
    url: 'https://vercel.com/careers/lead-full-stack-engineer',
  },
];

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

// Current year down 60 years prior (e.g. 2026 down to 1966)
const currentCalYear = new Date().getFullYear();
export const YEAR_OPTIONS: string[] = Array.from({ length: 61 }, (_, i) =>
  String(currentCalYear - i)
);

// Map common month abbreviations, numeric strings, and full names
const MONTH_LOOKUP: Record<string, string> = {
  '1': 'January',
  '01': 'January',
  jan: 'January',
  january: 'January',
  '2': 'February',
  '02': 'February',
  feb: 'February',
  february: 'February',
  '3': 'March',
  '03': 'March',
  mar: 'March',
  march: 'March',
  '4': 'April',
  '04': 'April',
  apr: 'April',
  april: 'April',
  '5': 'May',
  '05': 'May',
  may: 'May',
  '6': 'June',
  '06': 'June',
  jun: 'June',
  june: 'June',
  '7': 'July',
  '07': 'July',
  jul: 'July',
  july: 'July',
  '8': 'August',
  '08': 'August',
  aug: 'August',
  august: 'August',
  '9': 'September',
  '09': 'September',
  sep: 'September',
  sept: 'September',
  september: 'September',
  '10': 'October',
  oct: 'October',
  october: 'October',
  '11': 'November',
  nov: 'November',
  november: 'November',
  '12': 'December',
  dec: 'December',
  december: 'December',
};

export function parseDateToMonthYear(
  dateStr: string | undefined
): { month: string; year: string; isPresent: boolean } {
  if (!dateStr || !dateStr.trim()) {
    return { month: '', year: '', isPresent: true };
  }
  const trimmed = dateStr.trim();
  if (/^(present|current|now|ongoing)$/i.test(trimmed)) {
    return { month: '', year: '', isPresent: true };
  }

  // 1. Check mm/yyyy or mm/yy or mm-yyyy (e.g. "06/2024", "6/2024", "06/24")
  const slashDashMatch = trimmed.match(/^(\d{1,2})[\/\-](\d{2,4})$/);
  if (slashDashMatch) {
    const rawMonth = slashDashMatch[1];
    let rawYear = slashDashMatch[2];
    if (rawYear.length === 2) {
      const yrNum = parseInt(rawYear, 10);
      rawYear = String(yrNum > 50 ? 1900 + yrNum : 2000 + yrNum);
    }
    const month = MONTH_LOOKUP[rawMonth] || '';
    return { month, year: rawYear, isPresent: false };
  }

  // 2. Check yyyy-mm or yyyy/mm (e.g. "2024-06")
  const yyyyMmMatch = trimmed.match(/^(\d{4})[\/\-](\d{1,2})$/);
  if (yyyyMmMatch) {
    const rawYear = yyyyMmMatch[1];
    const rawMonth = yyyyMmMatch[2];
    const month = MONTH_LOOKUP[rawMonth] || '';
    return { month, year: rawYear, isPresent: false };
  }

  // 3. Check "Month Year" (e.g. "June 2024", "Jun 2024", "June, 2024")
  const textYearMatch = trimmed.match(/^([a-zA-Z]+)[,\s]+(\d{2,4})$/);
  if (textYearMatch) {
    const mStr = textYearMatch[1].toLowerCase();
    let rawYear = textYearMatch[2];
    if (rawYear.length === 2) {
      const yrNum = parseInt(rawYear, 10);
      rawYear = String(yrNum > 50 ? 1900 + yrNum : 2000 + yrNum);
    }
    const month = MONTH_LOOKUP[mStr] || '';
    return { month, year: rawYear, isPresent: false };
  }

  // 4. Standalone 4-digit year (e.g. "2024")
  const yearMatch = trimmed.match(/^(\d{4})$/);
  if (yearMatch) {
    return { month: '', year: yearMatch[1], isPresent: false };
  }

  return { month: '', year: trimmed, isPresent: false };
}

export function formatMonthYearToDisplay(
  month: string | undefined,
  year: string | undefined,
  isPresent?: boolean
): string {
  if (isPresent) return 'Present';
  const m = (month || '').trim();
  const y = (year || '').trim();
  if (!y && !m) return 'Present';
  if (m && y) return `${m} ${y}`;
  return y || m || 'Present';
}

export function normalizeMasterProfile(raw: Partial<MasterProfile> | null | undefined): MasterProfile {
  if (!raw) return { ...DEFAULT_MASTER_PROFILE };
  return {
    personalInfo: {
      fullName: raw.personalInfo?.fullName || DEFAULT_MASTER_PROFILE.personalInfo.fullName,
      preferredName: raw.personalInfo?.preferredName || '',
      email: raw.personalInfo?.email || '',
      phone: raw.personalInfo?.phone || '',
      city: raw.personalInfo?.city || DEFAULT_MASTER_PROFILE.personalInfo.city,
      state: raw.personalInfo?.state || DEFAULT_MASTER_PROFILE.personalInfo.state,
      linkedin: raw.personalInfo?.linkedin || '',
      github: raw.personalInfo?.github || '',
      portfolio: raw.personalInfo?.portfolio || '',
      currentTitle: raw.personalInfo?.currentTitle || 'Software Engineer',
      pronouns: raw.personalInfo?.pronouns || '',
      photoUrl: raw.personalInfo?.photoUrl,
      showPhoto: raw.personalInfo?.showPhoto ?? false,
      photoShape: raw.personalInfo?.photoShape || 'circle',
    },
    professionalSummary: raw.professionalSummary || '',
    detailedBiography: raw.detailedBiography || '',
    experiences: Array.isArray(raw.experiences)
      ? raw.experiences.map((exp, idx) => {
          const parsedStart = parseDateToMonthYear(exp.startDate);
          const parsedEnd = parseDateToMonthYear(exp.endDate);

          const startMonth = exp.startMonth || parsedStart.month;
          const startYear = exp.startYear || parsedStart.year;

          // If end date is left empty or marked ongoing, infer "Present"
          const isOngoing =
            exp.isCurrent ??
            (!exp.endDate || !exp.endDate.trim() || parsedEnd.isPresent);

          const endMonth = isOngoing ? '' : exp.endMonth || parsedEnd.month;
          const endYear = isOngoing ? '' : exp.endYear || parsedEnd.year;

          const formattedStart = exp.startDate
            ? exp.startDate
            : formatMonthYearToDisplay(startMonth, startYear, false);

          const formattedEnd = isOngoing
            ? 'Present'
            : exp.endDate
            ? exp.endDate
            : formatMonthYearToDisplay(endMonth, endYear, false);

          return {
            id: exp.id || `exp-${idx}-${Date.now()}`,
            company: exp.company || 'Company',
            title: exp.title || 'Role',
            industry: exp.industry || '',
            city: exp.city || '',
            state: exp.state || '',
            location: exp.location || '',
            workMode:
              exp.workMode ||
              (exp.location?.toLowerCase().includes('remote')
                ? 'Remote'
                : exp.location?.toLowerCase().includes('hybrid')
                ? 'Hybrid'
                : 'On-site'),
            startDate: formattedStart,
            endDate: formattedEnd,
            startMonth,
            startYear,
            endMonth,
            endYear,
            isCurrent: isOngoing,
            bullets: Array.isArray(exp.bullets) ? exp.bullets : [],
            includedInResume: exp.includedInResume !== false,
          };
        })
      : [],
    education: Array.isArray(raw.education)
      ? raw.education.map((edu, idx) => ({
          id: edu.id || `edu-${idx}-${Date.now()}`,
          institution: edu.institution || '',
          degree: edu.degree || '',
          fieldOfStudy: edu.fieldOfStudy || '',
          educationMode: edu.educationMode || 'On-site',
          startingYear: edu.startingYear || '',
          graduationDate: edu.graduationDate || '',
          honorsOrGpa: edu.honorsOrGpa || '',
          bullets: Array.isArray(edu.bullets) ? edu.bullets : [],
        }))
      : [],
    skills: {
      categories: Array.isArray(raw.skills?.categories)
        ? raw.skills.categories
        : [],
    },
    projects: Array.isArray(raw.projects)
      ? raw.projects.map((proj, idx) => ({
          id: proj.id || `proj-${idx}-${Date.now()}`,
          name: proj.name || 'Project',
          bullets: Array.isArray(proj.bullets) ? proj.bullets : [],
          technologies: Array.isArray(proj.technologies) ? proj.technologies : [],
          link: proj.link || '',
        }))
      : [],
    certifications: Array.isArray(raw.certifications)
      ? raw.certifications.map((cert, idx) => ({
          id: cert.id || `cert-${idx}-${Date.now()}`,
          name: cert.name || '',
          issuer: cert.issuer || '',
          year: cert.year || '',
        }))
      : [],
  };
}
