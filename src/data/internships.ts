export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
  workshopModules: {
    title: string;
    detail: string;
    color: string;
  }[];
  toolsUsed: string[];
}

export const experienceEntries: ExperienceItem[] = [
  {
    id: 'borosil-renewables-limited',
    company: 'Borosil Renewables Limited (Onsite)',
    role: 'Power BI Intern',
    period: 'June 2026 - July 2026',
    location: 'Ankleshwar, Gujarat, India',
    highlights: [
      'Developed interactive Power BI dashboards to support data analysis and business reporting.',
      'Performed data cleaning, transformation, and preparation using Power Query.',
      'Used DAX measures and Power BI visualizations to analyze data and present meaningful business insights.',
      'Gained practical exposure to industrial business processes, data analysis, and data-driven reporting.',
    ],
    workshopModules: [
      {
        title: 'Power Query Prep Bench',
        detail: 'Cleaned, shaped & transformed operational datasets for reporting.',
        color: '#55B9D5',
      },
      {
        title: 'DAX Measure Forge',
        detail: 'Built calculated KPIs & measures for business trend evaluation.',
        color: '#F4C542',
      },
      {
        title: 'Interactive BI Display',
        detail: 'Visualized insights supporting industrial reporting decisions.',
        color: '#36A852',
      },
    ],
    toolsUsed: ['Power BI', 'Power Query', 'DAX', 'Data Transformation', 'Business Reporting'],
  },
];
