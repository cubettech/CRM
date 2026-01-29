import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { Users, TrendingUp, Target, BarChart3, Zap, Shield } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
                <Target className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="font-semibold text-lg">Cubet CRM</span>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Button asChild data-testid="button-login">
                <a href="/api/login">Sign In</a>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      <main className="pt-16">
        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-8">
                <div className="space-y-4">
                  <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight">
                    Turn Leads into
                    <span className="block text-primary">Lasting Relationships</span>
                  </h1>
                  <p className="text-lg text-muted-foreground max-w-xl">
                    A unified pipeline to manage your entire sales lifecycle. Track contacts, 
                    nurture leads, close prospects, and grow revenue—all in one place.
                  </p>
                </div>
                
                <div className="flex flex-wrap gap-4">
                  <Button size="lg" asChild data-testid="button-get-started">
                    <a href="/api/login">Get Started Free</a>
                  </Button>
                  <Button size="lg" variant="outline" data-testid="button-learn-more">
                    Learn More
                  </Button>
                </div>
                
                <div className="flex flex-wrap items-center gap-6 pt-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-primary" />
                    <span>Enterprise-grade security</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-4 h-4 text-primary" />
                    <span>No credit card required</span>
                  </div>
                </div>
              </div>
              
              <div className="relative">
                <div className="aspect-square max-w-lg mx-auto relative">
                  <div className="absolute inset-0 bg-gradient-to-tr from-primary/20 via-primary/5 to-transparent rounded-3xl" />
                  <div className="absolute inset-4 bg-card rounded-2xl border border-card-border shadow-xl overflow-hidden">
                    <div className="p-4 border-b border-border bg-muted/30">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-red-400" />
                        <div className="w-3 h-3 rounded-full bg-yellow-400" />
                        <div className="w-3 h-3 rounded-full bg-green-400" />
                      </div>
                    </div>
                    <div className="p-4 space-y-3">
                      <div className="flex gap-2">
                        {["Leads", "Prospects", "Won"].map((stage, i) => (
                          <div key={stage} className="flex-1 p-2 rounded-md bg-muted/50 text-center text-xs font-medium">
                            {stage}
                            <div className="mt-1 text-lg font-bold text-primary">{[12, 8, 24][i]}</div>
                          </div>
                        ))}
                      </div>
                      <div className="space-y-2">
                        {[
                          { name: "Acme Corp", value: "$45,000", stage: "Proposal" },
                          { name: "TechStart Inc", value: "$28,000", stage: "Negotiation" },
                          { name: "GlobalTech", value: "$92,000", stage: "Won" },
                        ].map((deal) => (
                          <div key={deal.name} className="p-3 rounded-md bg-card border border-border flex items-center justify-between">
                            <div>
                              <div className="font-medium text-sm">{deal.name}</div>
                              <div className="text-xs text-muted-foreground">{deal.stage}</div>
                            </div>
                            <div className="font-semibold text-sm text-primary">{deal.value}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                Everything You Need to Close More Deals
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Streamline your sales process with powerful features designed for modern teams.
              </p>
            </div>
            
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: Users,
                  title: "Unified Contact Management",
                  description: "Keep all your contacts, leads, and prospects organized in one place with rich profiles and activity history."
                },
                {
                  icon: TrendingUp,
                  title: "Visual Pipeline Board",
                  description: "Track every opportunity through your sales stages with an intuitive drag-and-drop interface."
                },
                {
                  icon: BarChart3,
                  title: "Powerful Analytics",
                  description: "Get insights into conversion rates, deal velocity, and team performance with real-time dashboards."
                },
                {
                  icon: Target,
                  title: "Lead Scoring & Qualification",
                  description: "Automatically prioritize your best opportunities with smart lead scoring and qualification rules."
                },
                {
                  icon: Shield,
                  title: "Role-Based Access",
                  description: "Secure your data with granular permissions for Sales, Presales, Managers, and Admins."
                },
                {
                  icon: Zap,
                  title: "Activity Tracking",
                  description: "Never miss a follow-up with built-in task management and activity reminders."
                }
              ].map((feature) => (
                <Card key={feature.title} className="group hover-elevate">
                  <CardContent className="p-6">
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                      <feature.icon className="w-6 h-6 text-primary" />
                    </div>
                    <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                    <p className="text-muted-foreground text-sm">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-3xl sm:text-4xl font-bold mb-4">
              Ready to Transform Your Sales?
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              Join thousands of teams using Cubet CRM to close more deals.
            </p>
            <Button size="lg" asChild data-testid="button-cta-signup">
              <a href="/api/login">Start Free Today</a>
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 px-4">
        <div className="max-w-7xl mx-auto text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} Cubet CRM. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
