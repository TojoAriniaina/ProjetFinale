import express from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Course from '../models/Course.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Connexion
router.post('/login', async (req, res) => {
  try {
    const { matricule, password } = req.body;

    // Validation des données
    if (!matricule || !password) {
      return res.status(400).json({
        message: 'Matricule et mot de passe requis'
      });
    }

    // Rechercher l'utilisateur
    const user = await User.findOne({ matricule: matricule.trim() });
    if (!user) {
      return res.status(401).json({
        message: 'Matricule ou mot de passe incorrect'
      });
    }

    // Vérifier le mot de passe
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        message: 'Matricule ou mot de passe incorrect'
      });
    }

    // Mettre à jour le statut en ligne
    user.isOnline = true;
    user.lastSeen = new Date();
    await user.save();

    // Générer le token JWT
    const token = jwt.sign(
      { 
        userId: user._id,
        matricule: user.matricule,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.json({
      message: 'Connexion réussie',
      token,
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Erreur lors de la connexion:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Déconnexion
router.post('/logout', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (user) {
      user.isOnline = false;
      user.lastSeen = new Date();
      await user.save();
    }

    res.json({
      message: 'Déconnexion réussie'
    });

  } catch (error) {
    console.error('Erreur lors de la déconnexion:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Vérification du token
router.get('/verify', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    res.json({
      message: 'Token valide',
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Erreur lors de la vérification:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Inscription (pour les administrateurs)
router.post('/register', auth, async (req, res) => {
  try {
    // Vérifier que l'utilisateur est admin
    const currentUser = await User.findById(req.user.userId);
    if (currentUser.role !== 'admin') {
      return res.status(403).json({
        message: 'Accès refusé. Seuls les administrateurs peuvent créer des comptes.'
      });
    }

    const {
      matricule,
      email,
      password,
      firstName,
      lastName,
      role,
      department,
      level,
      specialization
    } = req.body;

    // Validation des données
    if (!matricule || !email || !password || !firstName || !lastName || !role || !department) {
      return res.status(400).json({
        message: 'Tous les champs obligatoires doivent être remplis'
      });
    }

    // Vérifier si l'utilisateur existe déjà
    const existingUser = await User.findOne({
      $or: [{ matricule }, { email }]
    });

    if (existingUser) {
      return res.status(409).json({
        message: 'Un utilisateur avec ce matricule ou cet email existe déjà'
      });
    }

    // Créer le nouvel utilisateur
    const newUser = new User({
      matricule,
      email,
      password,
      firstName,
      lastName,
      role,
      department,
      level: role === 'student' ? level : undefined,
      specialization: role === 'teacher' ? specialization : undefined
    });

    await newUser.save();

    res.status(201).json({
      message: 'Utilisateur créé avec succès',
      user: newUser.toPublicJSON()
    });

  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Changement de mot de passe
router.put('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: 'Mot de passe actuel et nouveau mot de passe requis'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        message: 'Le nouveau mot de passe doit contenir au moins 6 caractères'
      });
    }

    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    // Vérifier le mot de passe actuel
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(401).json({
        message: 'Mot de passe actuel incorrect'
      });
    }

    // Mettre à jour le mot de passe
    user.password = newPassword;
    await user.save();

    res.json({
      message: 'Mot de passe modifié avec succès'
    });

  } catch (error) {
    console.error('Erreur lors du changement de mot de passe:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Bannir un utilisateur (administrateurs et enseignants seulement)
router.post('/admin/ban-user', auth, async (req, res) => {
  try {
    const { userId, courseId, reason } = req.body;

    // Vérifier les permissions
    const currentUser = await User.findById(req.user.userId);
    if (currentUser.role !== 'admin' && currentUser.role !== 'teacher') {
      return res.status(403).json({
        message: 'Accès refusé. Seuls les administrateurs et enseignants peuvent bannir des utilisateurs.'
      });
    }

    // Vérifier que l'utilisateur à bannir existe
    const userToBan = await User.findById(userId);
    if (!userToBan) {
      return res.status(404).json({
        message: 'Utilisateur à bannir non trouvé'
      });
    }

    // Vérifier que le cours existe
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    // Vérifier que l'utilisateur actuel est l'enseignant du cours (si c'est un enseignant)
    if (currentUser.role === 'teacher' && course.teacher.toString() !== req.user.userId) {
      return res.status(403).json({
        message: 'Vous n\'êtes pas l\'enseignant de ce cours'
      });
    }

    // Ajouter le bannissement à l'utilisateur
    const banEntry = {
      courseId,
      bannedBy: req.user.userId,
      reason: reason || 'Comportement inapproprié',
      bannedAt: new Date()
    };

    userToBan.bans = userToBan.bans || [];
    userToBan.bans.push(banEntry);

    // Ajouter à la liste des utilisateurs bannis du cours
    course.bannedUsers = course.bannedUsers || [];
    course.bannedUsers.push({
      userId,
      bannedBy: req.user.userId,
      reason: reason || 'Comportement inapproprié',
      bannedAt: new Date()
    });

    await Promise.all([userToBan.save(), course.save()]);

    res.json({
      message: 'Utilisateur banni avec succès',
      ban: banEntry
    });

  } catch (error) {
    console.error('Erreur lors du bannissement:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Lever le bannissement d'un utilisateur (administrateurs et enseignants seulement)
router.post('/admin/unban-user', auth, async (req, res) => {
  try {
    const { userId, courseId } = req.body;

    // Vérifier les permissions
    const currentUser = await User.findById(req.user.userId);
    if (currentUser.role !== 'admin' && currentUser.role !== 'teacher') {
      return res.status(403).json({
        message: 'Accès refusé. Seuls les administrateurs et enseignants peuvent lever les bannissements.'
      });
    }

    // Vérifier que l'utilisateur existe
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    // Vérifier que le cours existe
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    // Vérifier que l'utilisateur actuel est l'enseignant du cours (si c'est un enseignant)
    if (currentUser.role === 'teacher' && course.teacher.toString() !== req.user.userId) {
      return res.status(403).json({
        message: 'Vous n\'êtes pas l\'enseignant de ce cours'
      });
    }

    // Retirer le bannissement de l'utilisateur
    if (user.bans) {
      user.bans = user.bans.filter(ban => ban.courseId.toString() !== courseId);
      await user.save();
    }

    // Retirer de la liste des utilisateurs bannis du cours
    if (course.bannedUsers) {
      course.bannedUsers = course.bannedUsers.filter(banned => banned.userId.toString() !== userId);
      await course.save();
    }

    res.json({
      message: 'Bannissement levé avec succès'
    });

  } catch (error) {
    console.error('Erreur lors du levage du bannissement:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Terminer une session (administrateurs et enseignants seulement)
router.post('/admin/end-session', auth, async (req, res) => {
  try {
    const { courseId } = req.body;

    // Vérifier les permissions
    const currentUser = await User.findById(req.user.userId);
    if (currentUser.role !== 'admin' && currentUser.role !== 'teacher') {
      return res.status(403).json({
        message: 'Accès refusé. Seuls les administrateurs et enseignants peuvent terminer des sessions.'
      });
    }

    // Vérifier que le cours existe
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    // Vérifier que l'utilisateur actuel est l'enseignant du cours (si c'est un enseignant)
    if (currentUser.role === 'teacher' && course.teacher.toString() !== req.user.userId) {
      return res.status(403).json({
        message: 'Vous n\'êtes pas l\'enseignant de ce cours'
      });
    }

    // Trouver et terminer la session active
    const activeSessionIndex = course.sessions.findIndex(session => session.isLive);
    if (activeSessionIndex === -1) {
      return res.status(404).json({
        message: 'Aucune session active trouvée'
      });
    }

    course.sessions[activeSessionIndex].isLive = false;
    course.sessions[activeSessionIndex].endedAt = new Date();

    await course.save();

    res.json({
      message: 'Session terminée avec succès',
      session: course.sessions[activeSessionIndex]
    });

  } catch (error) {
    console.error('Erreur lors de la terminaison de la session:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

export default router;