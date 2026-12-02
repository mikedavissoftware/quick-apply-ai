import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { marked } from 'marked';
import mammoth from 'mammoth';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.use(express.json({ limit: '10mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Candidate models in prioritized order (allowed per gemini-api SKILL guidelines)
const CANDIDATE_MODELS = [
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.6-flash',
  'gemini-3.7-flash',
  'gemini-3.8-flash',
];

// Helper: clean JSON text from any Markdown fence blocks
function cleanJsonText(rawText: string): string {
  let cleaned = rawText.trim();
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/i, '').replace(/\s*```$/, '');
  }
  return cleaned.trim();
}

// Multi-model resilience engine with timeout & instant model cascade on capacity errors
async function generateWithModelFallback<T>(
  generateFn: (model: string) => Promise<T>,
  timeoutMs = 30000
): Promise<T> {
  let lastError: any;

  for (let mIdx = 0; mIdx < CANDIDATE_MODELS.length; mIdx++) {
    const model = CANDIDATE_MODELS[mIdx];
    try {
      const result = await Promise.race([
        generateFn(model),
        new Promise<never>((_, reject) =>
          setTimeout(
            () => reject(new Error(`Model "${model}" timed out after ${timeoutMs}ms`)),
            timeoutMs
          )
        ),
      ]);
      return result;
    } catch (err: any) {
      lastError = err;
      console.warn(
        `[AI Engine] Model "${model}" hit capacity limits or failed (${err?.status || 'Error'}: ${
          err?.message?.slice(0, 100) || err
        }). Immediately cascading to fallback candidate [${
          CANDIDATE_MODELS[mIdx + 1] || 'none'
        }]...`
      );
      continue;
    }
  }

  throw lastError;
}

// Helper: clean and user-friendly error message
function formatErrorMessage(err: any, fallback: string): string {
  const msg = err?.message || String(err || '');
  if (
    msg.includes('503') ||
    msg.includes('high demand') ||
    msg.includes('spike') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('DEADLINE_EXCEEDED')
  ) {
    return 'The AI service is experiencing elevated network traffic. Please try clicking again in a few seconds.';
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return 'Rate limit reached. Please wait a few seconds before trying again.';
  }
  return msg || fallback;
}

// Health check endpoint
app.get('/api/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    hasApiKey: !!process.env.GEMINI_API_KEY,
  });
});

// Helper: extract schema.org JobPosting JSON-LD if present in HTML
function extractJsonLdJob(html: string): string | null {
  try {
    const jsonLdRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let match;
    while ((match = jsonLdRegex.exec(html)) !== null) {
      try {
        const parsed = JSON.parse(match[1]);
        const job = Array.isArray(parsed)
          ? parsed.find((item: any) => item['@type'] === 'JobPosting')
          : parsed['@type'] === 'JobPosting'
          ? parsed
          : null;

        if (job) {
          const title = job.title || '';
          const company = job.hiringOrganization?.name || '';
          const location =
            job.jobLocation?.address?.addressLocality ||
            job.jobLocation?.address?.addressRegion ||
            '';
          const description = cleanHtml(job.description || '');
          const baseSalary = job.baseSalary?.value?.value || job.baseSalary?.value || '';

          return `Job Title: ${title}
Company: ${company}
Location: ${location}
${baseSalary ? `Compensation: ${baseSalary}` : ''}

Job Description & Requirements:
${description}`;
        }
      } catch (err) {
        // Skip malformed individual json-ld block
      }
    }
  } catch (e) {
    // ignore
  }
  return null;
}

// Helper: fetch Workday CXS REST API if URL matches Workday jobs format
async function fetchWorkdayCxsApi(originalUrl: string): Promise<string | null> {
  try {
    const parsed = new URL(originalUrl);
    if (!parsed.hostname.includes('myworkdayjobs.com')) return null;

    // Pattern: https://[tenant].wd[1-5].myworkdayjobs.com/[siteId]/job/[location]/[jobId]
    // or https://[tenant].wd[1-5].myworkdayjobs.com/en-US/[siteId]/job/[location]/[jobId]
    const tenant = parsed.hostname.split('.')[0];
    const pathParts = parsed.pathname.split('/').filter(Boolean);

    // Filter out locale like "en-US"
    const relevantParts = pathParts.filter(
      (part) => !/^[a-z]{2}(-[A-Z]{2})?$/i.test(part)
    );

    if (relevantParts.length >= 3 && relevantParts[1] === 'job') {
      const siteId = relevantParts[0];
      const jobRestPath = relevantParts.slice(2).join('/');
      const apiUrl = `https://${parsed.hostname}/wday/cxs/${tenant}/${siteId}/job/${jobRestPath}`;

      const res = await fetch(apiUrl, {
        headers: {
          Accept: 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        },
      });

      if (res.ok) {
        const data = await res.json();
        const info = data.jobPostingInfo;
        if (info) {
          const desc = cleanHtml(info.jobDescription || '');
          return `Job Title: ${info.title || ''}
Company: ${data.hiringOrganization?.name || tenant}
Location: ${info.location || ''}
Employment Type: ${info.timeType || ''}

Job Description & Responsibilities:
${desc}`;
        }
      }
    }
  } catch (err) {
    // ignore
  }
  return null;
}

// Helper: clean HTML into readable text
function cleanHtml(html: string): string {
  let cleaned = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<noscript\b[^<]*(?:(?!<\/noscript>)<[^<]*)*<\/noscript>/gi, ' ')
    .replace(/<svg\b[^<]*(?:(?!<\/svg>)<[^<]*)*<\/svg>/gi, ' ')
    .replace(/<nav\b[^<]*(?:(?!<\/nav>)<[^<]*)*<\/nav>/gi, ' ')
    .replace(/<footer\b[^<]*(?:(?!<\/footer>)<[^<]*)*<\/footer>/gi, ' ');

  // Add newlines around block elements
  cleaned = cleaned.replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi, '\n');
  cleaned = cleaned.replace(/<br\s*[\/]?>/gi, '\n');

  // Strip all other HTML tags
  cleaned = cleaned.replace(/<[^>]+>/g, ' ');

  // Decode common HTML entities
  cleaned = cleaned
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#8217;/g, "'")
    .replace(/&#8220;/g, '"')
    .replace(/&#8221;/g, '"');

  // Condense extra whitespace and blank lines
  cleaned = cleaned
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');

  return cleaned.slice(0, 30000); // cap to ~30k chars
}

// 1. Scrape & Analyze Job Posting endpoint
app.post('/api/scrape-job', async (req: Request, res: Response) => {
  try {
    const { url, rawText } = req.body;
    let contentToAnalyze = '';

    if (url && typeof url === 'string' && url.trim().startsWith('http')) {
      const cleanUrl = url.trim();

      // Check for Workday REST API first
      if (cleanUrl.includes('myworkdayjobs.com')) {
        const workdayText = await fetchWorkdayCxsApi(cleanUrl);
        if (workdayText) {
          contentToAnalyze = workdayText;
        }
      }

      if (!contentToAnalyze) {
        try {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 12000);

          const fetchResponse = await fetch(cleanUrl, {
            signal: controller.signal,
            headers: {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
              Accept:
                'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
              'Accept-Language': 'en-US,en;q=0.9',
            },
          });
          clearTimeout(timeout);

          if (fetchResponse.ok) {
            const html = await fetchResponse.text();
            // Try extracting Schema.org JobPosting JSON-LD first
            const jsonLdJob = extractJsonLdJob(html);
            if (jsonLdJob) {
              contentToAnalyze = jsonLdJob;
            } else {
              contentToAnalyze = cleanHtml(html);
            }
          } else {
            // If the page returned 403 / 401 / 500 (e.g. LinkedIn or Cloudflare anti-bot)
            if (!rawText) {
              return res.status(400).json({
                success: false,
                scrapeFailed: true,
                message: `Could not directly scrape this job URL (HTTP ${fetchResponse.status}). Some job boards protect their pages with captchas or login walls. Please paste the job description text below directly, and we will analyze it instantly!`,
              });
            }
          }
        } catch (scrapeErr: any) {
          if (!rawText) {
            return res.status(400).json({
              success: false,
              scrapeFailed: true,
              message: `Could not reach ${cleanUrl} (${scrapeErr.message || 'Network timeout'}). Please paste the job description text directly, and we will analyze it immediately!`,
            });
          }
        }
      }
    }

    if (!contentToAnalyze && rawText) {
      contentToAnalyze = String(rawText).trim();
    }

    if (!contentToAnalyze) {
      return res.status(400).json({
        success: false,
        message: 'Please provide either a valid job posting URL or job description text.',
      });
    }

    // Call Gemini 3.8 Flash to extract structured job details
    const prompt = `You are an elite talent recruiter and ATS analyst. Analyze the following job posting content. Extract and structure the information accurately.
Extract:
- companyName (exact or best identifiable name, e.g. "Stripe", "Airbnb", "Acme Health")
- jobTitle (exact or standard title, e.g. "Senior Frontend Engineer", "Product Marketing Manager")
- location (e.g. "San Francisco, CA / Remote", "Hybrid - New York")
- employmentType (e.g. "Full-time", "Contract", "Part-time")
- department (e.g. "Engineering", "Design", "Sales")
- summary (a crisp 2-3 sentence overview of what the company and team are looking for)
- keyRequirements (list of 5-10 must-have technical/functional skills, years of experience, tools, technologies)
- responsibilities (list of 5-8 primary day-to-day duties)
- preferredQualifications (nice-to-have skills)
- companyValuesAndCulture (core values, mission keywords, or working style mentioned or implied)
- atsKeywords (10-20 critical keywords and terminology that ATS scanners look for)
- salaryRange (if mentioned, otherwise empty string)

Job Content:
"""
${contentToAnalyze}
"""`;

    const geminiRes = await generateWithModelFallback((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are an expert ATS parser and executive talent strategist. Output clean, valid JSON matching the schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              companyName: { type: Type.STRING },
              jobTitle: { type: Type.STRING },
              location: { type: Type.STRING },
              employmentType: { type: Type.STRING },
              department: { type: Type.STRING },
              summary: { type: Type.STRING },
              keyRequirements: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              responsibilities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              preferredQualifications: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              companyValuesAndCulture: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              atsKeywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              salaryRange: { type: Type.STRING },
            },
            required: [
              'companyName',
              'jobTitle',
              'summary',
              'keyRequirements',
              'responsibilities',
              'atsKeywords',
            ],
          },
        },
      })
    );

    const text = cleanJsonText(geminiRes.text || '');
    if (!text) {
      throw new Error('No response from AI model');
    }

    const jobData = JSON.parse(text);

    res.json({
      success: true,
      job: jobData,
      source: url ? 'url' : 'text',
    });
  } catch (error: any) {
    console.error('Error parsing job posting:', error);
    res.status(500).json({
      success: false,
      message: formatErrorMessage(error, 'Failed to analyze job posting.'),
    });
  }
});

