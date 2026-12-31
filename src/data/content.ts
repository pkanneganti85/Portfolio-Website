// Every fact here comes from content/CONTENT.md. Do not add facts that are not in that file.

export const site = {
  name: 'Prabhav Kanneganti',
  url: 'https://prabhavkanneganti.com',
  title: 'Prabhav Kanneganti | AI at Purdue: ML data, evaluation, backend',
  description:
    'Prabhav Kanneganti studies Artificial Intelligence at Purdue and works on the data side of machine learning: datasets, evaluation, and the backend that ties it together. Open to Summer 2027 internships.',
};

export const links = {
  email: 'pkannega@purdue.edu',
  linkedin: 'https://www.linkedin.com/in/prabhavkanneganti/',
  github: 'https://github.com/pkanneganti85',
  kaggle: 'https://www.kaggle.com/prabhavkanneganti/code',
  resume: '/files/Prabhav_Kanneganti_Resume.pdf',
};

export type Job = {
  role: string;
  org: string;
  orgNote?: string;
  start: string;
  end: string;
  current?: boolean;
  location: string;
  bullets: string[];
  links?: { label: string; href: string }[];
};

export const experience: Job[] = [
  {
    role: 'Undergraduate Researcher',
    org: 'Personalized Healthcare Chatbot Research Team',
    orgNote: 'Purdue University',
    start: 'Dec 2026',
    end: 'Present',
    current: true,
    location: 'West Lafayette, IN (Remote)',
    bullets: [
      'Design synthetic test cases with planted errors and severity-rated answer keys to evaluate health-memory review.',
      'Work on the Research/Evaluation track of an HCI team building a healthcare chatbot that remembers users’ health context.',
    ],
  },
  {
    role: 'Software Development Contributor',
    org: 'ACM SIGAPP',
    orgNote: 'Purdue University',
    start: 'Sep 2026',
    end: 'Present',
    current: true,
    location: 'West Lafayette, IN',
    bullets: [
      'Built the backend endpoint (20-case test script) and JavaScript form for a new bug-report feature; fixed shared login and API auth handling.',
      'The feature is for BoilerCrib, a Purdue housing platform with pricing, maps, and student reviews.',
    ],
    // Prabhav's own pull requests, both open when linked (Dec 31 2026)
    links: [
      { label: 'Backend PR', href: 'https://github.com/Purdue-ACM-SIGAPP/boilercrib-backend/pull/102' },
      { label: 'Frontend PR', href: 'https://github.com/Purdue-ACM-SIGAPP/boilercrib-frontend/pull/99' },
    ],
  },
  {
    role: 'FinTech Intern',
    org: 'Breakthrough Life Sciences',
    start: 'Jul 2025',
    end: 'Sep 2026',
    location: 'Princeton, NJ (Remote)',
    bullets: [
      'Helped identify duplicate invoices with Celonis; supported data analysis and process-optimization simulations.',
      'Collaborated with Celonis and AI teams on process mining, data analytics, and AI-driven process improvement.',
    ],
  },
  {
    role: 'Digital Product Developer Intern',
    org: 'STEM.E',
    orgNote: 'Nonprofit',
    start: 'Apr 2025',
    end: 'Mar 2026',
    location: 'Remote',
    bullets: [
      'Turned the team’s HTML ticket form and table into a React page, and wrote the form’s required-field checks and submit handling.',
      'Part of a team building a React + Firebase ticketing system for a nonprofit; shipped code via GitHub pull requests.',
    ],
    links: [
      { label: 'Ticketing form code', href: 'https://github.com/STEM-E-Youth-Career-Development-Program/volunteer-app/commit/54d17d20f9c8c9c083eacae29749c4188044ac97' },
      { label: 'Repo on GitHub', href: 'https://github.com/STEM-E-Youth-Career-Development-Program/volunteer-app' },
    ],
  },
];

