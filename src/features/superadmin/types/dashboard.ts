export type SuperadminDashboardMetrics = {
  totalTests: number;
  publishedTests: number;
  draftTests: number;
  activeUsers: number;
  visitsLast30Days: number;
  testsByCategory: { categoryId: number | null; name: string; totalTests: number }[];
  mostViewed: { analysisId: number; name: string; visits: number; uniqueVisitors: number }[];
};