// Month name lookup dictionary for date normalization
const MONTH_LOOKUP: Record<string, string> = {
  '1': 'January', '01': 'January', 'jan': 'January', 'january': 'January',
  '2': 'February', '02': 'February', 'feb': 'February', 'february': 'February',
  '3': 'March', '03': 'March', 'mar': 'March', 'march': 'March',
  '4': 'April', '04': 'April', 'apr': 'April', 'april': 'April',
  '5': 'May', '05': 'May',
  '6': 'June', '06': 'June', 'jun': 'June', 'june': 'June',
  '7': 'July', '07': 'July', 'jul': 'July', 'july': 'July',
  '8': 'August', '08': 'August', 'aug': 'August', 'august': 'August',
  '9': 'September', '09': 'September', 'sep': 'September', 'sept': 'September', 'september': 'September',
  '10': 'October', 'oct': 'October', 'october': 'October',
  '11': 'November', 'nov': 'November', 'november': 'November',
  '12': 'December', 'dec': 'December', 'december': 'December',
};

// Helper: robust parsing of date strings into Month and Year components
function parseDateToMonthYear(rawDate: string | undefined): {
  month: string;
  year: string;
  isPresent: boolean;
} {
  if (!rawDate || typeof rawDate !== 'string') {
    return { month: '', year: '', isPresent: true };
  }
  const trimmed = rawDate.trim();
  if (!trimmed || /^(present|current|ongoing|now|today)$/i.test(trimmed)) {
    return { month: '', year: '', isPresent: true };
  }

  // 1. mm/yyyy, mm/yy, mm-yyyy (e.g. "06/2024", "6/2024", "06/24")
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

  // 2. yyyy-mm or yyyy/mm (e.g. "2024-06")
  const yyyyMmMatch = trimmed.match(/^(\d{4})[\/\-](\d{1,2})$/);
  if (yyyyMmMatch) {
    const rawYear = yyyyMmMatch[1];
    const rawMonth = yyyyMmMatch[2];
    const month = MONTH_LOOKUP[rawMonth] || '';
    return { month, year: rawYear, isPresent: false };
  }

  // 3. "Month Year" (e.g. "June 2024", "Jun 2024", "June, 2024")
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

// Helper: sanitize and normalize parsed resume objects to guarantee all arrays and fields exist
function sanitizeParsedResume(parsed: any) {
  return {
    personalInfo: {
      fullName: parsed?.personalInfo?.fullName || 'Candidate',
      email: parsed?.personalInfo?.email || '',
      phone: parsed?.personalInfo?.phone || '',
      location: parsed?.personalInfo?.location || '',
      linkedin: parsed?.personalInfo?.linkedin || '',
      github: parsed?.personalInfo?.github || '',
      portfolio: parsed?.personalInfo?.portfolio || '',
      currentTitle: parsed?.personalInfo?.currentTitle || 'Professional',
    },
    professionalSummary: parsed?.professionalSummary || '',
    experiences: Array.isArray(parsed?.experiences)
      ? parsed.experiences.map((e: any, idx: number) => {
          const parsedStart = parseDateToMonthYear(e.startDate);
          const parsedEnd = parseDateToMonthYear(e.endDate);
          const isOngoing =
            !e.endDate ||
            !e.endDate.trim() ||
            parsedEnd.isPresent ||
            !!e.isCurrent ||
            /^(present|current|ongoing|now)$/i.test((e.endDate || '').trim());

          const startMonth = e.startMonth || parsedStart.month;
          const startYear = e.startYear || parsedStart.year;
          const endMonth = isOngoing ? '' : (e.endMonth || parsedEnd.month);
          const endYear = isOngoing ? '' : (e.endYear || parsedEnd.year);

          const formattedStart =
            startMonth && startYear
              ? `${startMonth} ${startYear}`
              : startYear || e.startDate || '';

          const formattedEnd = isOngoing
            ? 'Present'
            : endMonth && endYear
            ? `${endMonth} ${endYear}`
            : endYear || e.endDate || 'Present';

          return {
            id: `parsed-exp-${idx}-${Date.now()}`,
            company: e.company || 'Company',
            title: e.title || 'Role',
            location: e.location || '',
            workMode: e.workMode || 'On-site',
            startDate: formattedStart,
            endDate: formattedEnd,
            startMonth,
            startYear,
            endMonth,
            endYear,
            isCurrent: isOngoing,
            bullets: Array.isArray(e.bullets) ? e.bullets : [],
            includedInResume: true,
          };
        })
      : [],
    education: Array.isArray(parsed?.education)
      ? parsed.education.map((ed: any, idx: number) => ({
          id: `parsed-edu-${idx}-${Date.now()}`,
          institution: ed.institution || '',
          degree: ed.degree || '',
          fieldOfStudy: ed.fieldOfStudy || '',
          graduationDate: ed.graduationDate || '',
          honorsOrGpa: ed.honorsOrGpa || '',
        }))
      : [],
    skills: {
      technical: Array.isArray(parsed?.skills?.technical) ? parsed.skills.technical : [],
      toolsAndFrameworks: Array.isArray(parsed?.skills?.toolsAndFrameworks) ? parsed.skills.toolsAndFrameworks : [],
      softAndLeadership: Array.isArray(parsed?.skills?.softAndLeadership) ? parsed.skills.softAndLeadership : [],
    },
    projects: Array.isArray(parsed?.projects)
      ? parsed.projects.map((p: any, idx: number) => ({
          id: `parsed-proj-${idx}-${Date.now()}`,
          name: p.name || 'Project',
          description: p.description || '',
          technologies: Array.isArray(p.technologies) ? p.technologies : [],
          link: p.link || '',
        }))
      : [],
    certifications: Array.isArray(parsed?.certifications)
      ? parsed.certifications.map((c: any, idx: number) => ({
          id: `parsed-cert-${idx}-${Date.now()}`,
          name: c.name || '',
          issuer: c.issuer || '',
          year: c.year || '',
        }))
      : [],
  };
}

// Standardized Schema for Parsing Resumes
const resumeParseSchema = {
  type: Type.OBJECT,
  properties: {
    personalInfo: {
      type: Type.OBJECT,
      properties: {
        fullName: { type: Type.STRING },
        email: { type: Type.STRING },
        phone: { type: Type.STRING },
        location: { type: Type.STRING },
        linkedin: { type: Type.STRING },
        github: { type: Type.STRING },
        portfolio: { type: Type.STRING },
        currentTitle: { type: Type.STRING },
      },
      required: ['fullName'],
    },
    professionalSummary: { type: Type.STRING },
    experiences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          company: { type: Type.STRING },
          title: { type: Type.STRING },
          location: { type: Type.STRING },
          workMode: { type: Type.STRING },
          startDate: { type: Type.STRING },
          endDate: { type: Type.STRING },
          isCurrent: { type: Type.BOOLEAN },
          bullets: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['company', 'title', 'bullets'],
      },
    },
    education: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          institution: { type: Type.STRING },
          degree: { type: Type.STRING },
          fieldOfStudy: { type: Type.STRING },
          graduationDate: { type: Type.STRING },
          honorsOrGpa: { type: Type.STRING },
        },
        required: ['institution'],
      },
    },
    skills: {
      type: Type.OBJECT,
      properties: {
        technical: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        toolsAndFrameworks: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        softAndLeadership: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: ['technical'],
    },
    projects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          description: { type: Type.STRING },
          technologies: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          link: { type: Type.STRING },
        },
        required: ['name'],
      },
    },
    certifications: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          issuer: { type: Type.STRING },
          year: { type: Type.STRING },
        },
        required: ['name'],
      },
    },
  },
  required: ['personalInfo', 'experiences', 'skills'],
};

