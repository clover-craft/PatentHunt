import { useState, useEffect, useRef } from "react";
import { useRoute, useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { motion, useScroll, useTransform, useInView, AnimatePresence } from "framer-motion";
import { 
  Breadcrumb, 
  BreadcrumbItem, 
  BreadcrumbLink, 
  BreadcrumbList, 
  BreadcrumbSeparator 
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { 
  DollarSign, 
  Clock, 
  MapPin, 
  Users, 
  Bookmark, 
  BookmarkCheck, 
  Share2, 
  Mail, 
  Eye, 
  CheckCircle2, 
  Calendar, 
  Briefcase, 
  GraduationCap, 
  TrendingUp,
  Rocket,
  Zap,
  Award,
  ChevronRight,
  Home,
  Copy,
  Check,
  Shield,
  Target,
  FileText,
  BarChart,
  Link as LinkIcon
} from "lucide-react";
import { SiLinkedin, SiX } from "react-icons/si";
import { formatDistanceToNow } from "date-fns";
import type { JobPosting, Industry } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ReferralModal from "@/components/ReferralModal";

interface AnimatedCounterProps {
  value: number;
  suffix?: string;
  prefix?: string;
}

function AnimatedCounter({ value, suffix = "", prefix = "" }: AnimatedCounterProps) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) {
      let start = 0;
      const end = value;
      const duration = 1500;
      const increment = end / (duration / 16);
      
      const timer = setInterval(() => {
        start += increment;
        if (start >= end) {
          setCount(end);
          clearInterval(timer);
        } else {
          setCount(Math.floor(start));
        }
      }, 16);
      
      return () => clearInterval(timer);
    }
  }, [isInView, value]);

  return <span ref={ref}>{prefix}{count}{suffix}</span>;
}

// Mock expert avatars for social proof
const MOCK_EXPERTS = [
  { initials: "SC", name: "Dr. Sarah Chen", institution: "MIT" },
  { initials: "MR", name: "Prof. Michael Rodriguez", institution: "Stanford" },
  { initials: "JP", name: "Dr. Jennifer Park", institution: "Google Research" },
  { initials: "DW", name: "Dr. David Wang", institution: "Berkeley" },
  { initials: "AL", name: "Dr. Anna Lee", institution: "CMU" },
  { initials: "RK", name: "Dr. Robert Kumar", institution: "NASA" },
  { initials: "EJ", name: "Dr. Emily Johnson", institution: "Meta AI" },
  { initials: "TC", name: "Dr. Thomas Chen", institution: "IBM Research" },
  { initials: "LM", name: "Dr. Lisa Martinez", institution: "Microsoft" },
  { initials: "KP", name: "Dr. Kevin Patel", institution: "OpenAI" },
  { initials: "SB", name: "Dr. Sophia Brown", institution: "DeepMind" },
  { initials: "JT", name: "Dr. James Taylor", institution: "Tesla" },
];

// Mock institutions
const MOCK_INSTITUTIONS = [
  { name: "MIT", logo: "M" },
  { name: "Stanford", logo: "S" },
  { name: "Google", logo: "G" },
  { name: "Meta", logo: "M" },
  { name: "Berkeley", logo: "B" },
];