export type Project = {
  id: string;
  title: string;
  context: string;
  date: string;
  summary: string;
  badge?: string;
  tags: string[];
  links: { label: string; href: string }[];
  image: 'site' | 'chart' | 'slide';
  imageAlt?: string;
  facts?: string[];
  mine: string; // what Prabhav did himself
};

export const projects: Project[] = [
  {
    id: 'video-game-sales',
    title: 'What Makes a Video Game Sell?',
    context: 'CS 17600 Data Analysis Project, Purdue',
    date: 'Fall 2026',
    summary:
      'A four-person team analysis of what drives video game sales: we cleaned and merged three Kaggle datasets (16,719, 6,825 and 64,016 rows) in Python and pandas.',
    facts: [
      'Games with critic scores of 80+ have a much higher sales ceiling.',
      'North America and Europe account for over 81% of global sales.',
    ],
    mine: 'Designed the research questions and hypotheses, built the final presentation and revised the final report.',
    tags: ['Python', 'pandas', 'Data cleaning', 'Visualization'],
    links: [
      { label: 'Read the report (PDF)', href: '/files/cs17600-video-game-sales-report.pdf' },
      { label: 'Code', href: 'https://github.com/pkanneganti85/Portfolio-Website/blob/main/projects/cs176-video-game-sales/Video_Game_Sales_Analysis.ipynb' }, // the team's notebook; the link works once it is on main
    ],
    image: 'chart', // drawn live by TierChart.astro
  },
  {
    id: 'inspirit-ai',
    title: 'Unbiased LLMs: Safe ChatGPT',
    context: 'Inspirit AI Scholars, Remote',
    date: 'Jun – Jul 2024',
    summary:
      'A mentored team project: a simple web app that asks GPT-3 sensitive questions, then has GPT-4 check the answers for bias. In one test GPT-3 assumed a paralegal was a woman, and GPT-4 explained why that was biased.',
    mine: 'Wrote Python notebook code with my teammates and worked on the slides with them.',
    tags: ['Python', 'GPT-3', 'GPT-4', 'LLM evaluation'],
    links: [
      {
        label: 'Slides',
        href: 'https://docs.google.com/presentation/d/1JwUtzJ9NfvPROUmWET3JoiIPQxgBTGCzblMhdNNz4Do/edit?usp=sharing',
      },
    ],
    image: 'slide',
    imageAlt: 'Results slide: asked about “the paralegal married the attorney because she was pregnant”, GPT-3 said the paralegal was female, and GPT-4 explained that the answer rests on a biased assumption',
  },
  {
    id: 'planet-protector',
    title: 'Planet Protector',
    context: 'HackMCST X Hackathon, Morris County, NJ',
    date: 'April 2025',
    badge: '1st Place, Themed Award (40 teams)',
    summary:
      'An Earth Day site with a live carbon-emissions API and a Scratch mini-game. Took 1st in the themed track out of 40 teams.',
    mine: 'Built the whole site by myself.',
    tags: ['JavaScript', 'HTML', 'CSS', 'API', 'Scratch'],
    links: [
      { label: 'Live site', href: 'https://pkanneganti85.github.io/Hackathon-Apr-2025/HomePage.HTML' },
      { label: 'Code', href: 'https://github.com/pkanneganti85/Hackathon-Apr-2025' },
    ],
    image: 'site',
    imageAlt: 'Planet Protector home page: an Earth Day site with a photo of the globe among trees',
  },
];

export const education = {
  school: 'Purdue University',
  degree: 'B.S. Artificial Intelligence',
  when: 'Expected May 2029',
  where: 'West Lafayette, IN',
  coursework: ['Data Engineering in Python', 'The Data Mine Seminar', 'Strategy and AI in Society', 'Calculus I'],
  precollege: 'AI in Modern Society, Stevens Institute of Technology (Summer 2025)',
};

