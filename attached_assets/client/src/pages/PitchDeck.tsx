import { 
  DeckNavigator, 
  TitleSlide, 
  ContentSlide, 
  MetricsSlide, 
  BulletSlide,
  TwoColumnSlide 
} from "@/components/PitchDeck/DeckTemplate";
import { Sparkles, Target, Users, Zap, Shield, TrendingUp } from "lucide-react";

export default function PitchDeck() {
  const slides = [
    // Slide 1: Title
    <TitleSlide 
      title="PatentHunt.AI"
      subtitle="Transform Industry Problems into Defensible Patents"
      accent="AI-Powered Patent Generation Platform"
    />,

    // Slide 2: The Problem
    <ContentSlide title="The Problem">
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-destructive/10 rounded-lg flex-shrink-0">
            <Target className="h-8 w-8 text-destructive" />
          </div>
          <div>
            <h3 className="text-2xl font-semibold mb-2">Patent Process is Broken</h3>
            <p className="text-muted-foreground text-lg">
              Traditional patent development takes 6-12 months, costs $15,000-$30,000, 
              and requires extensive legal expertise that most innovators don't have.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="p-3 bg-destructive/10 rounded-lg flex-shrink-0">
            <Users className="h-8 w-8 text-destructive" />
          </div>
          <div>
            <h3 className="text-2xl font-semibold mb-2">Expert Validation Gap</h3>
            <p className="text-muted-foreground text-lg">
              Finding subject matter experts to validate and refine patent ideas is 
              time-consuming, expensive, and often impossible for individual inventors.
            </p>
          </div>
        </div>
      </div>
    </ContentSlide>,

    // Slide 3: The Solution
    <ContentSlide title="Our Solution">
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-accent/20 rounded-lg flex-shrink-0">
            <Sparkles className="h-8 w-8 text-accent" />
          </div>
          <div>
            <h3 className="text-2xl font-semibold mb-2">AI Patent Generation</h3>
            <p className="text-muted-foreground text-lg">
              Generate complete patent concepts in minutes with claims, prior art analysis, 
              patentability scores, and implementation roadmaps—all powered by GPT-4.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-4">
          <div className="p-3 bg-accent/20 rounded-lg flex-shrink-0">
            <Users className="h-8 w-8 text-accent" />
          </div>
          <div>
            <h3 className="text-2xl font-semibold mb-2">Expert Marketplace</h3>
            <p className="text-muted-foreground text-lg">
              Connect with subject matter experts who review, validate, and refine your 
              patent ideas through our confidential job board system.
            </p>
          </div>
        </div>
      </div>
    </ContentSlide>,

    // Slide 4: How It Works
    <BulletSlide 
      title="How It Works"
      bullets={[
        "Submit an industry problem or innovation idea",
        "AI generates complete patent concepts with claims and prior art",
        "Review patentability scores, market value, and defensibility ratings",
        "Generate USPTO-compliant provisional patent documents instantly",
        "Post to expert marketplace for validation and refinement",
        "Download complete patent packages ready for filing"
      ]}
    />,

    // Slide 5: Key Features
    <TwoColumnSlide 
      title="Platform Features"
      left={
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
              <Zap className="h-5 w-5 text-accent" />
              AI Patent Generation
            </h3>
            <p className="text-muted-foreground">
              Multi-claim patents with detailed descriptions, prior art analysis, 
              and implementation roadmaps in minutes.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
              <Shield className="h-5 w-5 text-accent" />
              USPTO Documents
            </h3>
            <p className="text-muted-foreground">
              Generate complete provisional patent applications with inventor 
              profiles and Google Apps Scripts integration.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
              <Users className="h-5 w-5 text-accent" />
              Expert Marketplace
            </h3>
            <p className="text-muted-foreground">
              Recruit subject matter experts through confidential job postings 
              organized by industry.
            </p>
          </div>
        </div>
      }
      right={
        <div className="space-y-6">
          <div>
            <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-accent" />
              Market Analysis
            </h3>
            <p className="text-muted-foreground">
              AI-estimated market values, competitive landscape analysis, 
              and monetization potential for each patent.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
              <Target className="h-5 w-5 text-accent" />
              Batch Processing
            </h3>
            <p className="text-muted-foreground">
              Upload CSV files with multiple industry problems and generate 
              patents in bulk with progress tracking.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-semibold mb-2 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-accent" />
              Portfolio Management
            </h3>
            <p className="text-muted-foreground">
              Dashboard with analytics, industry summaries, PDF exports, 
              and comprehensive patent tracking.
            </p>
          </div>
        </div>
      }
    />,

    // Slide 6: Market Metrics
    <MetricsSlide 
      title="Platform Metrics"
      metrics={[
        { label: "Patent Generation Time", value: "< 5min", color: "text-green-600 dark:text-green-500" },
        { label: "Cost vs Traditional", value: "95% ↓", color: "text-accent" },
        { label: "AI Accuracy", value: "GPT-4", color: "text-purple-600 dark:text-purple-500" },
        { label: "Industries Covered", value: "20+", color: "text-blue-600 dark:text-blue-500" },
        { label: "Expert Network", value: "Growing", color: "text-accent" },
        { label: "USPTO Ready", value: "100%", color: "text-green-600 dark:text-green-500" }
      ]}
    />,

    // Slide 7: Business Model
    <BulletSlide 
      title="Revenue Streams"
      bullets={[
        "Subscription tiers for patent generation and USPTO document downloads",
        "Expert marketplace transaction fees (10-15% of expert compensation)",
        "Enterprise licensing for law firms and corporate IP departments",
        "API access for third-party integrations and white-label solutions",
        "Premium features: advanced analytics, priority support, bulk processing"
      ]}
    />,

    // Slide 8: Technology Stack
    <TwoColumnSlide 
      title="Technology"
      left={
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">AI & Backend</h3>
          <ul className="space-y-2 text-muted-foreground">
            <li>• OpenAI GPT-4 Turbo for patent generation</li>
            <li>• Node.js + TypeScript + Express</li>
            <li>• PostgreSQL (Neon Serverless)</li>
            <li>• Drizzle ORM for type-safe queries</li>
            <li>• Session-based authentication</li>
          </ul>
        </div>
      }
      right={
        <div className="space-y-4">
          <h3 className="text-xl font-semibold">Frontend & Tools</h3>
          <ul className="space-y-2 text-muted-foreground">
            <li>• React 18 + TypeScript + Vite</li>
            <li>• TailwindCSS + shadcn/ui components</li>
            <li>• TanStack Query for data management</li>
            <li>• jsPDF for document generation</li>
            <li>• Framer Motion for animations</li>
          </ul>
        </div>
      }
    />,

    // Slide 9: Competitive Advantages
    <BulletSlide 
      title="Why We Win"
      bullets={[
        "First-to-market AI patent generation platform with expert validation marketplace",
        "95% faster and cheaper than traditional patent development process",
        "USPTO-compliant documents generated automatically with inventor profiles",
        "Confidential expert recruitment protects IP while enabling collaboration",
        "Scalable technology stack built for rapid growth and enterprise adoption"
      ]}
    />,

    // Slide 10: Closing
    <TitleSlide 
      title="Ready to Transform Patent Development"
      subtitle="Join the AI-powered intellectual property revolution"
      accent="PatentHunt.AI — Where Innovation Meets Protection"
    />
  ];

  return <DeckNavigator slides={slides} deckTitle="PatentHunt.AI Pitch Deck" />;
}
