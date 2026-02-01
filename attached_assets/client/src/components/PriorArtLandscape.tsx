/**
 * PriorArtLandscape Component
 *
 * Visualizes the patent landscape with charts and analytics
 * for prior art search results.
 */

import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Treemap,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";
import {
  Building2,
  Calendar,
  Globe,
  Layers,
  TrendingUp,
  Map,
  Network,
  BarChart3,
  PieChart as PieChartIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface LandscapeAnalysis {
  totalPatentsInSpace: number;
  topAssignees: Array<{ name: string; count: number }>;
  yearDistribution: Array<{ year: number; count: number }>;
  geographicCoverage: Array<{ country: string; count: number }>;
  technologyClusters: Array<{ cluster: string; patents: number }>;
}

interface PriorArtResult {
  id: string;
  patentNumber?: string;
  title: string;
  relevanceScore: number;
  similarityType: "identical" | "highly_similar" | "related" | "tangential";
  assignee?: string;
  publicationDate: string;
  ipcClasses: string[];
}

interface PriorArtLandscapeProps {
  landscape: LandscapeAnalysis;
  results: PriorArtResult[];
}

const COLORS = [
  "#2563eb", // blue-600
  "#16a34a", // green-600
  "#dc2626", // red-600
  "#ca8a04", // yellow-600
  "#9333ea", // purple-600
  "#0891b2", // cyan-600
  "#ea580c", // orange-600
  "#4f46e5", // indigo-600
  "#0d9488", // teal-600
  "#be185d", // pink-600
];

const SIMILARITY_COLORS = {
  identical: "#dc2626",
  highly_similar: "#ea580c",
  related: "#ca8a04",
  tangential: "#2563eb",
};

export function PriorArtLandscape({ landscape, results }: PriorArtLandscapeProps) {
  const [activeView, setActiveView] = useState("overview");

  // Process data for charts
  const chartData = useMemo(() => {
    // Year distribution with growth rate
    const yearData = landscape.yearDistribution.map((item, idx, arr) => ({
      ...item,
      growth: idx > 0 ? ((item.count - arr[idx - 1].count) / arr[idx - 1].count * 100).toFixed(1) : 0,
    }));

    // Assignee market share
    const totalAssigneePatents = landscape.topAssignees.reduce((sum, a) => sum + a.count, 0);
    const assigneeData = landscape.topAssignees.slice(0, 8).map((a) => ({
      name: a.name.length > 20 ? a.name.substring(0, 20) + "..." : a.name,
      fullName: a.name,
      count: a.count,
      share: ((a.count / totalAssigneePatents) * 100).toFixed(1),
    }));

    // Geographic distribution for pie chart
    const geoData = landscape.geographicCoverage.map((g) => ({
      name: g.country,
      value: g.count,
    }));

    // Technology clusters for treemap
    const clusterData = landscape.technologyClusters.map((c, i) => ({
      name: c.cluster,
      size: c.patents,
      fill: COLORS[i % COLORS.length],
    }));

    // Similarity distribution
    const similarityData = Object.entries(
      results.reduce((acc, r) => {
        acc[r.similarityType] = (acc[r.similarityType] || 0) + 1;
        return acc;
      }, {} as Record<string, number>)
    ).map(([type, count]) => ({
      name: type.replace("_", " "),
      value: count,
      fill: SIMILARITY_COLORS[type as keyof typeof SIMILARITY_COLORS],
    }));

    // Relevance vs Year scatter data
    const scatterData = results.map((r) => ({
      x: new Date(r.publicationDate).getFullYear(),
      y: r.relevanceScore,
      z: 1,
      name: r.title.substring(0, 30),
      type: r.similarityType,
    }));

    // IPC class distribution
    const ipcCounts: Record<string, number> = {};
    results.forEach((r) => {
      r.ipcClasses.forEach((ipc) => {
        const mainClass = ipc.substring(0, 4);
        ipcCounts[mainClass] = (ipcCounts[mainClass] || 0) + 1;
      });
    });
    const ipcData = Object.entries(ipcCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, value]) => ({ name, value }));

    return {
      yearData,
      assigneeData,
      geoData,
      clusterData,
      similarityData,
      scatterData,
      ipcData,
    };
  }, [landscape, results]);

  return (
    <div className="space-y-6" id="patent-landscape-visualization">
      {/* View Tabs */}
      <Tabs value={activeView} onValueChange={setActiveView} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="timeline" className="flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Timeline
          </TabsTrigger>
          <TabsTrigger value="competitors" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Competitors
          </TabsTrigger>
          <TabsTrigger value="technology" className="flex items-center gap-2">
            <Layers className="h-4 w-4" />
            Technology
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6 mt-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard
              title="Total Patents"
              value={landscape.totalPatentsInSpace}
              icon={<Layers className="h-5 w-5" />}
            />
            <StatCard
              title="Companies"
              value={landscape.topAssignees.length}
              icon={<Building2 className="h-5 w-5" />}
            />
            <StatCard
              title="Countries"
              value={landscape.geographicCoverage.length}
              icon={<Globe className="h-5 w-5" />}
            />
            <StatCard
              title="Tech Clusters"
              value={landscape.technologyClusters.length}
              icon={<Network className="h-5 w-5" />}
            />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Similarity Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Prior Art Similarity Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={chartData.similarityData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) =>
                        `${name} (${(percent * 100).toFixed(0)}%)`
                      }
                    >
                      {chartData.similarityData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Geographic Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Geographic Coverage</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={chartData.geoData}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      dataKey="value"
                      label={({ name, percent }) =>
                        `${name} (${(percent * 100).toFixed(0)}%)`
                      }
                    >
                      {chartData.geoData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Relevance Scatter Plot */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Relevance Score by Publication Year</CardTitle>
              <CardDescription>
                Each point represents a prior art result
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="x"
                    name="Year"
                    domain={["auto", "auto"]}
                    tickFormatter={(val) => val.toString()}
                  />
                  <YAxis
                    type="number"
                    dataKey="y"
                    name="Relevance"
                    domain={[0, 100]}
                    unit="%"
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    formatter={(value: number, name: string) =>
                      name === "Relevance" ? `${value}%` : value
                    }
                  />
                  <Scatter
                    name="Prior Art"
                    data={chartData.scatterData}
                    fill="#2563eb"
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="space-y-6 mt-6">
          {/* Patent Filing Trend */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                Patent Filing Trend
              </CardTitle>
              <CardDescription>
                Historical patent filings in this technology space
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={350}>
                <LineChart data={chartData.yearData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis yAxisId="left" />
                  <YAxis yAxisId="right" orientation="right" unit="%" />
                  <Tooltip />
                  <Legend />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="count"
                    stroke="#2563eb"
                    strokeWidth={2}
                    dot={{ r: 4 }}
                    name="Patents Filed"
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="growth"
                    stroke="#16a34a"
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    dot={{ r: 3 }}
                    name="YoY Growth %"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Yearly Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Patents by Year</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.yearData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="year" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#2563eb" name="Patents" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Competitors Tab */}
        <TabsContent value="competitors" className="space-y-6 mt-6">
          {/* Top Assignees Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Top Patent Holders
              </CardTitle>
              <CardDescription>
                Companies with the most patents in this space
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart
                  data={chartData.assigneeData}
                  layout="vertical"
                  margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={100}
                    tick={{ fontSize: 12 }}
                  />
                  <Tooltip
                    formatter={(value, name, props) => [
                      `${value} patents (${props.payload.share}%)`,
                      props.payload.fullName,
                    ]}
                  />
                  <Bar dataKey="count" fill="#2563eb" name="Patents">
                    {chartData.assigneeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Market Share Pie */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Market Share Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={chartData.assigneeData}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="count"
                    label={({ name, share }) => `${name}: ${share}%`}
                  >
                    {chartData.assigneeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Technology Tab */}
        <TabsContent value="technology" className="space-y-6 mt-6">
          {/* IPC Classification Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Layers className="h-4 w-4" />
                IPC Classification Distribution
              </CardTitle>
              <CardDescription>
                International Patent Classification codes in results
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={chartData.ipcData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="#9333ea" name="Count">
                    {chartData.ipcData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Technology Clusters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Network className="h-4 w-4" />
                Technology Clusters
              </CardTitle>
              <CardDescription>
                Related technology areas and their patent counts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {landscape.technologyClusters.map((cluster, i) => (
                  <div
                    key={i}
                    className="p-4 rounded-lg border"
                    style={{ borderColor: COLORS[i % COLORS.length] }}
                  >
                    <div className="font-medium text-sm">{cluster.cluster}</div>
                    <div className="text-2xl font-bold" style={{ color: COLORS[i % COLORS.length] }}>
                      {cluster.patents}
                    </div>
                    <div className="text-xs text-muted-foreground">patents</div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Technology Cluster Treemap */}
          {landscape.technologyClusters.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Technology Cluster Map</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <Treemap
                    data={chartData.clusterData}
                    dataKey="size"
                    aspectRatio={4 / 3}
                    stroke="#fff"
                    fill="#8884d8"
                  >
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        `${value} patents`,
                        name,
                      ]}
                    />
                  </Treemap>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Helper component for stat cards
function StatCard({
  title,
  value,
  icon,
  trend,
}: {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  trend?: { value: number; positive: boolean };
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-muted-foreground">{icon}</span>
          {trend && (
            <Badge
              variant={trend.positive ? "default" : "destructive"}
              className="text-xs"
            >
              {trend.positive ? "+" : ""}
              {trend.value}%
            </Badge>
          )}
        </div>
        <div className="text-2xl font-bold">{value}</div>
        <div className="text-sm text-muted-foreground">{title}</div>
      </CardContent>
    </Card>
  );
}

export default PriorArtLandscape;
