import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TopNavbar } from "@/components/TopNavbar";
import { motion, useInView } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { 
  Lightbulb, 
  Network, 
  Shield, 
  TrendingUp, 
  DollarSign, 
  Clock, 
  Star, 
  Check, 
  Lock,
  ChevronDown,
  ArrowRight,
  Users,
  Zap,
  Award,
  Github,
  Linkedin,
  Twitter
} from "lucide-react";
import { useRef, useEffect, useState } from "react";

import heroImage1 from "@assets/0_2_1770013139253.jpg";
import heroImage2 from "@assets/0_3-1_1770013139253.jpg";
import heroImage3 from "@assets/0_3-2_1770013139253.jpg";
import heroImage4 from "@assets/0_3_1770013139254.jpg";

// Helper function to strip HTML tags from text
function stripHtml(html: string): string {
  if (!html) return '';
  return html.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
}

// Helper function to generate expertise-focused description for jobs
function getExpertiseDescription(job: { industry?: string; title?: string; complexity?: string }): string {
  const industry = job.industry || 'Technology';
  const complexity = job.complexity?.toLowerCase() || 'standard';
  
  const industryDescriptions: Record<string, string> = {
    'Healthcare': 'Seeking experts with deep knowledge in medical devices, clinical workflows, or healthcare IT systems to evaluate technical feasibility and innovation potential.',
    'Biotechnology': 'Looking for specialists in molecular biology, bioinformatics, or pharmaceutical development to assess novel approaches and scientific validity.',
    'Artificial Intelligence': 'Need AI/ML experts with hands-on experience in model development, neural networks, or applied machine learning to review technical implementations.',
    'Robotics': 'Seeking engineers with expertise in mechatronics, control systems, or autonomous systems to evaluate mechanical and software integration.',
    'Clean Energy': 'Looking for specialists in renewable energy, battery technology, or grid systems to assess sustainability and technical innovation.',
    'FinTech': 'Need experts in financial systems, blockchain, or payment infrastructure to evaluate security and regulatory compliance.',
    'Cybersecurity': 'Seeking security professionals with expertise in threat analysis, encryption, or network security to review defensive innovations.',
    'Aerospace': 'Looking for aerospace engineers with experience in propulsion, materials science, or avionics systems.',
    'Agriculture': 'Need specialists in precision agriculture, crop science, or agricultural machinery to evaluate farming innovations.',
    'Automotive': 'Seeking engineers with expertise in EV systems, autonomous driving, or vehicle manufacturing processes.',
    'Construction': 'Looking for specialists in structural engineering, smart buildings, or construction technology.',
    'Consumer Electronics': 'Need experts in hardware design, embedded systems, or consumer product development.',
    'Education': 'Seeking specialists in educational technology, learning science, or curriculum development.',
    'Entertainment': 'Looking for experts in media technology, gaming systems, or content delivery platforms.',
    'Manufacturing': 'Need specialists in industrial automation, quality control, or production optimization.',
    'Materials Science': 'Seeking experts in advanced materials, nanotechnology, or materials engineering.',
    'Telecommunications': 'Looking for specialists in network infrastructure, 5G systems, or communications protocols.',
    'Transportation': 'Need experts in logistics systems, fleet management, or transportation infrastructure.',
  };
  
  const defaultDescription = `Seeking domain experts with ${complexity === 'high' ? 'advanced' : 'strong'} knowledge in ${industry} to evaluate technical feasibility and innovation potential of emerging solutions.`;
  
  return industryDescriptions[industry] || defaultDescription;
}

