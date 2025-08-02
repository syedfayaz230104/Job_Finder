import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { insertPostSchema } from "@shared/schema";
import { z } from "zod";
import { Plus, Search, Heart, MessageCircle, Share2, Users, TrendingUp, Briefcase } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

const postFormSchema = insertPostSchema.extend({
  content: z.string().min(1, "Content is required").max(500, "Content must be less than 500 characters"),
});

type PostFormData = z.infer<typeof postFormSchema>;

export default function Network() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [isPostDialogOpen, setIsPostDialogOpen] = useState(false);

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ["/api/posts"],
  });

  const { data: users = [] } = useQuery({
    queryKey: ["/api/users"],
  });

  const form = useForm<PostFormData>({
    resolver: zodResolver(postFormSchema),
    defaultValues: {
      content: "",
    },
  });

  const createPostMutation = useMutation({
    mutationFn: async (data: PostFormData) => {
      await apiRequest("/api/posts", "POST", { 
        ...data, 
        authorId: user?.id 
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      setIsPostDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Post shared successfully!",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create post",
        variant: "destructive",
      });
    },
  });

  const likePostMutation = useMutation({
    mutationFn: async (postId: string) => {
      await apiRequest(`/api/posts/${postId}/like`, "POST");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to like post",
        variant: "destructive",
      });
    },
  });

  const filteredPosts = (posts as any[]).filter((post: any) =>
    post.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.author?.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    post.author?.lastName?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const suggestedUsers = (users as any[]).filter((u: any) => u.id !== user?.id).slice(0, 5);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading network...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-25 to-violet-100 dark:from-purple-950 dark:via-violet-950 dark:to-indigo-950">
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left Sidebar - User Info & Suggestions */}
            <div className="lg:col-span-1 space-y-6">
              {/* User Profile Card */}
              <Card className="bg-gradient-to-br from-purple-50 to-pink-50 border-purple-200">
                <CardHeader className="text-center">
                  <Avatar className="w-16 h-16 mx-auto mb-2">
                    <AvatarImage src={(user as any)?.profileImageUrl} />
                    <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                      {(user as any)?.firstName?.[0]}{(user as any)?.lastName?.[0]}
                    </AvatarFallback>
                  </Avatar>
                  <CardTitle className="text-lg">
                    {(user as any)?.firstName} {(user as any)?.lastName}
                  </CardTitle>
                  <CardDescription>
                    {(user as any)?.email}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Profile views</span>
                      <span className="font-medium text-purple-600">12</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Post impressions</span>
                      <span className="font-medium text-purple-600">127</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Suggested Connections */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <Users className="w-5 h-5 mr-2 text-purple-600" />
                    People you may know
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {suggestedUsers.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No suggestions available
                    </p>
                  ) : (
                    suggestedUsers.map((suggestedUser: any) => (
                      <div key={suggestedUser.id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={suggestedUser.profileImageUrl} />
                            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white text-xs">
                              {suggestedUser.firstName?.[0]}{suggestedUser.lastName?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium">
                              {suggestedUser.firstName} {suggestedUser.lastName}
                            </p>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" className="text-xs">
                          Connect
                        </Button>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Trending Topics */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2 text-purple-600" />
                    Trending
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="space-y-2">
                    <div className="text-sm">
                      <p className="font-medium">#WebDevelopment</p>
                      <p className="text-xs text-muted-foreground">1,234 posts</p>
                    </div>
                    <div className="text-sm">
                      <p className="font-medium">#AI</p>
                      <p className="text-xs text-muted-foreground">987 posts</p>
                    </div>
                    <div className="text-sm">
                      <p className="font-medium">#RemoteWork</p>
                      <p className="text-xs text-muted-foreground">765 posts</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content - Posts Feed */}
            <div className="lg:col-span-3 space-y-6">
              {/* Header */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                    Professional Network
                  </h1>
                  <p className="text-muted-foreground mt-2">
                    Connect, share, and grow with professionals in your industry
                  </p>
                </div>
                
                <Dialog open={isPostDialogOpen} onOpenChange={setIsPostDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white shadow-lg">
                      <Plus className="w-4 h-4 mr-2" />
                      Share Update
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Share an Update</DialogTitle>
                      <DialogDescription>
                        What's happening in your professional world?
                      </DialogDescription>
                    </DialogHeader>
                    
                    <Form {...form}>
                      <form onSubmit={form.handleSubmit((data) => createPostMutation.mutate(data))} className="space-y-4">
                        <FormField
                          control={form.control}
                          name="content"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Your Update</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Share your thoughts, achievements, or insights..."
                                  className="min-h-[120px]"
                                  {...field} 
                                />
                              </FormControl>
                              <div className="text-xs text-muted-foreground text-right">
                                {field.value?.length || 0}/500
                              </div>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <div className="flex justify-end gap-2">
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsPostDialogOpen(false)}
                          >
                            Cancel
                          </Button>
                          <Button 
                            type="submit" 
                            disabled={createPostMutation.isPending}
                            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                          >
                            {createPostMutation.isPending ? "Sharing..." : "Share"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search posts and people..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Posts Feed */}
              <div className="space-y-4">
                {filteredPosts.length === 0 ? (
                  <Card className="text-center py-12">
                    <CardContent>
                      <MessageCircle className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
                      <p className="text-muted-foreground">
                        {searchTerm ? "No posts match your search" : "Be the first to share something with the community!"}
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  filteredPosts.map((post: any) => (
                    <Card key={post.id} className="hover:shadow-lg transition-shadow">
                      <CardHeader>
                        <div className="flex items-start space-x-3">
                          <Avatar className="w-10 h-10">
                            <AvatarImage src={post.author?.profileImageUrl} />
                            <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white">
                              {post.author?.firstName?.[0]}{post.author?.lastName?.[0]}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <h4 className="font-semibold">
                                {post.author?.firstName} {post.author?.lastName}
                              </h4>
                              <Badge variant="outline" className="text-xs">
                                <Briefcase className="w-3 h-3 mr-1" />
                                Professional
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {post.createdAt ? formatDistanceToNow(new Date(post.createdAt), { addSuffix: true }) : 'Recently'}
                            </p>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm leading-relaxed mb-4">
                          {post.content}
                        </p>
                        
                        <div className="flex items-center justify-between pt-4 border-t">
                          <div className="flex items-center space-x-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => likePostMutation.mutate(post.id)}
                              className="flex items-center space-x-1 text-muted-foreground hover:text-red-500"
                            >
                              <Heart className="w-4 h-4" />
                              <span className="text-xs">{post.likesCount || 0}</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="flex items-center space-x-1 text-muted-foreground hover:text-blue-500"
                            >
                              <MessageCircle className="w-4 h-4" />
                              <span className="text-xs">Comment</span>
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="flex items-center space-x-1 text-muted-foreground hover:text-green-500"
                            >
                              <Share2 className="w-4 h-4" />
                              <span className="text-xs">Share</span>
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}