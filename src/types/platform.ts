export interface LearnGuide {
  slug: string;
  title: string;
  summary: string;
  readTimeMinutes: number;
  category: string;
  relatedScenarioSlug: string;
  sections: {
    heading: string;
    body: string;
    takeaway?: string;
  }[];
}
