import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { authenticatedFetch } from '@/lib/auth';
import { queryClient } from '@/lib/queryClient';
import { Navbar } from '@/components/ui/navbar';
import { Calendar, Clock, MapPin, Users, Plus, Search } from 'lucide-react';

interface PlayerDashboardProps {
  onLogout: () => void;
}

export default function PlayerDashboard({ onLogout }: PlayerDashboardProps) {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [sportFilter, setSportFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ['/api/sessions'],
    queryFn: async () => {
      const response = await authenticatedFetch('/api/sessions');
      if (!response.ok) throw new Error('Failed to fetch sessions');
      return response.json();
    },
  });

  const joinSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await authenticatedFetch(`/api/sessions/${sessionId}/join`, {
        method: 'POST',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to join session');
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/sessions'] });
      toast({
        title: 'Success',
        description: 'Successfully joined the session!',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to join session',
        variant: 'destructive',
      });
    },
  });

  const handleJoinSession = (sessionId: string) => {
    joinSessionMutation.mutate(sessionId);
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

  const getSessionStatus = (session: any) => {
    const currentPlayers = session.currentPlayers || 0;
    const maxPlayers = session.maxPlayers || 20;
    const percentage = (currentPlayers / maxPlayers) * 100;

    if (currentPlayers >= maxPlayers) {
      return { text: 'Full', variant: 'destructive' as const };
    }
    if (percentage >= 80) {
      return { text: 'Almost Full', variant: 'secondary' as const };
    }
    return { text: 'Available', variant: 'default' as const };
  };

  const filteredSessions = sessions.filter((session: any) => {
    const matchesSearch = session.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         session.location.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSport = sportFilter === 'all' || 
                        session.name.toLowerCase().includes(sportFilter.toLowerCase());

    const sessionDate = new Date(session.date);
    const today = new Date();
    const matchesDate = dateFilter === 'all' ||
                       (dateFilter === 'today' && sessionDate.toDateString() === today.toDateString()) ||
                       (dateFilter === 'week' && sessionDate <= new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000)) ||
                       (dateFilter === 'month' && sessionDate <= new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000));

    return matchesSearch && matchesSport && matchesDate;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar onLogout={onLogout} />

      <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground">Available Game Sessions</h2>
          <p className="text-muted-foreground mt-1">View and join upcoming game sessions</p>
        </div>

        {/* Session Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-wrap gap-4 items-center">
              <div className="flex-1 min-w-64 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search sessions..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search"
                />
              </div>
              <Select value={sportFilter} onValueChange={setSportFilter}>
                <SelectTrigger className="w-40" data-testid="select-sport-filter">
                  <SelectValue placeholder="All Sports" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sports</SelectItem>
                  <SelectItem value="soccer">Soccer</SelectItem>
                  <SelectItem value="basketball">Basketball</SelectItem>
                  <SelectItem value="tennis">Tennis</SelectItem>
                  <SelectItem value="volleyball">Volleyball</SelectItem>
                  <SelectItem value="hockey">Hockey</SelectItem>
                </SelectContent>
              </Select>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="w-40" data-testid="select-date-filter">
                  <SelectValue placeholder="All Dates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Dates</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Sessions Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardContent className="p-6">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-4"></div>
                  <div className="space-y-2">
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                  </div>
                  <div className="h-8 bg-gray-200 rounded w-full mt-4"></div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : filteredSessions.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">🏃</div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No sessions found</h3>
            <p className="text-muted-foreground">
              {sessions.length === 0 
                ? 'No game sessions are currently available' 
                : 'Try adjusting your search filters'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredSessions.map((session: any) => {
              const status = getSessionStatus(session);
              const isFull = session.currentPlayers >= session.maxPlayers;
              
              return (
                <Card
                  key={session._id}
                  className={`overflow-hidden hover:shadow-lg transition duration-200 ${
                    isFull ? 'opacity-75' : ''
                  }`}
                  data-testid={`session-card-${session._id}`}
                >
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center">
                        <div className="bg-primary/10 rounded-full p-2 mr-3">
                          <span className="text-lg">{getSportIcon(session.name)}</span>
                        </div>
                        <h3 className="font-semibold text-card-foreground" data-testid={`session-name-${session._id}`}>
                          {session.name}
                        </h3>
                      </div>
                      <Badge 
                        variant={status.variant}
                        data-testid={`session-status-${session._id}`}
                      >
                        {status.text}
                      </Badge>
                    </div>

                    <div className="space-y-2 text-sm text-muted-foreground mb-4">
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
                        <Users className="w-4 h-4 mr-2" />
                        <span data-testid={`session-players-${session._id}`}>
                          {session.currentPlayers || 0}/{session.maxPlayers} Players
                        </span>
                      </div>
                    </div>

                    <Button
                      className="w-full"
                      disabled={isFull || joinSessionMutation.isPending}
                      onClick={() => handleJoinSession(session._id)}
                      variant={isFull ? 'secondary' : 'default'}
                      data-testid={`button-join-${session._id}`}
                    >
                      {isFull ? (
                        <>
                          <span className="mr-2">❌</span>
                          Session Full
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 mr-2" />
                          {joinSessionMutation.isPending ? 'Joining...' : 'Join Session'}
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
