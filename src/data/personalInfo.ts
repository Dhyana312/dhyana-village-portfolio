export const personalInfo = {
  villageTitle: "Dhyana's Village Trail",
  ownerName: 'Dhyana Dave',
  roleBadge: 'CS Student · Data Analytics & TechOps Explorer',
  professionalSummary:
    'Computer Science and Engineering student with hands-on experience in Power BI, SQL, Python, and data analytics. Skilled in data transformation, dashboard development, and extracting insights from business data. Interested in applying analytical and problem-solving skills to TechOps, automation, and data-driven decision-making.',

  education: {
    institution: 'GSFC University, Vadodara, Gujarat',
    degree: 'B.Tech in Computer Science and Engineering',
    expectedGraduation: '2027',
    cgpa: '7.29',
    certifications: [
      'Cloud Computing – NPTEL, IIT Madras',
      'Python Course – HackerRank',
      'Python Certification',
    ],
    volunteering: [
      'Volunteer – Vibrant Gujarat Research Conference (VGRC), 2026.',
    ],
  },

  contact: {
    email: 'dhyanadave312@gmail.com',
    /**
     * Configure your actual LinkedIn and GitHub URLs below when ready.
     * Leave empty string '' when not yet configured so no fabricated URL is displayed.
     */
    linkedinUrl: 'https://www.linkedin.com/in/dhyana-dave-ba3871320/',
    githubUrl: 'https://github.com/Dhyana312',
    closingNote:
      "Thanks for walking through my village trail! Drop a note in the station mailbox or email me directly — I'd love to connect about data analytics, automation, or engineering roles.",
  },
} as const;