// 2. Parse Existing Resume into Master Template endpoint
app.post('/api/parse-resume-text', async (req: Request, res: Response) => {
  try {
    const { resumeText } = req.body;
    if (!resumeText || typeof resumeText !== 'string' || !resumeText.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Please provide resume text to parse.',
      });
    }

    const prompt = `Extract and structure the user's existing resume text into a comprehensive master profile JSON structure. Keep existing details accurate, retain real metrics and accomplishments, and organize them into standardized sections:
- personalInfo: fullName, email, phone, location, linkedin, github, portfolio, currentTitle
- professionalSummary: concise summary of their background
- experiences: array of objects { company, title, location, startDate, endDate, isCurrent, bullets (array of strings with achievements) }
- education: array of objects { institution, degree, fieldOfStudy, graduationDate, honorsOrGpa }
- skills: object with technical (array of strings), toolsAndFrameworks (array of strings), softAndLeadership (array of strings)
- projects: array of objects { name, description, technologies (array of strings), link }
- certifications: array of objects { name, issuer, year }

CRITICAL INSTRUCTION FOR WORK EXPERIENCES:
Extract ALL work experience and employment history without omitting any past roles. Many candidates have multiple work experience sections (e.g., 'Professional Experience', 'Additional Experience', 'Previous Roles', 'Contract Work', 'Internships', 'Consulting', 'Other Experience'). You MUST include EVERY role from ALL experience sections in the 'experiences' array.
For dates: Preserve both month and year (e.g. '06/2024' or 'June 2024'). If an end date is blank, missing, 'Present', or ongoing, set isCurrent to true and endDate to 'Present'.

Resume Text:
"""
${resumeText.slice(0, 45000)}
"""`;

    const geminiRes = await generateWithModelFallback((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: resumeParseSchema,
        },
      })
    );

    const cleanedText = cleanJsonText(geminiRes.text || '{}');
    const parsed = JSON.parse(cleanedText);
    const sanitized = sanitizeParsedResume(parsed);
    res.json({ success: true, profile: sanitized });
  } catch (error: any) {
    console.error('Error parsing resume text:', error);
    res.status(500).json({
      success: false,
      message: formatErrorMessage(error, 'Failed to parse resume text.'),
    });
  }
});

