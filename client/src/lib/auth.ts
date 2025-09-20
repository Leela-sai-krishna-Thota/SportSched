import { apiRequest } from './queryClient';

interface User {
  id: string;
  username: string;
  email: string;
  role: 'admin' | 'player';
}

interface AuthResponse {
  token: string;
  user: User;
}

class AuthService {
  private token: string | null = null;
  private user: User | null = null;

  constructor() {
    this.token = localStorage.getItem('auth_token');
    const userData = localStorage.getItem('user_data');
    if (userData) {
      try {
        this.user = JSON.parse(userData);
      } catch (e) {
        localStorage.removeItem('user_data');
      }
    }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const response = await apiRequest('POST', '/api/auth/login', { email, password });
    const data: AuthResponse = await response.json();
    
    this.setAuth(data.token, data.user);
    return data;
  }

  async register(username: string, email: string, password: string, role: 'admin' | 'player'): Promise<AuthResponse> {
    const response = await apiRequest('POST', '/api/auth/register', { username, email, password, role });
    const data: AuthResponse = await response.json();
    
    this.setAuth(data.token, data.user);
    return data;
  }

  async getCurrentUser(): Promise<User | null> {
    if (!this.token) return null;
    
    try {
      const response = await fetch('/api/auth/me', {
        headers: {
          'Authorization': `Bearer ${this.token}`,
        },
      });
      
      if (response.ok) {
        const user = await response.json();
        this.user = user;
        localStorage.setItem('user_data', JSON.stringify(user));
        return user;
      } else {
        this.logout();
        return null;
      }
    } catch (error) {
      this.logout();
      return null;
    }
  }

  private setAuth(token: string, user: User) {
    this.token = token;
    this.user = user;
    localStorage.setItem('auth_token', token);
    localStorage.setItem('user_data', JSON.stringify(user));
  }

  logout() {
    this.token = null;
    this.user = null;
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_data');
  }

  getToken(): string | null {
    return this.token;
  }

  getUser(): User | null {
    return this.user;
  }

  isAuthenticated(): boolean {
    return !!this.token && !!this.user;
  }

  isAdmin(): boolean {
    return this.user?.role === 'admin';
  }

  isPlayer(): boolean {
    return this.user?.role === 'player';
  }
}

export const authService = new AuthService();

// Custom fetch wrapper that includes auth token
export const authenticatedFetch = async (url: string, options: RequestInit = {}) => {
  const token = authService.getToken();
  
  return fetch(url, {
    ...options,
    headers: {
      ...options.headers,
      ...(token && { 'Authorization': `Bearer ${token}` }),
      'Content-Type': 'application/json',
    },
  });
};
