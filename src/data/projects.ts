export interface ProjectItem {
  id: string;
  code: string;
  title: string;
  timeline: string;
  category: string;
  summary: string;
  bullets: string[];
  technologies: string[];
  /**
   * Set your real GitHub repository or live demo URLs here when available.
   * Leave as empty string '' to avoid displaying fabricated URLs.
   */
  githubUrl: string;
  liveDemoUrl?: string;
  accentColor: string;
}

export const projects: ProjectItem[] = [
  {
    id: 'streamindia-ott-analytics',
    code: 'PROJECT A',
    title: 'StreamIndia – OTT Churn & User Engagement Analytics',
    timeline: 'July 2026 – August 2026',
    category: 'Data Analytics & BI',
    summary:
      'Analyzed 15K+ OTT subscribers using Python, SQL, and a 3-page Power BI dashboard with DAX KPIs to uncover churn drivers and recommend retention strategies.',
    bullets: [
      'Analyzed 15K+ OTT subscribers using Python and SQL to identify churn, engagement, payment, and customer support patterns.',
      'Performed data cleaning and exploratory data analysis using Python and Pandas.',
      'Built a 3-page Power BI dashboard with DAX KPIs to analyze customer behavior, engagement, revenue, and churn trends.',
      'Identified customer behavior patterns associated with churn and developed data-driven customer retention recommendations.',
    ],
    technologies: ['Python', 'Pandas', 'SQL', 'Power BI', 'DAX', 'Exploratory Data Analysis'],
    githubUrl: 'https://github.com/Dhyana312/StreamIndia-Churn-Analytics',
    liveDemoUrl: 'https://github.com/Dhyana312/StreamIndia-Churn-Analytics/blob/main/StreamIndia_Report.pdf',
    accentColor: '#F4C542',
  },
  {
    id: 'gatherly-social-platform',
    code: 'PROJECT B',
    title: 'Gatherly – Social Media & Chat Platform',
    timeline: 'March 2025 – November 2025',
    category: 'Full-Stack Web & Real-Time Chat',
    summary:
      'Full-stack social networking and real-time messaging platform built with React.js, Tailwind CSS, Node.js, Express.js, PostgreSQL, JWT, and Socket.IO.',
    bullets: [
      'Developed a full-stack social media platform featuring authentication, profile management, posts, likes, comments, followers, notifications, and real-time chat.',
      'Built the frontend using React.js and Tailwind CSS, with Node.js and Express.js for backend development.',
      'Integrated PostgreSQL for database management and implemented JWT-based authentication and Socket.IO for real-time communication.',
    ],
    technologies: ['React.js', 'Tailwind CSS', 'Node.js', 'Express.js', 'PostgreSQL', 'JWT', 'Socket.IO'],
    githubUrl: 'https://github.com/Dhyana312/Gatherly',
    liveDemoUrl: 'https://gatherly-lemon.vercel.app/',
    accentColor: '#55B9D5',
  },
];