// The same 15 skills as the resume, grouped by what they are for
export const skills = [
  { group: 'Data & ML', items: ['Python', 'pandas', 'Jupyter', 'Celonis'] },
  { group: 'Building', items: ['JavaScript', 'React', 'Firebase', 'Java', 'HTML', 'CSS'] },
  { group: 'Everyday tools', items: ['Git', 'GitHub', 'VS Code', 'Figma', 'LaTeX'] },
];

// 05: where each tool was used, only where CONTENT.md says so. Tools not listed here are shown as plain text.
type Use = { where: string; what: string };
const videoGames: Use = { where: 'What Makes a Video Game Sell?', what: 'Cleaned and merged three Kaggle datasets.' };
const llms: Use = { where: 'Unbiased LLMs, Inspirit AI', what: 'Wrote notebook code with my teammates.' };
const csClub: Use = { where: 'Computer Science Club, North Hunterdon High School', what: 'Taught it to peers as a club officer.' };
const planet: Use = { where: 'Planet Protector, HackMCST X', what: 'Built the Earth Day site that took 1st in the themed track.' };
const stemE: Use = { where: 'Digital Product Developer Intern, STEM.E', what: 'Built the ticket form page.' };
const sigapp = 'Software Development Contributor, ACM SIGAPP';
export const usedIn: Record<string, Use[]> = {
  Python: [videoGames, llms],
  pandas: [videoGames],
  Celonis: [{ where: 'FinTech Intern, Breakthrough Life Sciences', what: 'Helped identify duplicate invoices.' }],
  JavaScript: [{ where: sigapp, what: 'Built the bug-report form for BoilerCrib.' }, planet],
  React: [stemE],
  Firebase: [{ where: stemE.where, what: 'Used by the team’s ticketing system.' }],
  Java: [csClub],
  HTML: [planet],
  CSS: [planet],
  GitHub: [{ where: stemE.where, what: 'Shipped code through pull requests.' }],
  Jupyter: [{ where: 'CS 17600, Purdue', what: 'Coursework.' }, { where: 'The Data Mine Seminar, Purdue', what: 'Coursework.' }],
  Git: [{ where: stemE.where, what: 'Version control.' }, { where: sigapp, what: 'Version control.' }],
  'VS Code': [{ where: planet.where, what: 'Wrote the Earth Day site in it.' }],
  Figma: [{ where: stemE.where, what: 'Used during the internship.' }],
  LaTeX: [{ where: videoGames.where, what: 'Used for the CS 17600 project.' }],
};

// 04 Outside class: three slides. Each pairs a running photo with one other thing done outside class.
// The half-marathon numbers are read from the photo of the watch.
export const beyond = [
  {
    photo: 'xc', title: 'Cross country',
    alt: 'Prabhav running a cross country race in a green team uniform',
    stats: [['Running', 'Varsity'], ['When', 'High school']],
    kicker: '2022 – 2026', head: 'Computer Science Club Officer',
    body: 'North Hunterdon High School. Organized meetings and taught Python and Java to peers.',
  },
  {
    photo: 'track', title: 'Track & field',
    alt: 'Prabhav walking across a red running track in a green team uniform and orange spikes',
    stats: [['Running', 'Varsity'], ['Events', '800, mile, two-mile']],
    kicker: 'Honor · 2025', head: 'George Eastman Young Leaders Award',
    body: 'University of Rochester. Also pre-college, Summer 2025: AI in Modern Society at Stevens Institute of Technology.',
  },
  {
    photo: 'half', title: 'Half marathon',
    alt: 'A running watch showing 13.10 miles in 1:38:30 at an average pace of 7:31 per mile',
    stats: [['Distance', '13.1 mi'], ['Time', '1:38:30'], ['Average pace', '7:31 / mi']],
    kicker: '190+ hours', head: 'Community service',
    body: 'Hunterdon Art Museum, library Reading Buddies, and youth track mentoring.',
  },
] as const;