// 2b. Parse Existing Resume from File (PDF, DOCX, TXT via Google Drive or Local Upload)
app.post('/api/parse-resume-file', async (req: Request, res: Response) => {
  try {
    const { fileData, mimeType, filename } = req.body;
    if (!fileData || typeof fileData !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Please provide file data to parse.',
      });
    }

    // Determine if file is a Word document (.docx or .doc)
    const isWordDoc =
      mimeType?.includes('wordprocessingml') ||
      mimeType?.includes('msword') ||
      filename?.toLowerCase().endsWith('.docx') ||
      filename?.toLowerCase().endsWith('.doc');

    let extractedText = '';

    if (isWordDoc) {
      try {
        const fileBuffer = Buffer.from(fileData, 'base64');
        const mammothResult = await mammoth.extractRawText({ buffer: fileBuffer });
        extractedText = mammothResult.value?.trim() || '';
      } catch (mErr) {
        console.warn('Word document extraction warning:', mErr);
      }
    } else if (
      mimeType?.includes('text') ||
      filename?.toLowerCase().endsWith('.txt') ||
      filename?.toLowerCase().endsWith('.md')
    ) {
      try {
        extractedText = Buffer.from(fileData, 'base64').toString('utf-8');
      } catch (tErr) {
        console.warn('Text file decode warning:', tErr);
      }
    }

    let geminiRes;

    if (extractedText && extractedText.trim()) {
      // Text extracted from DOCX/TXT: use fast text prompt
      const textPrompt = `Extract and structure the user's existing resume text into a comprehensive master profile JSON structure. Keep existing details accurate, retain real metrics and accomplishments, and organize them into standardized sections:
- personalInfo: fullName, email, phone, location, linkedin, github, portfolio, currentTitle
- professionalSummary: concise summary of their background
- experiences: array of objects { company, title, location, startDate, endDate, isCurrent, bullets (array of strings with achievements) }
- education: array of objects { institution, degree, fieldOfStudy, graduationDate, honorsOrGpa }
- skills: object with technical (array of strings), toolsAndFrameworks (array of strings), softAndLeadership (array of strings)
- projects: array of objects { name, description, technologies (array of strings), link }
- certifications: array of objects { name, issuer, year }

CRITICAL INSTRUCTION FOR WORK EXPERIENCES:
Extract ALL work experience and employment history without omitting any past roles. Many candidates have multiple work experience sections (e.g., 'Professional Experience', 'Additional Experience', 'Previous Roles', 'Contract Work', 'Internships', 'Consulting', 'Other Experience'). You MUST include EVERY role from ALL experience sections in the 'experiences' array.
For dates: Preserve both month and year (e.g. '06/2024' or 'June 2024'). If an end date is blank, missing, 'Present', or ongoing, set isCurrent to true and endDate to 'Present'.

Resume Text:
"""
${extractedText.slice(0, 45000)}
"""`;

      geminiRes = await generateWithModelFallback((model) =>
        ai.models.generateContent({
          model,
          contents: textPrompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: resumeParseSchema,
          },
        })
      );
    } else {
      // PDF documents passed via native inlineData
      const contents = [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                mimeType: mimeType?.includes('pdf') ? 'application/pdf' : 'application/pdf',
                data: fileData,
              },
            },
            {
              text: `Extract and structure the user's resume document into a comprehensive master profile JSON structure. Keep existing details accurate, retain real metrics and accomplishments, and organize them into standardized sections:
- personalInfo: fullName, email, phone, location, linkedin, github, portfolio, currentTitle
- professionalSummary: concise summary of their background
- experiences: array of objects { company, title, location, startDate, endDate, isCurrent, bullets (array of strings with achievements) }
- education: array of objects { institution, degree, fieldOfStudy, graduationDate, honorsOrGpa }
- skills: object with technical (array of strings), toolsAndFrameworks (array of strings), softAndLeadership (array of strings)
- projects: array of objects { name, description, technologies (array of strings), link }
- certifications: array of objects { name, issuer, year }

CRITICAL INSTRUCTION FOR WORK EXPERIENCES:
Extract ALL work experience and employment history without omitting any past roles. Many candidates have multiple work experience sections (e.g., 'Professional Experience', 'Additional Experience', 'Previous Roles', 'Contract Work', 'Internships', 'Consulting', 'Other Experience'). You MUST include EVERY role from ALL experience sections in the 'experiences' array.
For dates: Preserve both month and year (e.g. '06/2024' or 'June 2024'). If an end date is blank, missing, 'Present', or ongoing, set isCurrent to true and endDate to 'Present'.`,
            },
          ],
        },
      ];

      geminiRes = await generateWithModelFallback((model) =>
        ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: 'application/json',
            responseSchema: resumeParseSchema,
          },
        })
      );
    }

    const cleanedText = cleanJsonText(geminiRes.text || '{}');
    const parsed = JSON.parse(cleanedText);
    const sanitized = sanitizeParsedResume(parsed);
    res.json({ success: true, profile: sanitized });
  } catch (error: any) {
    console.error('Error parsing resume file:', error);
    res.status(500).json({
      success: false,
      message: formatErrorMessage(error, 'Failed to parse resume document.'),
    });
  }
});

