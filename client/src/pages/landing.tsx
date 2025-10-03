import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  LayoutGrid, 
  Check, 
  Zap, 
  ShoppingCart, 
  Brain, 
  Link as LinkIcon, 
  Code, 
  Wallet,
  TrendingUp,
  Users,
  Shield,
  Sparkles,
  ChevronRight,
  MessageSquare,
  Instagram,
  Twitter
} from "lucide-react";

export default function LandingPage() {
  // Scroll to demo section
  const scrollToDemo = () => {
    const demoSection = document.getElementById('demo-section');
    if (demoSection) {
      demoSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Dummy wall posts for demo
  const demoPosts = [
    {
      id: 1,
      author: "@sarahm",
      content: "Just got my order! Quality is incredible 🔥",
      source: "twitter",
      avatar: "S"
    },
    {
      id: 2,
      author: "@mike_dev",
      content: "This template saved me 20+ hours of work. Totally worth it!",
      source: "instagram",
      avatar: "M"
    },
    {
      id: 3,
      author: "@cryptowhale",
      content: "Connected wallet 0x7a9...3f2 ✅",
      source: "wallet",
      avatar: "C"
    },
    {
      id: 4,
      author: "@designguru",
      content: "Love the attention to detail. 10/10 would recommend!",
      source: "review",
      avatar: "D"
    },
    {
      id: 5,
      author: "@startupfounder",
      content: "We hit 1000 users today thanks to this! 🚀",
      source: "twitter",
      avatar: "S"
    },
    {
      id: 6,
      author: "@nftcollector",
      content: "Minted #247. This community is fire! 🎨",
      source: "testimonial",
      avatar: "N"
    }
  ];

  const getSourceIcon = (source: string) => {
    switch (source) {
      case "twitter": return <Twitter className="w-3 h-3" />;
      case "instagram": return <Instagram className="w-3 h-3" />;
      case "wallet": return <Wallet className="w-3 h-3" />;
      default: return <MessageSquare className="w-3 h-3" />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <header className="border-b border-border backdrop-blur-sm bg-background/95 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <LayoutGrid className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                ProofWall
              </span>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/login">
                <Button variant="ghost" data-testid="button-nav-login">Sign In</Button>
              </Link>
              <Link href="/login">
                <Button className="bg-gradient-to-r from-blue-500 to-purple-600" data-testid="button-nav-signup">
                  Get Started Free
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-background"></div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="text-center max-w-4xl mx-auto">
            <Badge className="mb-6 bg-blue-500/10 text-blue-600 border-blue-500/20" data-testid="badge-hero">
              <Sparkles className="w-3 h-3 mr-1" />
              No Credit Card Required
            </Badge>
            <h1 className="text-5xl lg:text-7xl font-bold mb-6 bg-gradient-to-r from-blue-500 via-purple-500 to-blue-500 bg-clip-text text-transparent" data-testid="text-hero-headline">
              Show Off the Hype. Build Trust Instantly.
            </h1>
            <p className="text-xl lg:text-2xl text-muted-foreground mb-8 leading-relaxed" data-testid="text-hero-subheadline">
              Turn your customers, fans, and community into a live wall of social proof.<br />
              Embed it on Shopify, Webflow, or anywhere — no code needed.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link href="/login">
                <Button size="lg" className="text-lg px-8 py-6 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700" data-testid="button-hero-cta">
                  <Zap className="w-5 h-5 mr-2" />
                  Create Your Free Wall
                </Button>
              </Link>
              <Button size="lg" variant="outline" className="text-lg px-8 py-6" onClick={scrollToDemo} data-testid="button-hero-demo">
                See Live Demo
                <ChevronRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
            <p className="text-sm text-muted-foreground mt-4">No credit card required</p>
          </div>
        </div>
      </section>

      {/* Live Demo Section */}
      <section id="demo-section" className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">See It In Action</h2>
            <p className="text-xl text-muted-foreground">
              This is what your visitors will see — and they'll want to join in.
            </p>
          </div>
          <div className="max-w-5xl mx-auto">
            <Card className="overflow-hidden border-2 border-primary/20 shadow-2xl" data-testid="card-demo-wall">
              <CardContent className="p-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {demoPosts.map((post) => (
                    <div key={post.id} className="bg-background rounded-lg p-4 space-y-3 hover:shadow-lg transition-all" data-testid={`demo-post-${post.id}`}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                          {post.avatar}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{post.author}</p>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            {getSourceIcon(post.source)}
                            <span>{post.source}</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm leading-relaxed">{post.content}</p>
                    </div>
                  ))}
                </div>
                <div className="text-center mt-6">
                  <p className="text-xs text-muted-foreground">
                    Powered by <span className="text-primary font-semibold">ProofWall</span>
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-xl text-muted-foreground">Get your ProofWall live in minutes</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {[
              { step: "1", icon: LayoutGrid, title: "Create Your Wall", desc: "Sign up and create your wall in 30 seconds — no dev needed" },
              { step: "2", icon: MessageSquare, title: "Add Posts", desc: "Add posts manually or via social links" },
              { step: "3", icon: Code, title: "Get Embed Code", desc: "Copy and paste your embed into Shopify, Webflow, or any site" },
              { step: "4", icon: TrendingUp, title: "Watch It Grow", desc: "Watch your ProofWall grow as people interact" }
            ].map((item, i) => (
              <Card key={i} className="relative overflow-hidden hover:shadow-lg transition-all" data-testid={`step-${item.step}`}>
                <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-blue-500/20 to-purple-600/20 rounded-bl-full"></div>
                <CardContent className="p-6">
                  <div className="mb-4">
                    <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl">
                      {item.step}
                    </div>
                  </div>
                  <item.icon className="w-8 h-8 text-primary mb-3" />
                  <h3 className="text-xl font-semibold mb-2">{item.title}</h3>
                  <p className="text-muted-foreground">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Why It Works */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Why ProofWall Converts</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 max-w-5xl mx-auto">
            {[
              { icon: Zap, text: "Turns FOMO into action" },
              { icon: Shield, text: "Increases trust + credibility" },
              { icon: TrendingUp, text: "Makes your product feel alive" },
              { icon: Check, text: "Works with ANY site, any niche" }
            ].map((item, i) => (
              <div key={i} className="flex items-start gap-3 p-4" data-testid={`benefit-${i}`}>
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-600/20 flex items-center justify-center flex-shrink-0">
                  <item.icon className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-lg">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Perfect For Any Business</h2>
            <p className="text-xl text-muted-foreground">Join thousands of brands using ProofWall</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              { icon: ShoppingCart, title: "Shopify Stores", desc: "Look who bought recently…" },
              { icon: Brain, title: "Creators", desc: "Recent signups & community shoutouts" },
              { icon: LinkIcon, title: "Webflow Portfolios", desc: "Who's using my template" },
              { icon: Code, title: "SaaS / Waitlists", desc: "Verified early access users" },
              { icon: Wallet, title: "NFT/Crypto Projects", desc: "Live wallet + community proof" },
              { icon: Users, title: "Communities", desc: "Member testimonials & activity" }
            ].map((useCase, i) => (
              <Card key={i} className="hover:shadow-lg transition-all" data-testid={`use-case-${i}`}>
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-600/20 flex items-center justify-center mb-4">
                    <useCase.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold mb-2">{useCase.title}</h3>
                  <p className="text-muted-foreground">{useCase.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Simple, Transparent Pricing</h2>
            <p className="text-xl text-muted-foreground">Start free, upgrade anytime</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {/* Free Plan */}
            <Card className="relative overflow-hidden" data-testid="card-plan-free">
              <CardContent className="p-8">
                <h3 className="text-2xl font-bold mb-2">Free</h3>
                <div className="text-4xl font-bold mb-6">
                  $0<span className="text-lg font-normal text-muted-foreground">/mo</span>
                </div>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span>1 wall</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span>Up to 5 posts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span>Default layout</span>
                  </li>
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <span>ProofWall branding</span>
                  </li>
                </ul>
                <Link href="/login" className="w-full">
                  <Button variant="outline" className="w-full" data-testid="button-plan-free">
                    Start Free
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Creator Plan */}
            <Card className="relative overflow-hidden border-2 border-primary shadow-xl" data-testid="card-plan-creator">
              <div className="absolute top-0 right-0">
                <Badge className="m-4 bg-gradient-to-r from-blue-500 to-purple-600">Popular</Badge>
              </div>
              <CardContent className="p-8">
                <h3 className="text-2xl font-bold mb-2">Creator</h3>
                <div className="text-4xl font-bold mb-6">
                  $9<span className="text-lg font-normal text-muted-foreground">/mo</span>
                </div>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="font-medium">Unlimited walls</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span>Up to 100 posts per wall</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span>All layout options</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="font-medium">No branding</span>
                  </li>
                </ul>
                <Link href="/login" className="w-full">
                  <Button className="w-full bg-gradient-to-r from-blue-500 to-purple-600" data-testid="button-plan-creator">
                    Get Creator
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Pro Plan */}
            <Card className="relative overflow-hidden" data-testid="card-plan-pro">
              <CardContent className="p-8">
                <h3 className="text-2xl font-bold mb-2">Pro</h3>
                <div className="text-4xl font-bold mb-6">
                  $29<span className="text-lg font-normal text-muted-foreground">/mo</span>
                </div>
                <ul className="space-y-3 mb-8">
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span>Everything in Creator</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="font-medium">Unlimited posts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="font-medium">Analytics dashboard</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-5 h-5 text-green-500" />
                    <span className="font-medium">Custom domain</span>
                  </li>
                </ul>
                <Link href="/login" className="w-full">
                  <Button variant="outline" className="w-full" data-testid="button-plan-pro">
                    Get Pro
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Loved by Creators & Brands</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            <Card data-testid="testimonial-1">
              <CardContent className="p-6">
                <p className="text-lg mb-4 italic">
                  "My conversion rate went up 17% the day we added ProofWall. The social proof is undeniable."
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                    M
                  </div>
                  <div>
                    <p className="font-semibold">Mike Johnson</p>
                    <p className="text-sm text-muted-foreground">Creator of Webflow Template</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card data-testid="testimonial-2">
              <CardContent className="p-6">
                <p className="text-lg mb-4 italic">
                  "We launched our NFT mint with ProofWall and it went viral. Best $9/month we spend."
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                    D
                  </div>
                  <div>
                    <p className="font-semibold">@Metaduck</p>
                    <p className="text-sm text-muted-foreground">NFT Project Founder</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="py-20 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-6">
            {[
              {
                q: "Can I use it on any website?",
                a: "Yes! ProofWall works on Shopify, Webflow, WordPress, or any HTML site. Just paste the embed code."
              },
              {
                q: "What happens on the free plan?",
                a: "You get 1 wall with up to 5 posts and default branding. Perfect to try it out!"
              },
              {
                q: "What's customizable?",
                a: "With the Creator plan ($9/mo), you can change layouts (grid, masonry, list), customize colors, adjust styles, and remove ProofWall branding."
              },
              {
                q: "How do I add posts?",
                a: "You can manually add posts with custom content, or on the Pro plan, auto-import from social media tags."
              }
            ].map((faq, i) => (
              <Card key={i} data-testid={`faq-${i}`}>
                <CardContent className="p-6">
                  <h3 className="text-lg font-semibold mb-2">{faq.q}</h3>
                  <p className="text-muted-foreground">{faq.a}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-32 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 via-purple-500/20 to-background"></div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
          <h2 className="text-4xl lg:text-5xl font-bold mb-6">
            Ready to Show Off Your Community?
          </h2>
          <p className="text-xl text-muted-foreground mb-8">
            Create your wall in 30 seconds. Embed it anywhere.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/login">
              <Button size="lg" className="text-lg px-8 py-6 bg-gradient-to-r from-blue-500 to-purple-600" data-testid="button-final-cta">
                <Zap className="w-5 h-5 mr-2" />
                Get Started Free
              </Button>
            </Link>
            <Button size="lg" variant="outline" className="text-lg px-8 py-6" onClick={scrollToDemo} data-testid="button-final-demo">
              See Demo
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 bg-muted/30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                <LayoutGrid className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
                ProofWall
              </span>
            </div>
            <div className="flex gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">About</a>
              <a href="#" className="hover:text-foreground transition-colors">Contact</a>
              <a href="#" className="hover:text-foreground transition-colors">Terms</a>
              <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
              <Link href="/login" className="hover:text-foreground transition-colors">Login</Link>
            </div>
          </div>
          <div className="text-center mt-8 text-sm text-muted-foreground">
            © 2024 ProofWall. Turn customers into social proof.
          </div>
        </div>
      </footer>
    </div>
  );
}
