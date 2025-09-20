import mongoose from 'mongoose';

const gameSessionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  date: {
    type: String,
    required: true,
  },
  time: {
    type: String,
    required: true,
  },
  location: {
    type: String,
    required: true,
    trim: true,
  },
  maxPlayers: {
    type: Number,
    default: 20,
    min: 1,
  },
  currentPlayers: {
    type: Number,
    default: 0,
    min: 0,
  },
  adminId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  players: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
}, {
  timestamps: true,
});

export const GameSession = mongoose.model('GameSession', gameSessionSchema);