// 3. Tailor Resume and Cover Letter for the Target Job endpoint
app.post('/api/tailor', async (req: Request, res: Response) => {
  try {
    const { masterProfile, targetJob, options } = req.body;

    if (!masterProfile || !targetJob) {
      return res.status(400).json({
        success: false,
        message: 'Master profile and target job are required.',
      });
    }

    const tone = options?.tone || 'Executive & Impact-Driven';
    const specialFocus = options?.specialFocus || '';

    const prompt = `You are a world-class Executive Resume Writer, ATS Optimization Architect, and Career Strategist.
Your goal is to tailor the candidate's master profile specifically for the target job at ${targetJob.companyName} for the role of ${targetJob.jobTitle}.

CRITICAL INSTRUCTIONS:
1. TRUTHFUL & ACCURATE: Do not fabricate work history companies, job titles, or degrees. Instead, highlight and re-frame the candidate's ACTUAL accomplishments, technologies, and achievements to mirror the target role's priorities and ATS keywords.
2. BIOGRAPHY INTEGRATION INTO BOTH RESUME & COVER LETTER:
   - HIGH PRIORITY: Actively synthesize and integrate the candidate's "detailedBiography" into the TAILORED RESUME as well as the cover letter.
   - RESUME SUMMARY: Infuse the candidate's core engineering philosophy, domain passions, leadership principles, and specialized problem-solving origin story from their biography directly into the resume's tailored professional summary. It should reflect their unique professional identity and motivation, not just a boilerplate list of buzzwords.
   - RESUME EXPERIENCES & SKILLS: Highlight bullet points, achievements, and technical stack elements that resonate with the themes, passions, and milestones described in the candidate's biography.
   - COVER LETTER: Weave their personal narrative, origin story, and intrinsic motivation seamlessly into the cover letter body paragraphs.
3. ATS OPTIMIZATION: Seamlessly integrate relevant keywords from the job description (such as ${targetJob.atsKeywords?.slice(0, 10).join(', ')}) into the tailored summary, experience bullet points, and prioritized skills.
4. BULLET POINT FORMULA: Rewrite experience bullet points using the Google X-Y-Z formula ("Accomplished [X] as measured by [Y], by doing [Z]") with strong action verbs (Architected, Spearheaded, Accelerated, Engineered, Orchestrated).
5. TAILORED COVER LETTER:
   - Address the Hiring Team at ${targetJob.companyName}.
   - Draw extensively from the candidate's "detailedBiography" to make the cover letter authentic, memorable, and human.
   - Write a compelling opening hooking the reader with genuine knowledge of ${targetJob.companyName}'s mission and the specific challenges of the ${targetJob.jobTitle} position.
   - Body paragraphs must directly bridge the candidate's biographical narrative, relevant career accomplishments, and featured projects (including links if applicable) to the primary responsibilities and requirements of this job.
   - Match the requested tone: ${tone}.
   - Strong, confident, professional closing and call to action.
6. ATS MATCH ANALYSIS:
   - Calculate a realistic ATS match percentage (0-100).
   - List the matched keywords, missing keywords to address in interview, and 3 key interview preparation talking points.

Master Profile:
${JSON.stringify(masterProfile, null, 2)}

Candidate's Detailed Biography & Story (CONSIDER EXTENSIVELY FOR BOTH RESUME & COVER LETTER):
${masterProfile.detailedBiography || 'No detailed biography provided.'}

Target Job Posting:
${JSON.stringify(targetJob, null, 2)}

Special Candidate Guidance: ${specialFocus || 'Focus on highest impact projects, leadership, and matching technical competencies.'}`;

    const geminiRes = await generateWithModelFallback((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction:
            'You are a high-level executive career coach. Return your response as clean JSON matching the specified schema.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              tailoredResume: {
                type: Type.OBJECT,
                properties: {
                  targetJobTitle: { type: Type.STRING },
                  professionalSummary: { type: Type.STRING },
                  experiences: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        company: { type: Type.STRING },
                        title: { type: Type.STRING },
                        location: { type: Type.STRING },
                        workMode: { type: Type.STRING },
                        startDate: { type: Type.STRING },
                        endDate: { type: Type.STRING },
                        isCurrent: { type: Type.BOOLEAN },
                        bullets: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                      },
                      required: ['company', 'title', 'bullets'],
                    },
                  },
                  prioritizedSkills: {
                    type: Type.OBJECT,
                    properties: {
                      coreCompetencies: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      technologiesAndTools: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      leadershipAndMethodologies: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['coreCompetencies', 'technologiesAndTools'],
                  },
                  tailoredProjects: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        description: { type: Type.STRING },
                        technologies: {
                          type: Type.ARRAY,
                          items: { type: Type.STRING },
                        },
                        link: { type: Type.STRING },
                      },
                      required: ['name', 'description'],
                    },
                  },
                },
                required: [
                  'targetJobTitle',
                  'professionalSummary',
                  'experiences',
                  'prioritizedSkills',
                ],
              },
              tailoredCoverLetter: {
                type: Type.OBJECT,
                properties: {
                  recipient: { type: Type.STRING },
                  companyName: { type: Type.STRING },
                  companyAddressOrLocation: { type: Type.STRING },
                  date: { type: Type.STRING },
                  subjectLine: { type: Type.STRING },
                  salutation: { type: Type.STRING },
                  openingParagraph: { type: Type.STRING },
                  bodyParagraphs: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  closingParagraph: { type: Type.STRING },
                  signOff: { type: Type.STRING },
                  senderName: { type: Type.STRING },
                },
                required: [
                  'recipient',
                  'companyName',
                  'salutation',
                  'openingParagraph',
                  'bodyParagraphs',
                  'closingParagraph',
                  'signOff',
                ],
              },
              atsAnalysis: {
                type: Type.OBJECT,
                properties: {
                  matchScore: { type: Type.INTEGER },
                  matchedKeywords: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  missingOrAdvisedKeywords: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  keyTailoringHighlights: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  interviewPreparationPoints: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                },
                required: ['matchScore', 'matchedKeywords', 'keyTailoringHighlights'],
              },
            },
            required: ['tailoredResume', 'tailoredCoverLetter', 'atsAnalysis'],
          },
        },
      })
    );

    const result = JSON.parse(geminiRes.text || '{}');
    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error('Error generating tailored application package:', error);
    res.status(500).json({
      success: false,
      message: formatErrorMessage(error, 'Failed to tailor application documents.'),
    });
  }
});

