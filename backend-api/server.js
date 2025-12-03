import express from 'express';
import http from 'http';
import { Server as SocketIO } from 'socket.io';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.js';
import courseRoutes from './routes/courses.js';
import userRoutes from './routes/users.js';
import fileRoutes from './routes/files.js';
import chatRoutes from './routes/chat.js';

import socketHandler from './socket/socketHandler.js';
import { connectDB } from './config/database.js';
import { seedDatabase } from './config/test-data.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Configuration CORS pour Socket.IO
const io = new SocketIO(server, {
  cors: {
    origin: function (origin, callback) {
      // Allow requests with no origin (mobile apps, etc.)
      if (!origin) return callback(null, true);
      
      const allowedOrigins = [
        "http://localhost:5000",
        "http://localhost:5173", // Vite dev server
        "http://localhost:3000", // Alternative dev port
        process.env.FRONTEND_URL
      ].filter(Boolean);
      
      if (allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    credentials: true,
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'Cache-Control',
      'X-HTTP-Method-Override'
    ]
  }
});

app.set('io', io);

// Middleware de sécurité
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  // Désactiver X-Frame-Options pour autoriser l'affichage des PDF/PPT dans l'UI
  frameguard: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      frameAncestors: [
        "'self'",
        "http://localhost:5000",
        "http://localhost:5173",
        "http://localhost:3000"
      ],
      frameSrc: [
        "'self'",
        "http://localhost:5000",
        "http://localhost:5173",
        "http://localhost:3000",
        "https://view.officeapps.live.com"
      ]
    }
  }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limite chaque IP à 100 requêtes par windowMs
  message: 'Trop de requêtes depuis cette IP, réessayez plus tard.'
});
app.use(limiter);

// CORS - Configuration simplifiée et plus permissive pour le développement
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);

    const allowedOrigins = [
      "http://localhost:5000",
      "http://localhost:5173", // Vite dev server
      "http://localhost:3000", // Alternative dev port
      "http://127.0.0.1:5173", // Alternative localhost format
      "http://127.0.0.1:3000",
      process.env.FRONTEND_URL
    ].filter(Boolean);

    // Allow all origins in development
    if (process.env.NODE_ENV === 'development') {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.log('CORS blocked origin:', origin);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'Cache-Control',
    'X-HTTP-Method-Override',
    'X-Custom-Header'
  ],
  exposedHeaders: ['X-Total-Count', 'X-Page-Count']
}));

// Body parsing middleware
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Servir les fichiers statiques
app.use('/uploads', express.static('uploads'));
app.use('/uploads/presentations', express.static('uploads/presentations'));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/users', userRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/chat', chatRoutes);

// Route de test
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    message: 'Backend e-ANATRA FJKM fonctionnel',
    timestamp: new Date().toISOString()
  });
});

// Gestion des erreurs
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ 
    message: 'Erreur interne du serveur',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ message: 'Route non trouvée' });
});

// Initialisation du serveur optimisée
const startServer = async () => {
  try {
    console.log('🚀 Démarrage du serveur...');

    // Connexion à la base de données
    await connectDB();
    console.log('✅ Base de données connectée');

    // Configuration Socket.IO
    socketHandler(io);
    console.log('✅ Socket.IO configuré');

    // Démarrage du serveur
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => {
      console.log(`🚀 Serveur démarré sur le port ${PORT}`);
      console.log(`📱 Frontend URL: ${process.env.FRONTEND_URL}`);
      console.log(`🔗 API disponible sur: http://localhost:${PORT}/api`);
      console.log(`⏱️  Serveur prêt en ${Date.now() - startTime}ms`);
    });

  } catch (error) {
    console.error('❌ Erreur lors du démarrage du serveur:', error);
    process.exit(1);
  }
};

// Mesurer le temps de démarrage
const startTime = Date.now();

// Gestion propre de l'arrêt
process.on('SIGTERM', () => {
  console.log('SIGTERM reçu, arrêt du serveur...');
  server.close(() => {
    mongoose.connection.close();
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT reçu, arrêt du serveur...');
  server.close(() => {
    mongoose.connection.close();
    process.exit(0);
  });
});

startServer();