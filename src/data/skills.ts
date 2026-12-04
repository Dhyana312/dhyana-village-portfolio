export type SkillObjectKind = 'sunflower' | 'blossom' | 'lavender' | 'fern' | 'crystal' | 'sprout' | 'gear';

export interface SkillCategory {
  id: string;
  name: string;
  bedLabel: string;
  accentColor: string;
  plantKind: SkillObjectKind;
  items: string[];
}

export const skillCategories: SkillCategory[] = [
  {
    id: 'programming',
    name: 'Programming',
    bedLabel: 'Sunlit Seedbed',
    accentColor: '#F4C542',
    plantKind: 'sunflower',
    items: ['Java', 'Python', 'C', 'C++', 'JavaScript', 'SQL'],
  },
  {
    id: 'backend',
    name: 'Backend',
    bedLabel: 'Timber Planter',
    accentColor: '#F47745',
    plantKind: 'sprout',
    items: ['Node.js', 'Express.js', 'Flask', 'REST APIs', 'JWT', 'Socket.IO'],
  },
  {
    id: 'frontend',
    name: 'Frontend',
    bedLabel: 'Blossom Row',
    accentColor: '#E96B9A',
    plantKind: 'blossom',
    items: ['React.js', 'Vite', 'HTML', 'CSS', 'Bootstrap', 'Tailwind CSS'],
  },
  {
    id: 'databases',
    name: 'Databases',
    bedLabel: 'Sky Pond Bed',
    accentColor: '#55B9D5',
    plantKind: 'crystal',
    items: ['PostgreSQL', 'MongoDB', 'MongoDB Atlas'],
  },
  {
    id: 'data-analytics',
    name: 'Data Analytics',
    bedLabel: 'Insight Garden',
    accentColor: '#F4C542',
    plantKind: 'sunflower',
    items: [
      'Power BI',
      'DAX',
      'Power Query',
      'Data Transformation',
      'Dashboard Development',
      'Exploratory Data Analysis',
    ],
  },
  {
    id: 'ml-cv',
    name: 'Machine Learning & Computer Vision',
    bedLabel: 'Lavender Terrace',
    accentColor: '#9463C7',
    plantKind: 'lavender',
    items: [
      'YOLOv8',
      'OpenCV',
      'MediaPipe',
      'TensorFlow Lite',
      'Scikit-learn',
      'NumPy',
      'Pandas',
    ],
  },
  {
    id: 'tools',
    name: 'Tools',
    bedLabel: 'Craftsman Shed',
    accentColor: '#36A852',
    plantKind: 'gear',
    items: ['Git', 'GitHub', 'Docker', 'Vercel', 'Render', 'Netlify'],
  },
];
