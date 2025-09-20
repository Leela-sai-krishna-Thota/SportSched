import mongoose from 'mongoose';
import { User } from './models/User';
import { GameSession } from './models/GameSession';
import type { InsertUser, InsertGameSession } from '@shared/schema';
import { nanoid } from 'nanoid';

export interface IStorage {
  getUser(id: string): Promise<any>;
  getUserByEmail(email: string): Promise<any>;
  createUser(user: InsertUser): Promise<any>;
  createGameSession(session: InsertGameSession & { adminId: string }): Promise<any>;
  getGameSessions(): Promise<any[]>;
  getGameSessionsByAdmin(adminId: string): Promise<any[]>;
  deleteGameSession(id: string, adminId: string): Promise<boolean>;
  joinGameSession(sessionId: string, playerId: string): Promise<boolean>;
}

// In-memory storage implementation as fallback
export class MemStorage implements IStorage {
  private users: any[] = [];
  private sessions: any[] = [];

  async getUser(id: string) {
    return this.users.find(user => user._id === id || user.id === id);
  }

  async getUserByEmail(email: string) {
    return this.users.find(user => user.email === email);
  }

  async createUser(userData: InsertUser) {
    const user = {
      _id: nanoid(),
      ...userData,
      createdAt: new Date(),
    };
    this.users.push(user);
    return user;
  }

  async createGameSession(sessionData: InsertGameSession & { adminId: string }) {
    const session = {
      _id: nanoid(),
      ...sessionData,
      currentPlayers: 0,
      players: [],
      createdAt: new Date(),
    };
    this.sessions.push(session);
    return session;
  }

  async getGameSessions() {
    return this.sessions.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async getGameSessionsByAdmin(adminId: string) {
    return this.sessions
      .filter(session => session.adminId === adminId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  async deleteGameSession(id: string, adminId: string) {
    const index = this.sessions.findIndex(session => session._id === id && session.adminId === adminId);
    if (index !== -1) {
      this.sessions.splice(index, 1);
      return true;
    }
    return false;
  }

  async joinGameSession(sessionId: string, playerId: string) {
    const session = this.sessions.find(s => s._id === sessionId);
    if (!session) return false;
    
    if (session.currentPlayers >= session.maxPlayers) return false;
    if (session.players.includes(playerId)) return false;

    session.players.push(playerId);
    session.currentPlayers = session.players.length;
    return true;
  }
}

export class MongoStorage implements IStorage {
  public isConnected = false;

  constructor() {
    this.connect();
  }

  private async connect() {
    const mongoUri = process.env.MONGODB_URI;
    if (!mongoUri) {
      console.log('MONGODB_URI not provided - MongoDB will not be available');
      this.isConnected = false;
      return;
    }

    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 });
      this.isConnected = true;
      console.log('Connected to MongoDB Atlas');
    } catch (error) {
      console.error('MongoDB connection error:', error);
      this.isConnected = false;
    }
  }

  async getUser(id: string) {
    return await User.findById(id);
  }

  async getUserByEmail(email: string) {
    return await User.findOne({ email });
  }

  async createUser(userData: InsertUser) {
    const user = new User(userData);
    return await user.save();
  }

  async createGameSession(sessionData: InsertGameSession & { adminId: string }) {
    const session = new GameSession(sessionData);
    return await session.save();
  }

  async getGameSessions() {
    return await GameSession.find().populate('adminId', 'username').sort({ createdAt: -1 });
  }

  async getGameSessionsByAdmin(adminId: string) {
    return await GameSession.find({ adminId }).sort({ createdAt: -1 });
  }

  async deleteGameSession(id: string, adminId: string) {
    const result = await GameSession.deleteOne({ _id: id, adminId });
    return result.deletedCount > 0;
  }

  async joinGameSession(sessionId: string, playerId: string) {
    const session = await GameSession.findById(sessionId);
    if (!session) return false;
    
    if (session.currentPlayers >= session.maxPlayers) return false;
    if (session.players.includes(playerId as any)) return false;

    session.players.push(playerId as any);
    session.currentPlayers = session.players.length;
    await session.save();
    return true;
  }
}

// Initialize storage with stable fallback mechanism
class StorageManager implements IStorage {
  private mongoStorage: MongoStorage | null = null;
  private memStorage: MemStorage;
  private storage: IStorage;

  constructor() {
    this.memStorage = new MemStorage();
    
    // Only attempt MongoDB if URI is provided
    if (process.env.MONGODB_URI) {
      console.log('Attempting MongoDB connection...');
      this.mongoStorage = new MongoStorage();
      
      // Give MongoDB a chance to connect, then decide storage for the session
      setTimeout(() => {
        if (this.mongoStorage?.isConnected) {
          this.storage = this.mongoStorage;
          console.log('Using MongoDB storage for this session');
        } else {
          this.storage = this.memStorage;
          console.log('MongoDB unavailable - using in-memory storage for this session');
        }
      }, 5000);
    } else {
      console.log('No MONGODB_URI provided - using in-memory storage for this session');
    }
    
    // Start with in-memory storage until decision is made
    this.storage = this.memStorage;
  }

  private getStorage(): IStorage {
    return this.storage;
  }

  async getUser(id: string) {
    return await this.getStorage().getUser(id);
  }

  async getUserByEmail(email: string) {
    return await this.getStorage().getUserByEmail(email);
  }

  async createUser(user: InsertUser) {
    return await this.getStorage().createUser(user);
  }

  async createGameSession(session: InsertGameSession & { adminId: string }) {
    return await this.getStorage().createGameSession(session);
  }

  async getGameSessions() {
    return await this.getStorage().getGameSessions();
  }

  async getGameSessionsByAdmin(adminId: string) {
    return await this.getStorage().getGameSessionsByAdmin(adminId);
  }

  async deleteGameSession(id: string, adminId: string) {
    return await this.getStorage().deleteGameSession(id, adminId);
  }

  async joinGameSession(sessionId: string, playerId: string) {
    return await this.getStorage().joinGameSession(sessionId, playerId);
  }
}

export const storage = new StorageManager();
