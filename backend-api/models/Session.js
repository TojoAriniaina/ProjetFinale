import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  course: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course',
    required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String
  },
  // Présentation
  presentation: {
    fileName: String,
    fileUrl: String,
    slides: [{
      slideNumber: Number,
      imageUrl: String
    }],
    currentSlide: {
      type: Number,
      default: 0
    }
  },
  // Participants
  participants: [{
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    joinedAt: {
      type: Date,
      default: Date.now
    },
    leftAt: Date,
    isPresent: {
      type: Boolean,
      default: true
    },
    // Audio/Vidéo
    audioEnabled: {
      type: Boolean,
      default: false
    },
    videoEnabled: {
      type: Boolean,
      default: false
    }
  }],
  // Statut de la session
  status: {
    type: String,
    enum: ['scheduled', 'live', 'ended', 'cancelled'],
    default: 'scheduled'
  },
  startTime: {
    type: Date,
    default: Date.now
  },
  endTime: Date,
  duration: Number, // en minutes
  // Enregistrement
  recording: {
    isRecording: {
      type: Boolean,
      default: false
    },
    recordingUrl: String,
    recordingStartTime: Date,
    recordingEndTime: Date
  },
  // Paramètres de la session
  settings: {
    allowStudentAudio: {
      type: Boolean,
      default: false
    },
    allowStudentVideo: {
      type: Boolean,
      default: false
    },
    allowStudentChat: {
      type: Boolean,
      default: true
    },
    allowPrivateChat: {
      type: Boolean,
      default: true
    },
    maxParticipants: {
      type: Number,
      default: 100
    }
  },
  // Statistiques
  stats: {
    maxParticipants: {
      type: Number,
      default: 0
    },
    totalMessages: {
      type: Number,
      default: 0
    },
    averageAttendance: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Index pour les recherches
sessionSchema.index({ course: 1 });
sessionSchema.index({ teacher: 1 });
sessionSchema.index({ status: 1 });
sessionSchema.index({ startTime: 1 });

export default mongoose.model('Session', sessionSchema);