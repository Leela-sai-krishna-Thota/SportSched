import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { storage } from "./storage";
import { insertUserSchema, insertGameSessionSchema, loginSchema } from '@shared/schema';
import { authenticateToken, requireAdmin } from './middleware/auth';

interface AuthRequest extends Request {
  user?: any;
}

export async function registerRoutes(app: Express): Promise<Server> {
  const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET || 'default_secret_key';

  // User registration
  app.post('/api/auth/register', async (req, res) => {
    try {
      const userData = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(userData.email);
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists with this email' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(userData.password, 10);
      
      // Create user
      const user = await storage.createUser({
        ...userData,
        password: hashedPassword,
      });

      // Generate JWT token
      const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

      res.status(201).json({
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error: any) {
      console.error('Registration error:', error);
      res.status(400).json({ message: 'Registration failed', error: error.message });
    }
  });

  // User login
  app.post('/api/auth/login', async (req, res) => {
    try {
      const loginData = loginSchema.parse(req.body);
      
      // Find user by email
      const user = await storage.getUserByEmail(loginData.email);
      if (!user) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Check password
      const isValidPassword = await bcrypt.compare(loginData.password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Invalid email or password' });
      }

      // Generate JWT token
      const token = jwt.sign({ userId: user._id, role: user.role }, JWT_SECRET, { expiresIn: '24h' });

      res.json({
        token,
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error: any) {
      console.error('Login error:', error);
      res.status(400).json({ message: 'Login failed', error: error.message });
    }
  });

  // Get current user
  app.get('/api/auth/me', authenticateToken, async (req: AuthRequest, res) => {
    res.json({
      id: req.user._id,
      username: req.user.username,
      email: req.user.email,
      role: req.user.role,
    });
  });

  // Create game session (admin only)
  app.post('/api/sessions', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const sessionData = insertGameSessionSchema.parse(req.body);
      
      const session = await storage.createGameSession({
        ...sessionData,
        adminId: req.user._id,
      });

      res.status(201).json(session);
    } catch (error: any) {
      console.error('Session creation error:', error);
      res.status(400).json({ message: 'Failed to create session', error: error.message });
    }
  });

  // Get all game sessions
  app.get('/api/sessions', authenticateToken, async (req: AuthRequest, res) => {
    try {
      const sessions = await storage.getGameSessions();
      res.json(sessions);
    } catch (error) {
      console.error('Get sessions error:', error);
      res.status(500).json({ message: 'Failed to fetch sessions' });
    }
  });

  // Get sessions created by admin
  app.get('/api/admin/sessions', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const sessions = await storage.getGameSessionsByAdmin(req.user._id);
      res.json(sessions);
    } catch (error) {
      console.error('Get admin sessions error:', error);
      res.status(500).json({ message: 'Failed to fetch admin sessions' });
    }
  });

  // Delete game session (admin only)
  app.delete('/api/sessions/:id', authenticateToken, requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const deleted = await storage.deleteGameSession(id, req.user._id);
      
      if (!deleted) {
        return res.status(404).json({ message: 'Session not found or not authorized' });
      }

      res.json({ message: 'Session deleted successfully' });
    } catch (error) {
      console.error('Delete session error:', error);
      res.status(500).json({ message: 'Failed to delete session' });
    }
  });

  // Join game session (player only)
  app.post('/api/sessions/:id/join', authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (req.user.role !== 'player') {
        return res.status(403).json({ message: 'Only players can join sessions' });
      }

      const { id } = req.params;
      const joined = await storage.joinGameSession(id, req.user._id);
      
      if (!joined) {
        return res.status(400).json({ message: 'Failed to join session. Session may be full or you may already be joined.' });
      }

      res.json({ message: 'Successfully joined session' });
    } catch (error) {
      console.error('Join session error:', error);
      res.status(500).json({ message: 'Failed to join session' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
