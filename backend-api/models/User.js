import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
  matricule: {
    type: String,
    required: true,
    unique: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  firstName: {
    type: String,
    required: true,
    trim: true
  },
  lastName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['student', 'teacher', 'admin'],
    required: true
  },
  department: {
    type: String,
    required: true
  },
  // Champs spécifiques aux étudiants
  level: {
    type: String,
    enum: ['L1', 'L2', 'L3', 'M1', 'M2'],
    required: function() { return this.role === 'student'; }
  },
  // Champs spécifiques aux enseignants
  specialization: {
    type: String,
    required: function() { return this.role === 'teacher'; }
  },
  // Statut en ligne
  isOnline: {
    type: Boolean,
    default: false
  },
  lastSeen: {
    type: Date,
    default: Date.now
  },
  // Profil
  avatar: {
    type: String,
    default: null
  },
  bio: {
    type: String,
    maxlength: 500
  },
  // Cours inscrits (pour les étudiants)
  enrolledCourses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Course'
  }],
  // Bannissements
  bans: [{
    courseId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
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
  // Paramètres
  preferences: {
    notifications: {
      type: Boolean,
      default: true
    },
    language: {
      type: String,
      default: 'fr'
    }
  }
}, {
  timestamps: true
});



// Méthode pour comparer les mots de passe
userSchema.methods.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Middleware pour hasher le mot de passe avant sauvegarde
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Méthode pour obtenir les informations publiques
userSchema.methods.toPublicJSON = function() {
  return {
    _id: this._id,
    matricule: this.matricule,
    email: this.email,
    firstName: this.firstName,
    lastName: this.lastName,
    role: this.role,
    department: this.department,
    level: this.level,
    specialization: this.specialization,
    isOnline: this.isOnline,
    lastSeen: this.lastSeen,
    avatar: this.avatar,
    bio: this.bio
  };
};

export default mongoose.model('User', userSchema);