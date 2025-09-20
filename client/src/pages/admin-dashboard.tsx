import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { authenticatedFetch } from '@/lib/auth';
import { queryClient } from '@/lib/queryClient';
import { Navbar } from '@/components/ui/navbar';
import { Plus, Calendar, Clock, MapPin, Edit, Trash2 } from 'lucide-react';

const sessionSchema = z.object({
  name: z.string().min(1, 'Game name is required'),
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  location: z.string().min(1, 'Location is required'),
  maxPlayers: z.number().min(1, 'Max players must be at least 1').default(20),
});

interface AdminDashboardProps {
  onLogout: () => void;
}

export default function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const { toast } = useToast();
  const [isCreating, setIsCreating] = useState(false);

  const form = useForm({
    resolver: zodResolver(sessionSchema),
    defaultValues: {
      name: '',
      date: '',
      time: '',
      location: '',
      maxPlayers: 20,
    },
  });

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['/api/admin/sessions'],
    queryFn: async () => {
      const response = await authenticatedFetch('/api/admin/sessions');
      if (!response.ok) throw new Error('Failed to fetch sessions');
      return response.json();
    },
  });

  const createSessionMutation = useMutation({
    mutationFn: async (data: z.infer<typeof sessionSchema>) => {
      const response = await authenticatedFetch('/api/sessions', {
        method: 'POST',
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create session');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/sessions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sessions'] });
      form.reset();
      toast({
        title: 'Success',
        description: 'Game session created successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create session',
        variant: 'destructive',
      });
    },
  });

  const deleteSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await authenticatedFetch(`/api/sessions/${sessionId}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to delete session');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/admin/sessions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/sessions'] });
      toast({
        title: 'Success',
        description: 'Session deleted successfully',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete session',
        variant: 'destructive',
      });
    },
  });

  const handleCreateSession = async (data: z.infer<typeof sessionSchema>) => {
    setIsCreating(true);
    try {
      await createSessionMutation.mutateAsync(data);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteSession = (sessionId: string) => {
    if (confirm('Are you sure you want to delete this session?')) {
      deleteSessionMutation.mutate(sessionId);
    }
  };

  const getSportIcon = (name: string) => {
    const sport = name.toLowerCase();
    if (sport.includes('soccer') || sport.includes('football')) return '⚽';
    if (sport.includes('basketball')) return '🏀';
    if (sport.includes('tennis')) return '🎾';
    if (sport.includes('volleyball')) return '🏐';
    if (sport.includes('hockey')) return '🏒';
    if (sport.includes('baseball')) return '⚾';
    return '🏃';
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar onLogout={onLogout} />

      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground">Game Session Management</h2>
          <p className="text-muted-foreground mt-1">Create and manage game sessions for players</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Create Session Form */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Plus className="w-5 h-5 text-primary mr-2" />
                  Create New Session
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={form.handleSubmit(handleCreateSession)} className="space-y-4">
                  <div>
                    <Label htmlFor="name">Game Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g., Soccer Match, Basketball Game"
                      {...form.register('name')}
                      data-testid="input-game-name"
                    />
                    {form.formState.errors.name && (
                      <p className="text-sm text-destructive mt-1">
                        {form.formState.errors.name.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="date">Date</Label>
                    <Input
                      id="date"
                      type="date"
                      {...form.register('date')}
                      data-testid="input-game-date"
                    />
                    {form.formState.errors.date && (
                      <p className="text-sm text-destructive mt-1">
                        {form.formState.errors.date.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="time">Time</Label>
                    <Input
                      id="time"
                      type="time"
                      {...form.register('time')}
                      data-testid="input-game-time"
                    />
                    {form.formState.errors.time && (
                      <p className="text-sm text-destructive mt-1">
                        {form.formState.errors.time.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      placeholder="e.g., Main Field, Court A"
                      {...form.register('location')}
                      data-testid="input-location"
                    />
                    {form.formState.errors.location && (
                      <p className="text-sm text-destructive mt-1">
                        {form.formState.errors.location.message}
                      </p>
                    )}
                  </div>
                  <div>
                    <Label htmlFor="maxPlayers">Max Players</Label>
                    <Input
                      id="maxPlayers"
                      type="number"
                      min="1"
                      {...form.register('maxPlayers', { valueAsNumber: true })}
                      data-testid="input-max-players"
                    />
                    {form.formState.errors.maxPlayers && (
                      <p className="text-sm text-destructive mt-1">
                        {form.formState.errors.maxPlayers.message}
                      </p>
                    )}
                  </div>
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isCreating}
                    data-testid="button-create-session"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {isCreating ? 'Creating...' : 'Create Session'}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>

          {/* Sessions List */}
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="w-5 h-5 text-primary mr-2" />
                  Managed Sessions
                </CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="border border-border rounded-lg p-4 animate-pulse">
                        <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/3 mb-1"></div>
                        <div className="h-3 bg-gray-200 rounded w-1/4"></div>
                      </div>
                    ))}
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No sessions created yet</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Create your first session using the form on the left
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4" data-testid="sessions-list">
                    {sessions.map((session: any) => (
                      <div
                        key={session._id}
                        className="border border-border rounded-lg p-4 hover:bg-accent transition duration-200"
                        data-testid={`session-card-${session._id}`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <h4 className="font-semibold text-card-foreground flex items-center">
                              <span className="text-lg mr-2">{getSportIcon(session.name)}</span>
                              <span data-testid={`session-name-${session._id}`}>{session.name}</span>
                            </h4>
                            <div className="mt-2 space-y-1 text-sm text-muted-foreground">
                              <div className="flex items-center">
                                <Calendar className="w-4 h-4 mr-2" />
                                <span data-testid={`session-date-${session._id}`}>
                                  {new Date(session.date).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex items-center">
                                <Clock className="w-4 h-4 mr-2" />
                                <span data-testid={`session-time-${session._id}`}>{session.time}</span>
                              </div>
                              <div className="flex items-center">
                                <MapPin className="w-4 h-4 mr-2" />
                                <span data-testid={`session-location-${session._id}`}>{session.location}</span>
                              </div>
                              <div className="flex items-center">
                                <span className="w-4 h-4 mr-2 text-center">👥</span>
                                <span data-testid={`session-players-${session._id}`}>
                                  {session.currentPlayers || 0}/{session.maxPlayers} Players
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-secondary hover:text-secondary/80"
                              data-testid={`button-edit-${session._id}`}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive hover:text-destructive/80"
                              onClick={() => handleDeleteSession(session._id)}
                              data-testid={`button-delete-${session._id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