// 4. Generate AI Document Content endpoint
app.post('/api/generate-ai-documents', async (req: Request, res: Response) => {
  try {
    const { profile, job } = req.body;
    
    if (!profile || !job) {
      return res.status(400).json({ success: false, message: 'Profile and job required.' });
    }

    const prompt = `Generate a professional resume and a cover letter for a candidate based on this master profile and target job.
    
    Format the output as a JSON object with 'resumeMarkdown' and 'coverLetterMarkdown' fields containing formatted Markdown suitable for a resume.
    
    Profile: ${JSON.stringify(profile)}
    Job: ${JSON.stringify(job)}
    `;

    const geminiRes = await generateWithModelFallback((model) =>
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              resumeMarkdown: { type: Type.STRING },
              coverLetterMarkdown: { type: Type.STRING },
            },
            required: ['resumeMarkdown', 'coverLetterMarkdown'],
          },
        },
      })
    );

    const result = JSON.parse(cleanJsonText(geminiRes.text || '{}'));
    
    // Convert Markdown to HTML
    const resumeHtml = `<!DOCTYPE html><html><body>${await marked.parse(result.resumeMarkdown)}</body></html>`;
    const coverLetterHtml = `<!DOCTYPE html><html><body>${await marked.parse(result.coverLetterMarkdown)}</body></html>`;
    
    res.json({ success: true, resumeHtml, coverLetterHtml });
  } catch (error: any) {
    console.error('Error generating AI documents:', error);
    res.status(500).json({ success: false, message: 'Failed to generate AI documents.' });
  }
});

// Serve frontend with Vite middlewares in development
async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareerCraft server is active on http://0.0.0.0:${PORT}`);
  });
}

startServer();
