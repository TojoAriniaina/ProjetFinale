import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true,
    maxlength: 1000
  },
  content: {
    type: String,
    required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  department: {
    type: String,
    required: true
  },
  level: {
    type: String,
    enum: ['L1', 'L2', 'L3', 'M1', 'M2'],
    required: true
  },
  credits: {
    type: Number,
    required: true,
    min: 1,
    max: 10
  },
  duration: {
    type: String,
    required: true
  },
  objectives: [{
    type: String,
    required: true
  }],
  prerequisites: [{
    type: String
  }],
  // Étudiants inscrits
  enrolledStudents: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    enrolledAt: {
      type: Date,
      default: Date.now
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    }
  }],
  // Ressources du cours
  resources: [{
    title: String,
    type: {
      type: String,
      enum: ['document', 'video', 'presentation', 'link']
    },
    url: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Sessions de cours
  sessions: [{
    title: String,
    description: String,
    scheduledAt: Date,
    duration: Number, // en minutes
    isLive: {
      type: Boolean,
      default: false
    },
    recordingUrl: String,
    attendees: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    }],
    endedAt: Date
  }],
  // Utilisateurs bannis du cours
  bannedUsers: [{
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    bannedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    reason: {
      type: String,
      default: 'Comportement inapproprié'
    },
    bannedAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Statut du cours
  isActive: {
    type: Boolean,
    default: true
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  // Statistiques
  stats: {
    totalEnrollments: {
      type: Number,
      default: 0
    },
    averageProgress: {
      type: Number,
      default: 0
    },
    totalSessions: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Index pour les recherches
courseSchema.index({ title: 'text', description: 'text' });
courseSchema.index({ teacher: 1 });
courseSchema.index({ department: 1 });
courseSchema.index({ level: 1 });
courseSchema.index({ isActive: 1 });

// Middleware pour mettre à jour les statistiques
courseSchema.pre('save', function(next) {
  if (this.enrolledStudents) {
    this.stats.totalEnrollments = this.enrolledStudents.length;
    
    if (this.enrolledStudents.length > 0) {
      const totalProgress = this.enrolledStudents.reduce((sum, student) => sum + student.progress, 0);
      this.stats.averageProgress = Math.round(totalProgress / this.enrolledStudents.length);
    }
  }
  
  if (this.sessions) {
    this.stats.totalSessions = this.sessions.length;
  }
  
  next();
});

export default mongoose.model('Course', courseSchema);