export default function JobDetail() {
  const [, params] = useRoute("/experts/job/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const jobId = params?.id;

  const [savedJobs, setSavedJobs] = useState<Set<string>>(new Set());
  const [showReferralModal, setShowReferralModal] = useState(false);
  const [showApplicationModal, setShowApplicationModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [viewIncremented, setViewIncremented] = useState(false);
  const [liveViewers, setLiveViewers] = useState(12);

  const { scrollY } = useScroll();
  const topBarOpacity = useTransform(scrollY, [0, 100], [0, 1]);
  const topBarY = useTransform(scrollY, [0, 100], [-20, 0]);

  // Load saved jobs from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("savedJobs");
    if (saved) {
      setSavedJobs(new Set(JSON.parse(saved)));
    }
  }, []);

  // Simulate live viewers changing
  useEffect(() => {
    const interval = setInterval(() => {
      setLiveViewers(prev => Math.max(8, Math.min(25, prev + (Math.random() > 0.5 ? 1 : -1))));
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  // Fetch job details
  const { data: job, isLoading: jobLoading, error: jobError } = useQuery<JobPosting>({
    queryKey: ["/api/jobs", jobId],
    queryFn: async () => {
      const response = await fetch(`/api/jobs/${jobId}`);
      if (!response.ok) throw new Error("Job not found");
      return response.json();
    },
    enabled: !!jobId,
  });

  // Fetch industry details
  const { data: industry } = useQuery<Industry>({
    queryKey: ["/api/industries", job?.industryId],
    queryFn: async () => {
      const response = await fetch(`/api/industries`);
      if (!response.ok) throw new Error("Failed to fetch industries");
      const industries: Industry[] = await response.json();
      return industries.find(i => i.id === job?.industryId) || industries[0];
    },
    enabled: !!job?.industryId,
  });

  // Fetch similar jobs
  const { data: similarJobsData } = useQuery<{ jobs: JobPosting[] }>({
    queryKey: ["/api/jobs", "similar", job?.industryId, jobId],
    queryFn: async () => {
      const response = await fetch(`/api/jobs?status=open&limit=3`);
      if (!response.ok) throw new Error("Failed to fetch similar jobs");
      return response.json();
    },
    enabled: !!job?.industryId,
  });

  const similarJobs = similarJobsData?.jobs?.filter(j => j.id !== jobId && j.industryId === job?.industryId).slice(0, 3) || [];

  // Increment view count
  useEffect(() => {
    if (job && !viewIncremented) {
      fetch(`/api/jobs/${jobId}/view`, { method: "POST" })
        .then(() => setViewIncremented(true))
        .catch(console.error);
    }
  }, [job, jobId, viewIncremented]);

  // Invalidate jobs list when leaving
  useEffect(() => {
    return () => {
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
    };
  }, []);

  const isSaved = job ? savedJobs.has(job.id) : false;

  const toggleSave = () => {
    if (!job) return;
    
    const newSaved = new Set(savedJobs);
    if (isSaved) {
      newSaved.delete(job.id);
      toast({ title: "Removed from saved jobs" });
    } else {
      newSaved.add(job.id);
      toast({ title: "Job saved!", description: "View your saved jobs anytime." });
    }
    setSavedJobs(newSaved);
    localStorage.setItem("savedJobs", JSON.stringify(Array.from(newSaved)));
  };

  const handleStartApplication = () => {
    setShowApplicationModal(true);
  };

  const copyReferralLink = () => {
    const link = `${window.location.origin}/experts/job/${jobId}?ref=expert`;
    navigator.clipboard.writeText(link);
    setCopiedLink(true);
    toast({ title: "Link copied!", description: "Share with your network to earn $750" });
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const shareOnLinkedIn = () => {
    const url = encodeURIComponent(`${window.location.origin}/experts/job/${jobId}`);
    const text = encodeURIComponent(`Check out this amazing opportunity: ${job?.title}`);
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${url}&text=${text}`, '_blank');
  };

  const shareOnTwitter = () => {
    const url = encodeURIComponent(`${window.location.origin}/experts/job/${jobId}`);
    const text = encodeURIComponent(`Amazing opportunity: ${job?.title} - $${job?.payMin}-${job?.payMax}/hr`);
    window.open(`https://twitter.com/intent/tweet?url=${url}&text=${text}`, '_blank');
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent(`Opportunity: ${job?.title}`);
    const body = encodeURIComponent(`I found this opportunity that might interest you:\n\n${job?.title}\n$${job?.payMin}-${job?.payMax}/hr\n\n${window.location.href}`);
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
  };

  // Loading state
  if (jobLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
          <Skeleton className="h-10 w-64 mb-8" />
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-6">
              <Card>
                <CardHeader>
                  <Skeleton className="h-12 w-3/4 mb-4" />
                  <Skeleton className="h-6 w-48 mb-4" />
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20" />)}
                  </div>
                </CardHeader>
              </Card>
            </div>
            <div className="lg:col-span-2">
              <Card><CardContent className="p-6"><Skeleton className="h-64" /></CardContent></Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (jobError || !job) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <Card className="max-w-md w-full">
          <CardContent className="pt-12 pb-8 text-center">
            <Briefcase className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-2xl font-bold mb-2">Job Not Found</h2>
            <p className="text-muted-foreground mb-6">This job posting could not be found or has been removed.</p>
            <Button onClick={() => setLocation("/experts/opportunities")}>
              Back to Opportunities
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const daysAgo = Math.floor((Date.now() - new Date(job.postedAt).getTime()) / (1000 * 60 * 60 * 24));
  const confidenceScore = job.confidenceScore || 95;

  return (
    <div className="min-h-screen bg-background">
      {/* STICKY TOP BAR */}
      <motion.div 
        className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60"
        style={{ opacity: topBarOpacity, y: topBarY }}
      >
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-3">
          <div className="flex items-center justify-between gap-4">
            <Breadcrumb data-testid="text-breadcrumb">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/">
                      <Home className="h-4 w-4" />
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href="/experts/opportunities">Opportunities</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <span className="font-medium">{job.jobNumber}</span>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>

            <div className="flex items-center gap-3">
              <motion.div
                initial={{ scale: 1 }}
                animate={{ scale: [1, 1.05, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
                data-testid="text-live-viewers"
                className="hidden md:flex items-center gap-2 text-sm text-muted-foreground"
              >
                <div className="relative">
                  <Eye className="h-4 w-4" />
                  <div className="absolute -top-1 -right-1 h-2 w-2 bg-green-500 rounded-full animate-pulse" />
                </div>
                <span>{liveViewers} viewing now</span>
              </motion.div>

              <Badge 
                className="hidden md:flex bg-gradient-to-r from-indigo-600 to-purple-600 text-white border-0"
              >
                {confidenceScore}% match
              </Badge>

              <Button 
                data-testid="button-apply-sticky"
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg"
                onClick={handleStartApplication}
              >
                <span className="hidden md:inline">Apply Now</span>
                <span className="md:hidden">Apply</span>
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* LEFT COLUMN (60%) */}
          <div className="lg:col-span-3 space-y-6">
            {/* HERO SECTION */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="overflow-hidden">
                <div className="h-1 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600" />
                <CardHeader className="space-y-6">
                  {/* Industry Badge */}
                  <motion.div
                    initial={{ scale: 0.9, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <Badge 
                      data-testid="badge-industry"
                      className="bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/50 dark:to-purple-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-sm px-3 py-1"
                    >
                      <Zap className="h-3 w-3 mr-1" />
                      {industry?.name || "Expert Opportunity"}
                    </Badge>
                  </motion.div>

                  {/* Job Title */}
                  <div>
                    <h1 
                      data-testid="text-job-title"
                      className="text-3xl md:text-4xl lg:text-5xl font-bold mb-3 bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent leading-tight"
                    >
                      {job.title.replace(/^Subject Matter Expert - /i, '')}
                    </h1>
                    <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4" />
                        <span className="font-medium">AI Venture Holdings</span>
                      </div>
                      <Separator orientation="vertical" className="h-4" />
                      <span>{daysAgo === 0 ? 'Posted today' : `Posted ${daysAgo}d ago`}</span>
                      <Separator orientation="vertical" className="h-4" />
                      <Badge variant="outline" className="bg-green-50 dark:bg-green-950/30 text-green-700 dark:text-green-300 border-green-200 dark:border-green-800">
                        Actively hiring
                      </Badge>
                      <Button 
                        data-testid="button-save-job"
                        variant="ghost" 
                        size="sm"
                        onClick={toggleSave}
                        className="ml-auto"
                      >
                        <motion.div
                          animate={isSaved ? { scale: [1, 1.2, 1] } : {}}
                          transition={{ duration: 0.3 }}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="h-4 w-4 fill-current text-indigo-600" />
                          ) : (
                            <Bookmark className="h-4 w-4" />
                          )}
                        </motion.div>
                        <span className="ml-2">{isSaved ? 'Saved' : 'Save'}</span>
                      </Button>
                    </div>
                  </div>

                  {/* STAT CARDS */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 pt-4">
                    <motion.div
                      data-testid="card-stat-0"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.1 }}
                      className="group hover-elevate rounded-lg p-4 bg-gradient-to-br from-emerald-50 to-cyan-50 dark:from-emerald-950/30 dark:to-cyan-950/30 border border-emerald-200 dark:border-emerald-800"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-emerald-600 to-cyan-600 text-white flex-shrink-0">
                          <DollarSign className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-muted-foreground mb-2 whitespace-nowrap">Compensation</p>
                          <p className="text-base sm:text-lg font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent break-words">
                            <AnimatedCounter value={job.payMin} prefix="$" />-<AnimatedCounter value={job.payMax} />/hr
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      data-testid="card-stat-1"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.2 }}
                      className="group hover-elevate rounded-lg p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-800"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex-shrink-0">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-muted-foreground mb-2 whitespace-nowrap">Commitment</p>
                          <p className="text-base sm:text-lg font-bold text-blue-700 dark:text-blue-300 break-words">
                            {job.estimatedHours || 15}-25 hrs/wk
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      data-testid="card-stat-2"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.3 }}
                      className="group hover-elevate rounded-lg p-4 bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30 border border-purple-200 dark:border-purple-800"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 text-white flex-shrink-0">
                          <MapPin className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-muted-foreground mb-2 whitespace-nowrap">Location</p>
                          <p className="text-base sm:text-lg font-bold text-purple-700 dark:text-purple-300">
                            Remote
                          </p>
                        </div>
                      </div>
                    </motion.div>

                    <motion.div
                      data-testid="card-stat-3"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.4 }}
                      className="group hover-elevate rounded-lg p-4 bg-gradient-to-br from-orange-50 to-amber-50 dark:from-orange-950/30 dark:to-amber-950/30 border border-orange-200 dark:border-orange-800"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-gradient-to-br from-orange-600 to-amber-600 text-white flex-shrink-0">
                          <Users className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-muted-foreground mb-2 whitespace-nowrap">Interest</p>
                          <p className="text-base sm:text-lg font-bold text-orange-700 dark:text-orange-300 break-words">
                            <AnimatedCounter value={(job.baseApplicantCount || 0) + job.applicantCount} /> applicants
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </CardHeader>
              </Card>
            </motion.div>

            {/* EXPANDABLE SECTIONS */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="text-2xl">Opportunity Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <Accordion type="multiple" defaultValue={["about-role"]} className="w-full">
                    <AccordionItem value="about-role" data-testid="accordion-about-role">
                      <AccordionTrigger 
                        data-testid="button-expand-about-role"
                        className="text-lg font-semibold hover:no-underline"
                      >
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-1 bg-gradient-to-b from-indigo-600 to-purple-600 rounded-full" />
                          <FileText className="h-5 w-5 text-indigo-600" />
                          <span>About the Role</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div 
                          className="prose prose-sm md:prose-base dark:prose-invert max-w-none pl-11"
                          dangerouslySetInnerHTML={{ __html: job.htmlContent }}
                        />
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="qualifications" data-testid="accordion-qualifications">
                      <AccordionTrigger 
                        data-testid="button-expand-qualifications"
                        className="text-lg font-semibold hover:no-underline"
                      >
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-1 bg-gradient-to-b from-emerald-600 to-cyan-600 rounded-full" />
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          <span>Ideal Qualifications</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-3 pl-11">
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                            <p>{job.yearsExperience}+ years of domain expertise in {industry?.name}</p>
                          </div>
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                            <p>Advanced degree (Ph.D. or M.S.) preferred in relevant field</p>
                          </div>
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                            <p>Patent application or review experience is a plus</p>
                          </div>
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                            <p>Strong technical writing and analytical skills</p>
                          </div>
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5" />
                            <p>Ability to evaluate novelty and technical feasibility</p>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="compensation" data-testid="accordion-compensation">
                      <AccordionTrigger 
                        data-testid="button-expand-compensation"
                        className="text-lg font-semibold hover:no-underline"
                      >
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-1 bg-gradient-to-b from-amber-600 to-orange-600 rounded-full" />
                          <DollarSign className="h-5 w-5 text-amber-600" />
                          <span>Compensation & Benefits</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-4 pl-11">
                          <div className="grid gap-3">
                            <div className="flex justify-between items-center p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30">
                              <span className="font-medium">Hourly Rate</span>
                              <span className="text-lg font-bold text-emerald-600">${job.payMin}-${job.payMax}/hour</span>
                            </div>
                            <div className="flex justify-between items-center p-3 rounded-lg bg-blue-50 dark:bg-blue-950/30">
                              <span className="font-medium">Estimated Hours</span>
                              <span className="text-lg font-bold text-blue-600">{job.estimatedHours || 15}-25 hours/week</span>
                            </div>
                            <div className="flex justify-between items-center p-3 rounded-lg bg-purple-50 dark:bg-purple-950/30">
                              <span className="font-medium">Project Duration</span>
                              <span className="text-lg font-bold text-purple-600">4-8 weeks</span>
                            </div>
                          </div>
                          <div className="pt-2">
                            <p className="text-sm text-muted-foreground">💡 Flexible schedule - work on your own time</p>
                            <p className="text-sm text-muted-foreground">🌍 100% remote - work from anywhere</p>
                            <p className="text-sm text-muted-foreground">🚀 Fast payment processing within 7 days</p>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="process" data-testid="accordion-process">
                      <AccordionTrigger 
                        data-testid="button-expand-process"
                        className="text-lg font-semibold hover:no-underline"
                      >
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-1 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-full" />
                          <Target className="h-5 w-5 text-blue-600" />
                          <span>Application Process</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-4 pl-11">
                          <div className="flex gap-4">
                            <div className="flex flex-col items-center">
                              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-sm">1</div>
                              <div className="h-full w-px bg-gradient-to-b from-indigo-600 to-purple-600 my-2" />
                            </div>
                            <div className="pb-8">
                              <h4 className="font-semibold mb-1">Submit Application</h4>
                              <p className="text-sm text-muted-foreground">Complete the online application form with your background and expertise.</p>
                            </div>
                          </div>
                          <div className="flex gap-4">
                            <div className="flex flex-col items-center">
                              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-sm">2</div>
                              <div className="h-full w-px bg-gradient-to-b from-indigo-600 to-purple-600 my-2" />
                            </div>
                            <div className="pb-8">
                              <h4 className="font-semibold mb-1">Initial Review (48-72 hours)</h4>
                              <p className="text-sm text-muted-foreground">Our team reviews your qualifications and expertise match.</p>
                            </div>
                          </div>
                          <div className="flex gap-4">
                            <div className="flex flex-col items-center">
                              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-sm">3</div>
                              <div className="h-full w-px bg-gradient-to-b from-indigo-600 to-purple-600 my-2" />
                            </div>
                            <div className="pb-8">
                              <h4 className="font-semibold mb-1">Technical Interview</h4>
                              <p className="text-sm text-muted-foreground">Brief discussion about the patent opportunity and your approach.</p>
                            </div>
                          </div>
                          <div className="flex gap-4">
                            <div className="flex flex-col items-center">
                              <div className="h-8 w-8 rounded-full bg-gradient-to-br from-emerald-600 to-cyan-600 text-white flex items-center justify-center font-bold text-sm">4</div>
                            </div>
                            <div>
                              <h4 className="font-semibold mb-1">Start Working</h4>
                              <p className="text-sm text-muted-foreground">Get matched with the project and begin your expert review.</p>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem value="about-company" data-testid="accordion-about-company">
                      <AccordionTrigger 
                        data-testid="button-expand-about-company"
                        className="text-lg font-semibold hover:no-underline"
                      >
                        <div className="flex items-center gap-2">
                          <div className="h-8 w-1 bg-gradient-to-b from-purple-600 to-pink-600 rounded-full" />
                          <Award className="h-5 w-5 text-purple-600" />
                          <span>About AI Venture Holdings</span>
                        </div>
                      </AccordionTrigger>
                      <AccordionContent>
                        <div className="space-y-4 pl-11">
                          <p className="text-muted-foreground">
                            PatentHunt.ai is revolutionizing the patent development process by connecting cutting-edge 
                            AI technology with world-class subject matter experts. Our platform transforms industry 
                            problems into comprehensive, defensible patent concepts.
                          </p>
                          <div className="grid md:grid-cols-2 gap-4 pt-4">
                            <div className="p-4 rounded-lg bg-gradient-to-br from-purple-50 to-blue-50 dark:from-purple-950/30 dark:to-blue-950/30 border border-purple-200 dark:border-purple-800">
                              <div className="flex items-start gap-3">
                                <Award className="h-6 w-6 text-purple-600 flex-shrink-0" />
                                <div>
                                  <h4 className="font-semibold mb-1">Industry Leadership</h4>
                                  <p className="text-sm text-muted-foreground">
                                    Working with Fortune 500 companies to secure their intellectual property
                                  </p>
                                </div>
                              </div>
                            </div>
                            <div className="p-4 rounded-lg bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border border-blue-200 dark:border-blue-800">
                              <div className="flex items-start gap-3">
                                <Users className="h-6 w-6 text-blue-600 flex-shrink-0" />
                                <div>
                                  <h4 className="font-semibold mb-1">Expert Network</h4>
                                  <p className="text-sm text-muted-foreground">
                                    Join 500+ top-tier patent experts and innovators worldwide
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>
            </motion.div>

            {/* SOCIAL PROOF SECTION */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <Card className="overflow-hidden">
                <div className="bg-gradient-to-r from-indigo-50 via-purple-50 to-pink-50 dark:from-indigo-950/30 dark:via-purple-950/30 dark:to-pink-950/30 p-6">
                  <h3 className="text-xl font-bold mb-2">Join 500+ Elite Experts Building Tomorrow</h3>
                  <p className="text-muted-foreground mb-6">
                    Work alongside top researchers and innovators from leading institutions
                  </p>

                  {/* Avatar Row */}
                  <div className="flex items-center gap-2 mb-6 flex-wrap">
                    {MOCK_EXPERTS.slice(0, 12).map((expert, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.05 }}
                        whileHover={{ scale: 1.1, zIndex: 10 }}
                        className="group relative"
                      >
                        <Avatar className="h-10 w-10 border-2 border-white dark:border-gray-800">
                          <AvatarFallback className="bg-gradient-to-br from-indigo-600 to-purple-600 text-white text-xs font-bold">
                            {expert.initials}
                          </AvatarFallback>
                        </Avatar>
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-black text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                          {expert.name}<br/>
                          <span className="text-gray-300">{expert.institution}</span>
                        </div>
                      </motion.div>
                    ))}
                    <Badge className="bg-white dark:bg-gray-800 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                      +488 more
                    </Badge>
                  </div>

                  {/* Institution Logos */}
                  <div>
                    <p className="text-sm text-muted-foreground mb-3">Trusted by leading institutions:</p>
                    <div className="flex items-center gap-4 flex-wrap">
                      {MOCK_INSTITUTIONS.map((inst, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0 }}
                          whileInView={{ opacity: 1 }}
                          viewport={{ once: true }}
                          transition={{ delay: i * 0.1 }}
                          whileHover={{ scale: 1.05 }}
                          className="group"
                        >
                          <div className="px-4 py-2 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 font-bold text-lg grayscale group-hover:grayscale-0 transition-all">
                            {inst.name}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* REFERRAL SECTION */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <Card className="overflow-hidden">
                <div className="relative p-6 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white">
                  {/* Grid pattern - positioned behind content */}
                  <div 
                    className="absolute inset-0 opacity-5 pointer-events-none"
                    style={{
                      backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                      zIndex: 0
                    }}
                  />
                  <div className="relative z-10">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-lg bg-white/20 backdrop-blur-sm">
                        <Share2 className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-2xl font-bold mb-2">Earn $750 per Successful Referral</h3>
                        <p className="text-white/90 mb-6">
                          Your network could be perfect for this role. Earn $750 for each expert you refer who gets hired.
                        </p>

                        <div className="flex gap-2 mb-4">
                          <Input 
                            readOnly
                            value={`${window.location.origin}/experts/job/${jobId}?ref=expert`}
                            className="bg-white/20 backdrop-blur-sm border-white/30 text-white placeholder:text-white/60"
                          />
                          <Button 
                            onClick={copyReferralLink}
                            className="bg-white text-purple-700 hover:bg-white/90 shrink-0"
                          >
                            {copiedLink ? (
                              <>
                                <Check className="h-4 w-4 mr-2" />
                                Copied!
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4 mr-2" />
                                Copy
                              </>
                            )}
                          </Button>
                        </div>

                        <div className="flex gap-2">
                          <Button 
                            onClick={shareOnLinkedIn}
                            size="sm"
                            className="bg-[#0077b5] hover:bg-[#006399] text-white"
                          >
                            <SiLinkedin className="h-4 w-4 mr-2" />
                            LinkedIn
                          </Button>
                          <Button 
                            onClick={shareOnTwitter}
                            size="sm"
                            className="bg-black hover:bg-gray-800 text-white"
                          >
                            <SiX className="h-4 w-4 mr-2" />
                            X
                          </Button>
                          <Button 
                            onClick={shareViaEmail}
                            size="sm"
                            variant="secondary"
                          >
                            <Mail className="h-4 w-4 mr-2" />
                            Email
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          </div>

          {/* RIGHT COLUMN (40%) - STICKY */}
          <div className="lg:col-span-2 space-y-6">
            <div className="sticky top-20 space-y-6">
              {/* APPLICATION CARD */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="overflow-hidden">
                  <div className="h-1 bg-gradient-to-r from-indigo-600 to-purple-600" />
                  <CardContent className="p-6 space-y-6">
                    <div>
                      <h3 className="text-lg font-semibold mb-2">Apply to this Opportunity</h3>
                      <p className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-cyan-600 bg-clip-text text-transparent">
                        ${job.payMin}-{job.payMax}
                        <span className="text-lg"> per hour</span>
                      </p>
                    </div>

                    <Button 
                      data-testid="button-start-application"
                      onClick={handleStartApplication}
                      className="w-full h-14 text-lg bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all"
                    >
                      <Rocket className="mr-2 h-5 w-5" />
                      Start Application
                    </Button>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground" data-testid="text-response-time">
                        <Zap className="h-4 w-4 text-amber-500" />
                        <span>Typical response: 48 hours</span>
                      </div>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <Eye className="h-4 w-4 text-blue-500" />
                        <span>{liveViewers} experts viewing now</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* QUICK FACTS */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.1 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Facts</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Rocket className="h-5 w-5 text-indigo-600 mt-0.5" />
                      <div>
                        <p className="font-semibold mb-1">Start date</p>
                        <p className="text-sm text-muted-foreground">Immediate</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <Clock className="h-5 w-5 text-emerald-600 mt-0.5" />
                      <div>
                        <p className="font-semibold mb-1">Duration</p>
                        <p className="text-sm text-muted-foreground">4-8 weeks</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <Briefcase className="h-5 w-5 text-purple-600 mt-0.5" />
                      <div>
                        <p className="font-semibold mb-1">Work style</p>
                        <p className="text-sm text-muted-foreground">Asynchronous, Remote</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <BarChart className="h-5 w-5 text-blue-600 mt-0.5" />
                      <div>
                        <p className="font-semibold mb-1">Experience</p>
                        <p className="text-sm text-muted-foreground">{job.yearsExperience}+ years required</p>
                      </div>
                    </div>
                    <Separator />
                    <div className="flex items-start gap-3">
                      <GraduationCap className="h-5 w-5 text-amber-600 mt-0.5" />
                      <div>
                        <p className="font-semibold mb-1">Education</p>
                        <p className="text-sm text-muted-foreground">Ph.D. or M.S. preferred</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* SIMILAR OPPORTUNITIES */}
              {similarJobs.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Similar Opportunities</CardTitle>
                      <CardDescription>Other roles you might be interested in</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {similarJobs.map((similarJob, i) => (
                        <motion.div
                          key={similarJob.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.1 }}
                          whileHover={{ scale: 1.02 }}
                          data-testid={`card-similar-job-${similarJob.id}`}
                        >
                          <Link 
                            href={`/experts/job/${similarJob.id}`}
                            data-testid={`link-similar-job-${similarJob.id}`}
                          >
                            <Card className="hover-elevate active-elevate-2 cursor-pointer">
                              <CardContent className="p-4">
                                <h4 className="font-semibold mb-2 line-clamp-2">{similarJob.title}</h4>
                                <p className="text-lg font-bold text-emerald-600 mb-2">
                                  ${similarJob.payMin}-{similarJob.payMax}/hr
                                </p>
                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                  <Users className="h-3 w-3" />
                                  <span>{(similarJob.baseApplicantCount || 0) + similarJob.applicantCount} applicants</span>
                                </div>
                              </CardContent>
                            </Card>
                          </Link>
                        </motion.div>
                      ))}

                      <Button 
                        variant="outline" 
                        className="w-full mt-3"
                        onClick={() => setLocation("/experts/opportunities")}
                      >
                        View All Opportunities
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM CTA SECTION */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mt-12"
        >
          <Card className="overflow-hidden relative">
            {/* Gradient background */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary to-secondary" />
            
            {/* Grid pattern - positioned behind content */}
            <div 
              className="absolute inset-0 opacity-5 pointer-events-none"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                zIndex: 0
              }}
            />
            
            <CardContent className="relative z-10 py-16 px-8 text-center text-white">
              <motion.div
                initial={{ scale: 0.95 }}
                animate={{ scale: 1 }}
                transition={{ duration: 2, repeat: Infinity, repeatType: "reverse" }}
              >
                <h2 className="text-4xl md:text-5xl font-bold mb-4">
                  Ready to Apply? Join the Elite
                </h2>
              </motion.div>
              <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
                Applications reviewed within 48-72 hours. Join 500+ experts earning $80-200/hr.
              </p>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button 
                  data-testid="button-apply-bottom"
                  onClick={handleStartApplication}
                  size="lg"
                  className="h-16 px-12 text-xl bg-white text-indigo-600 hover:bg-white/90 shadow-2xl"
                >
                  <Rocket className="mr-3 h-6 w-6" />
                  Start Your Application
                  <ChevronRight className="ml-3 h-6 w-6" />
                </Button>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      <ReferralModal 
        open={showReferralModal}
        onOpenChange={setShowReferralModal}
      />

      {/* Application Modal */}
      <Dialog open={showApplicationModal} onOpenChange={setShowApplicationModal}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
              {job?.title} - Apply Here
            </DialogTitle>
            <DialogDescription>
              Complete your application to join this premium innovation validation project. Typical response time: 48 hours.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6 py-4">
            {/* Application Form */}
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Full Name</label>
                <Input data-testid="input-apply-name" placeholder="Dr. Jane Smith" />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Email</label>
                <Input data-testid="input-apply-email" type="email" placeholder="jane@university.edu" />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Institution / Current Employer</label>
                <Input data-testid="input-apply-institution" placeholder="MIT, Google, etc." />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Years of Experience</label>
                <Select>
                  <SelectTrigger data-testid="select-apply-experience">
                    <SelectValue placeholder="Select experience level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1-3">1-3 years</SelectItem>
                    <SelectItem value="3-5">3-5 years</SelectItem>
                    <SelectItem value="5-7">5-7 years</SelectItem>
                    <SelectItem value="7+">7+ years</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">How did you hear about us?</label>
                <Select>
                  <SelectTrigger data-testid="select-apply-source">
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="referral">Referral from colleague</SelectItem>
                    <SelectItem value="google">Google Search</SelectItem>
                    <SelectItem value="job-board">Job Board</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">What is your superpower?</label>
                <Textarea 
                  data-testid="textarea-apply-superpower"
                  placeholder="Describe your unique expertise or differentiator that makes you exceptional for this role..."
                  rows={3}
                  className="resize-none"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Weekly Availability</label>
                <Select>
                  <SelectTrigger data-testid="select-apply-availability">
                    <SelectValue placeholder="Select hours per week" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1-5">1-5 hours/week</SelectItem>
                    <SelectItem value="5-10">5-10 hours/week</SelectItem>
                    <SelectItem value="10-20">10-20 hours/week</SelectItem>
                    <SelectItem value="20-40">20-40 hours/week</SelectItem>
                    <SelectItem value="40+">40+ hours/week</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-3 block">Compensation Preference</label>
                <RadioGroup defaultValue="hourly" data-testid="radio-apply-compensation">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="hourly" id="hourly" />
                    <Label htmlFor="hourly" className="font-normal cursor-pointer">Hourly rate only</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="equity" id="equity" />
                    <Label htmlFor="equity" className="font-normal cursor-pointer">Equity upside preferred</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="both" id="both" />
                    <Label htmlFor="both" className="font-normal cursor-pointer">Both hourly + equity</Label>
                  </div>
                </RadioGroup>
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Why are you interested in this opportunity?</label>
                <Textarea 
                  data-testid="textarea-apply-interest"
                  placeholder="Share your motivation and relevant experience..."
                  rows={4}
                  className="resize-none"
                />
              </div>
              
              <div>
                <label className="text-sm font-medium mb-2 block">Resume / CV (Optional)</label>
                <Input data-testid="input-apply-resume" type="file" accept=".pdf,.doc,.docx" />
              </div>
              
              <div className="flex items-start space-x-2 pt-2">
                <Checkbox id="nda" data-testid="checkbox-apply-nda" />
                <Label 
                  htmlFor="nda" 
                  className="text-sm font-normal cursor-pointer leading-relaxed"
                >
                  I agree to sign an NDA and maintain confidentiality about this project{" "}
                  <span className="text-destructive">*</span>
                </Label>
              </div>
              
              <div className="p-4 rounded-lg bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/30 dark:to-purple-950/30 border border-indigo-200 dark:border-indigo-800">
                <div className="flex items-start gap-3">
                  <DollarSign className="h-5 w-5 text-indigo-600 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-sm mb-1">💰 Refer Experts, Earn $750</h4>
                    <p className="text-sm text-muted-foreground">
                      Know someone perfect for this role? Refer qualified experts and earn $750 for each successful hire!
                    </p>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="flex gap-3 pt-4">
              <Button
                data-testid="button-cancel-application"
                variant="outline"
                onClick={() => setShowApplicationModal(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                data-testid="button-submit-application"
                onClick={() => {
                  toast({
                    title: "Application Submitted! ✅",
                    description: "We'll review your application and respond within 48-72 hours.",
                  });
                  setShowApplicationModal(false);
                }}
                className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white"
              >
                <CheckCircle2 className="mr-2 h-4 w-4" />
                Submit Application
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
