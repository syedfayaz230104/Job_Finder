import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/Navigation";
import { JobPostModal } from "@/components/JobPostModal";
import { WalletConnection } from "@/components/WalletConnection";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { 
  Briefcase, 
  Heart, 
  MessageCircle, 
  Share2, 
  Plus,
  Search,
  Bot,
  Wallet,
  TrendingUp,
  Users,
  RefreshCw
} from "lucide-react";
import { type Job, type Post, type Transaction } from "@shared/schema";

export default function Home() {
  const { user } = useAuth();
  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");

  const { data: jobs = [], isLoading: jobsLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs"],
  });

  const { data: posts = [], isLoading: postsLoading } = useQuery<Post[]>({
    queryKey: ["/api/posts"],
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<Transaction[]>({
    queryKey: ["/api/transactions"],
  });

  const { data: recommendations = [], isLoading: recommendationsLoading } = useQuery<Job[]>({
    queryKey: ["/api/jobs/recommendations", user?.id],
    enabled: !!user?.id,
  });

  const formatTimeAgo = (date: string) => {
    const now = new Date();
    const past = new Date(date);
    const diffInHours = Math.floor((now.getTime() - past.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return "Just now";
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  const filteredContent = () => {
    const allContent = [
      ...jobs.map(job => ({ ...job, type: 'job' })),
      ...posts.map(post => ({ ...post, type: 'post' }))
    ].sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());

    switch (activeFilter) {
      case "jobs":
        return allContent.filter(item => item.type === 'job');
      case "posts":
        return allContent.filter(item => item.type === 'post');
      default:
        return allContent;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          
          {/* Left Sidebar - Profile & Quick Actions */}
          <div className="lg:col-span-1 space-y-6">
            {/* Profile Card */}
            <Card>
              <CardContent className="p-6 text-center">
                <Avatar className="w-20 h-20 mx-auto mb-4">
                  <AvatarImage src={user?.profileImageUrl} alt={user?.firstName} />
                  <AvatarFallback>
                    {user?.firstName?.[0]}{user?.lastName?.[0]}
                  </AvatarFallback>
                </Avatar>
                <h3 className="font-semibold text-foreground">
                  {user?.firstName} {user?.lastName}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">{user?.title || "Professional"}</p>
                <WalletConnection />
                <Button className="w-full mt-4" variant="outline">
                  View Profile
                </Button>
              </CardContent>
            </Card>

            {/* AI Skills Card */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">AI-Extracted Skills</CardTitle>
                  <Button size="sm" variant="ghost">
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {user?.skills?.slice(0, 5).map((skill, index) => (
                  <div key={index} className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      <span className="text-sm">{skill}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {95 - index * 5}%
                    </span>
                  </div>
                ))}
                <Button variant="link" className="w-full p-0 h-auto text-primary">
                  Update Skills with AI
                </Button>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  className="w-full justify-start" 
                  variant="ghost"
                  onClick={() => setIsJobModalOpen(true)}
                >
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center mr-3">
                    <Plus className="w-4 h-4 text-primary" />
                  </div>
                  Post a Job
                </Button>
                <Button className="w-full justify-start" variant="ghost">
                  <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                    <Search className="w-4 h-4 text-green-600" />
                  </div>
                  Find Jobs
                </Button>
                <Button className="w-full justify-start" variant="ghost">
                  <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center mr-3">
                    <Wallet className="w-4 h-4 text-purple-600" />
                  </div>
                  Connect Wallet
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Main Feed Area */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Post Creation Box */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center space-x-4 mb-4">
                  <Avatar>
                    <AvatarImage src={user?.profileImageUrl} alt={user?.firstName} />
                    <AvatarFallback>
                      {user?.firstName?.[0]}{user?.lastName?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <Button 
                    variant="outline" 
                    className="flex-1 justify-start text-muted-foreground"
                  >
                    Share your professional updates...
                  </Button>
                </div>
                <Separator className="mb-4" />
                <div className="flex justify-between">
                  <div className="flex space-x-6">
                    <Button variant="ghost" size="sm">
                      <Bot className="w-4 h-4 mr-2" />
                      Photo
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="sm"
                      onClick={() => setIsJobModalOpen(true)}
                    >
                      <Briefcase className="w-4 h-4 mr-2" />
                      Job
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Filter Bar */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <h3 className="font-semibold">Feed</h3>
                    <div className="flex space-x-2">
                      {["all", "jobs", "posts"].map((filter) => (
                        <Button
                          key={filter}
                          variant={activeFilter === filter ? "default" : "ghost"}
                          size="sm"
                          onClick={() => setActiveFilter(filter)}
                          className="capitalize"
                        >
                          {filter}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Feed Content */}
            {filteredContent().map((item: any) => (
              <Card key={item.id}>
                <CardContent className="p-6">
                  {item.type === 'job' ? (
                    // Job Listing
                    <>
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-start space-x-4">
                          <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                            <Briefcase className="w-6 h-6 text-gray-600" />
                          </div>
                          <div>
                            <h3 className="font-semibold hover:text-primary cursor-pointer">
                              {item.title}
                            </h3>
                            <p className="text-sm text-muted-foreground">{item.company}</p>
                            <p className="text-sm text-muted-foreground">
                              {item.location} • {formatTimeAgo(item.createdAt)}
                            </p>
                          </div>
                        </div>
                        <Badge variant="secondary">{item.budget}</Badge>
                      </div>
                      
                      <p className="text-sm text-foreground mb-4 line-clamp-3">
                        {item.description}
                      </p>

                      <div className="flex flex-wrap gap-2 mb-4">
                        {item.skills?.slice(0, 6).map((skill: string, index: number) => (
                          <Badge key={index} variant="outline">{skill}</Badge>
                        ))}
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <Button variant="ghost" size="sm">
                            <Heart className="w-4 h-4 mr-2" />
                            24
                          </Button>
                          <Button variant="ghost" size="sm">
                            <MessageCircle className="w-4 h-4 mr-2" />
                            8
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Share2 className="w-4 h-4 mr-2" />
                            Share
                          </Button>
                        </div>
                        <Button>Apply Now</Button>
                      </div>
                    </>
                  ) : (
                    // Social Post
                    <>
                      <div className="flex items-start space-x-4 mb-4">
                        <Avatar>
                          <AvatarFallback>U</AvatarFallback>
                        </Avatar>
                        <div>
                          <h4 className="font-semibold">Professional User</h4>
                          <p className="text-sm text-muted-foreground">
                            {formatTimeAgo(item.createdAt)}
                          </p>
                        </div>
                      </div>
                      
                      <p className="text-foreground mb-4">{item.content}</p>

                      <div className="flex items-center space-x-4">
                        <Button variant="ghost" size="sm">
                          <Heart className="w-4 h-4 mr-2" />
                          {item.likes || 0}
                        </Button>
                        <Button variant="ghost" size="sm">
                          <MessageCircle className="w-4 h-4 mr-2" />
                          {item.comments || 0}
                        </Button>
                        <Button variant="ghost" size="sm">
                          <Share2 className="w-4 h-4 mr-2" />
                          {item.shares || 0}
                        </Button>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Right Sidebar - Recommendations & Wallet */}
          <div className="lg:col-span-1 space-y-6">
            
            {/* Wallet Status Card */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Wallet Status</CardTitle>
                  <Button size="sm" variant="ghost">
                    <RefreshCw className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center">
                        <span className="text-xs text-white font-bold">Ξ</span>
                      </div>
                      <span className="text-sm font-medium">Ethereum</span>
                    </div>
                    <span className="text-sm font-semibold">2.45 ETH</span>
                  </div>
                </div>
                
                <Button className="w-full">Add Funds</Button>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {transactions.slice(0, 3).map((tx) => (
                  <div key={tx.id} className="p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium capitalize">{tx.type.replace('_', ' ')}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatTimeAgo(tx.createdAt!)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={`text-sm font-semibold ${
                          tx.type === 'payment_received' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {tx.type === 'payment_received' ? '+' : '-'}{tx.amount} {tx.currency}
                        </p>
                        <p className="text-xs text-green-600">Confirmed</p>
                      </div>
                    </div>
                  </div>
                ))}
                <Button variant="link" className="w-full p-0 h-auto">
                  View All Transactions
                </Button>
              </CardContent>
            </Card>

            {/* AI Job Recommendations */}
            <Card>
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">AI Recommendations</CardTitle>
                  <Bot className="w-4 h-4 text-primary" />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {recommendations.slice(0, 3).map((job: any) => (
                  <div key={job.id} className="border rounded-lg p-3 hover:border-primary transition-colors cursor-pointer">
                    <div className="flex items-start space-x-3">
                      <div className="w-8 h-8 bg-gray-200 rounded flex items-center justify-center">
                        <Briefcase className="w-4 h-4 text-gray-600" />
                      </div>
                      <div className="flex-1">
                        <h5 className="text-sm font-semibold">{job.title}</h5>
                        <p className="text-xs text-muted-foreground">{job.company}</p>
                        <div className="flex items-center justify-between mt-2">
                          <Badge variant="secondary" className="text-xs">
                            {job.matchScore || 89}% match
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {job.budget}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
                <Button variant="link" className="w-full p-0 h-auto">
                  View All Recommendations
                </Button>
              </CardContent>
            </Card>

            {/* Network Suggestions */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Expand Your Network</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { name: "Mike Rodriguez", role: "Blockchain Architect" },
                  { name: "Emma Thompson", role: "Full Stack Engineer" }
                ].map((person, index) => (
                  <div key={index} className="flex items-center space-x-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="text-xs">
                        {person.name.split(' ').map(n => n[0]).join('')}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{person.name}</p>
                      <p className="text-xs text-muted-foreground">{person.role}</p>
                    </div>
                    <Button size="sm" variant="outline">
                      Connect
                    </Button>
                  </div>
                ))}
                <Button variant="link" className="w-full p-0 h-auto">
                  View More Suggestions
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <JobPostModal 
        isOpen={isJobModalOpen} 
        onClose={() => setIsJobModalOpen(false)} 
      />
    </div>
  );
}