// Testimonials data
const testimonials = [
  {
    name: "Dr. Sarah Chen",
    role: "Ph.D. Computer Vision",
    org: "MIT",
    avatar: "SC",
    quote: "PatentHunt connected me with breakthrough innovations that perfectly matched my expertise. The compensation and flexibility are exceptional.",
    rating: 5
  },
  {
    name: "Prof. Michael Rodriguez",
    role: "Aerospace Engineering",
    org: "Stanford",
    avatar: "MR",
    quote: "As a NASA consultant, I value precision. PatentHunt's expert matching and project quality are game-changing.",
    rating: 5
  },
  {
    name: "Dr. Jennifer Park",
    role: "Biotechnology",
    org: "Google Research",
    avatar: "JP",
    quote: "I've validated 12 innovation projects through PatentHunt. The compensation is fair and the work is intellectually stimulating.",
    rating: 5
  }
];

// Animated counter component
function AnimatedCounter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true });

  useEffect(() => {
    if (isInView) {
      let start = 0;
      const end = value;
      const duration = 2000;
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

  return <span ref={ref}>{count}{suffix}</span>;
}

const heroImages = [heroImage1, heroImage2, heroImage3, heroImage4];

function HeroBackground() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % heroImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0">
      {heroImages.map((image, index) => (
        <div
          key={index}
          className="absolute inset-0 transition-opacity duration-1000"
          style={{
            opacity: currentIndex === index ? 0.5 : 0,
            backgroundImage: `url(${image})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
      ))}
    </div>
  );
}

export default function LandingPage() {
  // Fetch jobs for marketplace preview (using default shared fetcher)
  const { data: jobsData, isLoading: jobsLoading, isError: jobsError } = useQuery<{ jobs: any[] }>({
    queryKey: ['/api/jobs'],
  });

  // Fetch industries (using default shared fetcher)
  const { data: industries, isLoading: industriesLoading, isError: industriesError } = useQuery<any[]>({
    queryKey: ['/api/industries'],
  });

  const jobs = jobsData?.jobs || [];

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation */}
      <TopNavbar />
      
      {/* 1. HERO SECTION */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background images at 50% opacity with slideshow */}
        <HeroBackground />
        
        {/* Dark overlay for text readability */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#6366f1]/70 via-[#8b5cf6]/70 to-[#6366f1]/70" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
              Join the Elite Network of<br />Innovation Validators
            </h1>
            <p className="text-xl md:text-2xl text-white/90 mb-12 max-w-3xl mx-auto">
              Review breakthrough innovations. Get paid $45-120/hr. Work remotely on your schedule.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="relative inline-block"
              >
                <Link href="/experts/opportunities">
                  <Button 
                    size="lg" 
                    className="relative bg-white text-[#6366f1] hover:bg-gradient-to-r hover:from-indigo-500 hover:to-purple-600 hover:text-white shadow-2xl text-lg px-8 py-6 h-auto border-white overflow-hidden group transition-all duration-300"
                    data-testid="button-browse-opportunities"
                  >
                    <span 
                      className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse-glow" 
                      style={{
                        boxShadow: '0 0 20px 5px rgba(99, 102, 241, 0.6), 0 0 40px 10px rgba(139, 92, 246, 0.4)'
                      }} 
                    />
                    <span className="relative z-10 flex items-center">
                      Browse Expert Opportunities
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </span>
                  </Button>
                </Link>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="relative inline-block"
              >
                <Link href="/register">
                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="relative bg-white/10 backdrop-blur-lg border-white/30 text-white hover:bg-gradient-to-r hover:from-emerald-500 hover:to-cyan-600 hover:backdrop-blur-xl text-lg px-8 py-6 h-auto overflow-hidden group transition-all duration-300"
                    data-testid="button-register-expert"
                  >
                    <span 
                      className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse-glow" 
                      style={{
                        boxShadow: '0 0 20px 5px rgba(16, 185, 129, 0.6), 0 0 40px 10px rgba(6, 182, 212, 0.4)'
                      }} 
                    />
                    <span className="relative z-10 flex items-center">
                      Apply as Expert
                    </span>
                  </Button>
                </Link>
              </motion.div>
            </div>

            <p className="text-white/80 text-sm md:text-base">
              Join experts from MIT, Stanford, NASA, Google Research in validating breakthrough innovations
            </p>
          </motion.div>

          {/* Scroll indicator */}
          <motion.div
            className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
            animate={{ y: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 2 }}
          >
            <ChevronDown className="h-8 w-8 text-white/60" />
          </motion.div>
        </div>
      </section>

      {/* 2. STATS BAR */}
      <section className="bg-gradient-to-r from-slate-900 to-slate-800 py-12 border-y border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center justify-center mb-2">
                <TrendingUp className="h-6 w-6 text-[#10b981] mr-2" />
                <div className="text-4xl font-bold text-white">
                  <AnimatedCounter value={500} suffix="+" />
                </div>
              </div>
              <div className="text-slate-400">Expert Applications</div>
            </motion.div>

            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center justify-center mb-2">
                <Network className="h-6 w-6 text-[#06b6d4] mr-2" />
                <div className="text-4xl font-bold text-white">
                  <AnimatedCounter value={20} />
                </div>
              </div>
              <div className="text-slate-400">Industry Specializations</div>
            </motion.div>

            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center justify-center mb-2">
                <DollarSign className="h-6 w-6 text-[#10b981] mr-2" />
                <div className="text-4xl font-bold text-white">
                  $<AnimatedCounter value={80} />-<AnimatedCounter value={140} />/hr
                </div>
              </div>
              <div className="text-slate-400">Expert Rates</div>
            </motion.div>

            <motion.div
              className="text-center"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
            >
              <div className="flex items-center justify-center mb-2">
                <Clock className="h-6 w-6 text-[#06b6d4] mr-2" />
                <div className="text-4xl font-bold text-white">
                  <AnimatedCounter value={48} />hr
                </div>
              </div>
              <div className="text-slate-400">Average Response Time</div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. HOW IT WORKS */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">How It Works for Experts</h2>
            <p className="text-xl text-muted-foreground">A simple, transparent process to start earning</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <Card className="text-center h-full hover-elevate" data-testid="card-how-it-works-1">
                <CardHeader>
                  <div className="group mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] flex items-center justify-center cursor-pointer">
                    <Lightbulb className="h-8 w-8 text-white transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.9)]" />
                  </div>
                  <CardTitle className="text-2xl">Browse Opportunities</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Explore innovation validation projects across 20+ industries. Find opportunities that match your expertise and interests.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <Card className="text-center h-full hover-elevate" data-testid="card-how-it-works-2">
                <CardHeader>
                  <div className="group mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r from-[#06b6d4] to-[#10b981] flex items-center justify-center cursor-pointer">
                    <Network className="h-8 w-8 text-white transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.9)]" />
                  </div>
                  <CardTitle className="text-2xl">Apply in Minutes</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Simple application process. Share your background and domain expertise. Get approved within 48 hours.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
            >
              <Card className="text-center h-full hover-elevate" data-testid="card-how-it-works-3">
                <CardHeader>
                  <div className="group mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r from-[#10b981] to-[#8b5cf6] flex items-center justify-center cursor-pointer">
                    <Shield className="h-8 w-8 text-white transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.9)]" />
                  </div>
                  <CardTitle className="text-2xl">Review Innovations</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Validate technical feasibility and assess IP protectability. Work remotely on your own schedule.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.4 }}
            >
              <Card className="text-center h-full hover-elevate" data-testid="card-how-it-works-4">
                <CardHeader>
                  <div className="group mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#06b6d4] flex items-center justify-center cursor-pointer">
                    <DollarSign className="h-8 w-8 text-white transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.9)]" />
                  </div>
                  <CardTitle className="text-2xl">Get Paid</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Earn $45-120/hr for your expertise. Fast, reliable payments. Build a consistent income stream.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. EXPERT MARKETPLACE PREVIEW */}
      <section className="py-20 bg-gradient-to-b from-slate-50 to-background dark:from-slate-900/50 dark:to-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Featured Expert Opportunities</h2>
            <p className="text-xl text-muted-foreground">Join hundreds of experts working on cutting-edge innovations</p>
          </motion.div>

          {jobsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {Array.from({ length: 6 }).map((_, index) => (
                <Card key={index} className="h-full animate-pulse" data-testid={`skeleton-job-${index}`}>
                  <CardHeader>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="h-6 w-24 bg-muted rounded" />
                      <div className="h-6 w-16 bg-muted rounded" />
                    </div>
                    <div className="h-7 bg-muted rounded w-3/4" />
                  </CardHeader>
                  <CardContent>
                    <div className="h-8 bg-muted rounded w-32 mb-3" />
                    <div className="space-y-2">
                      <div className="h-4 bg-muted rounded w-full" />
                      <div className="h-4 bg-muted rounded w-5/6" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : jobsError ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Unable to load opportunities. Please try again later.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
              {jobs?.slice(0, 6).map((job: any, index: number) => (
              <motion.div
                key={job.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Link href={`/experts/job/${job.id}`}>
                  <Card className="h-full bg-white/10 backdrop-blur-lg border-white/20 hover-elevate" data-testid={`card-job-${job.id}`}>
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <Badge className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white border-0" data-testid={`badge-industry-${job.id}`}>
                          {job.industry}
                        </Badge>
                        <Badge variant="outline" className="text-xs" data-testid={`badge-applicants-${job.id}`}>
                          <Users className="h-3 w-3 mr-1" />
                          {job.applicantCount || 0}
                        </Badge>
                      </div>
                      <CardTitle className="text-xl line-clamp-2">
                        {job.title?.replace(/^Subject Matter Expert - /i, '') || job.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold bg-gradient-to-r from-[#10b981] to-[#06b6d4] bg-clip-text text-transparent mb-3" data-testid={`text-pay-${job.id}`}>
                        ${job.payMin}-${Math.min(job.payMax, 250)}/hr
                      </div>
                      <CardDescription className="line-clamp-3">
                        {getExpertiseDescription(job)}
                      </CardDescription>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
              ))}
            </div>
          )}

          <div className="text-center">
            <Link href="/experts/opportunities">
              <Button size="lg" className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white border-0" data-testid="button-explore-opportunities">
                Explore All Opportunities
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. INDUSTRIES SECTION */}
      <section className="py-20 bg-gradient-to-r from-slate-900 to-slate-800">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-4xl md:text-5xl font-bold text-white mb-4">Expertise Across Every Domain</h2>
            <p className="text-xl text-slate-300">Connect with specialists in your field</p>
          </motion.div>

          {industriesLoading ? (
            <div className="flex flex-wrap gap-3 justify-center">
              {Array.from({ length: 20 }).map((_, index) => (
                <div key={index} className="h-10 w-32 bg-white/10 rounded animate-pulse" data-testid={`skeleton-industry-${index}`} />
              ))}
            </div>
          ) : industriesError ? (
            <div className="text-center py-12">
              <p className="text-slate-300">Unable to load industries. Please try again later.</p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3 justify-center">
              {industries?.map((industry: any, index: number) => (
              <motion.div
                key={industry.id}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.05 }}
              >
                <Link href={`/experts/opportunities?industry=${industry.slug}`}>
                  <Badge 
                    className="px-4 py-2 text-base bg-white/10 backdrop-blur-lg border-white/20 text-white hover-elevate cursor-pointer"
                    data-testid={`badge-industry-filter-${industry.slug}`}
                  >
                    {industry.name}
                  </Badge>
                </Link>
              </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 6. TESTIMONIALS */}
      <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Real Results</h2>
            <p className="text-xl text-muted-foreground">Hear from experts who are making an impact</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="h-full border-2 border-gradient-to-r from-[#6366f1]/20 to-[#8b5cf6]/20 hover-elevate" data-testid={`card-testimonial-${index}`}>
                  <CardHeader>
                    <div className="flex items-center gap-4 mb-4">
                      <img 
                        src={`https://ui-avatars.com/api/?name=${testimonial.avatar}&background=6366f1&color=fff&size=64`}
                        alt={testimonial.name}
                        className="h-16 w-16 rounded-full"
                      />
                      <div>
                        <div className="font-semibold text-lg">{testimonial.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {testimonial.role} | {testimonial.org}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      {Array.from({ length: testimonial.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-[#F59E0B] text-[#F59E0B]" />
                      ))}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground italic">"{testimonial.quote}"</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. WHY JOIN AS AN EXPERT */}
      <section className="py-20 bg-gradient-to-b from-slate-50 to-background dark:from-slate-900/50 dark:to-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Why Join as an Expert?</h2>
            <p className="text-xl text-muted-foreground">Competitive pay, flexible work, cutting-edge innovations</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <Card className="text-center h-full hover-elevate" data-testid="card-expert-benefit-1">
                <CardHeader>
                  <div className="group mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r from-[#10b981] to-[#06b6d4] flex items-center justify-center cursor-pointer">
                    <DollarSign className="h-8 w-8 text-white transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.9)]" />
                  </div>
                  <CardTitle className="text-2xl">Premium Compensation</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Earn $45-120/hr based on complexity and expertise. Build a consistent income stream with fast, reliable payments.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <Card className="text-center h-full hover-elevate" data-testid="card-expert-benefit-2">
                <CardHeader>
                  <div className="group mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] flex items-center justify-center cursor-pointer">
                    <Clock className="h-8 w-8 text-white transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.9)]" />
                  </div>
                  <CardTitle className="text-2xl">Work on Your Schedule</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    100% remote work with flexible hours. Choose projects that fit your availability and interests.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
            >
              <Card className="text-center h-full hover-elevate" data-testid="card-expert-benefit-3">
                <CardHeader>
                  <div className="group mx-auto mb-4 h-16 w-16 rounded-full bg-gradient-to-r from-[#06b6d4] to-[#10b981] flex items-center justify-center cursor-pointer">
                    <Lightbulb className="h-8 w-8 text-white transition-all duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_15px_rgba(255,255,255,0.9)]" />
                  </div>
                  <CardTitle className="text-2xl">Breakthrough Innovations</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    Work with cutting-edge technology across 20+ industries. Stay at the forefront of innovation in your field.
                  </CardDescription>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          <div className="text-center">
            <Link href="/experts/opportunities">
              <Button size="lg" className="bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white border-0 text-lg px-8" data-testid="button-view-opportunities">
                View All Opportunities
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 8. SECURITY & TRUST - HIDDEN FOR NOW */}
      {/* <section className="py-20 bg-background">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4">Enterprise-Grade Security & Compliance</h2>
            <p className="text-xl text-muted-foreground">Your intellectual property is protected at every step</p>
          </motion.div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
            {[
              { icon: Shield, label: "USPTO Compliant" },
              { icon: Check, label: "SOC 2 Certified" },
              { icon: Check, label: "GDPR Compliant" },
              { icon: Lock, label: "256-bit Encryption" },
              { icon: Database, label: "Daily Backups" }
            ].map((item, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="mx-auto mb-3 h-16 w-16 rounded-full bg-gradient-to-r from-[#10b981] to-[#06b6d4] flex items-center justify-center">
                  <item.icon className="h-8 w-8 text-white" />
                </div>
                <div className="text-sm font-medium">{item.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section> */}

      {/* 9. FINAL CTA */}
      <section className="py-20 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6]">
        <div className="max-w-5xl mx-auto px-4 md:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Ready to Start Earning?
            </h2>
            <p className="text-xl text-white/90 mb-12">
              Join 500+ experts validating breakthrough innovations and building consistent income streams
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="relative inline-block"
              >
                <Link href="/experts/opportunities">
                  <Button 
                    size="lg" 
                    className="relative bg-white text-[#6366f1] hover:bg-gradient-to-r hover:from-indigo-500 hover:to-purple-600 hover:text-white shadow-2xl text-lg px-8 py-6 h-auto border-white overflow-hidden group transition-all duration-300"
                    data-testid="button-browse-opportunities-cta"
                  >
                    <span 
                      className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse-glow" 
                      style={{
                        boxShadow: '0 0 20px 5px rgba(99, 102, 241, 0.6), 0 0 40px 10px rgba(139, 92, 246, 0.4)'
                      }} 
                    />
                    <span className="relative z-10 flex items-center">
                      Browse Expert Opportunities
                      <ArrowRight className="ml-2 h-5 w-5" />
                    </span>
                  </Button>
                </Link>
              </motion.div>

              <motion.div
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="relative inline-block"
              >
                <Link href="/register">
                  <Button 
                    size="lg" 
                    variant="outline" 
                    className="relative bg-white/10 backdrop-blur-lg border-white/30 text-white hover:bg-gradient-to-r hover:from-emerald-500 hover:to-cyan-600 hover:backdrop-blur-xl text-lg px-8 py-6 h-auto overflow-hidden group transition-all duration-300"
                    data-testid="button-apply-expert-cta"
                  >
                    <span 
                      className="absolute inset-0 rounded-md opacity-0 group-hover:opacity-100 transition-opacity duration-300 animate-pulse-glow" 
                      style={{
                        boxShadow: '0 0 20px 5px rgba(16, 185, 129, 0.6), 0 0 40px 10px rgba(6, 182, 212, 0.4)'
                      }} 
                    />
                    <span className="relative z-10 flex items-center">
                      Apply as Expert
                    </span>
                  </Button>
                </Link>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 10. FOOTER */}
      <footer className="bg-slate-900 text-slate-300 py-16 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
            {/* Column 1: Logo & Company */}
            <div>
              <div className="text-2xl font-bold bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] bg-clip-text text-transparent mb-4">
                PatentHunt.AI
              </div>
              <p className="text-sm text-slate-400">
                Powered by AI Venture Holdings LLC
              </p>
            </div>

            {/* Column 2: Product */}
            <div>
              <h3 className="font-semibold text-white mb-4">Product</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="/experts/opportunities" className="hover:text-white transition-colors" data-testid="link-footer-opportunities">Opportunities</Link></li>
                <li><Link href="/generate" className="hover:text-white transition-colors" data-testid="link-footer-generate">Generate</Link></li>
                <li><Link href="/dashboard" className="hover:text-white transition-colors" data-testid="link-footer-dashboard">Dashboard</Link></li>
                <li><a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a></li>
              </ul>
            </div>

            {/* Column 3: Company */}
            <div>
              <h3 className="font-semibold text-white mb-4">Company</h3>
              <ul className="space-y-2 text-sm">
                <li><Link href="/" className="hover:text-white transition-colors" data-testid="link-footer-about">About</Link></li>
                <li><a href="#blog" className="hover:text-white transition-colors">Blog</a></li>
                <li><a href="#careers" className="hover:text-white transition-colors">Careers</a></li>
                <li><a href="#contact" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>

            {/* Column 4: Legal */}
            <div>
              <h3 className="font-semibold text-white mb-4">Legal</h3>
              <ul className="space-y-2 text-sm">
                <li><a href="#privacy" className="hover:text-white transition-colors">Privacy</a></li>
                <li><a href="#terms" className="hover:text-white transition-colors">Terms</a></li>
                <li><a href="#patent-policy" className="hover:text-white transition-colors">Patent Policy</a></li>
              </ul>
            </div>
          </div>

          {/* Bottom bar */}
          <div className="border-t border-white/10 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="text-sm text-slate-400">
              © {new Date().getFullYear()} AI Venture Holdings LLC. All rights reserved.
            </div>
            <div className="flex gap-4">
              <a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" data-testid="link-social-linkedin">
                <Linkedin className="h-5 w-5" />
              </a>
              <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" data-testid="link-social-twitter">
                <Twitter className="h-5 w-5" />
              </a>
              <a href="https://github.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors" data-testid="link-social-github">
                <Github className="h-5 w-5" />
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
