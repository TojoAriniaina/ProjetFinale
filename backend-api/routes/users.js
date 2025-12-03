import express from 'express';
import User from '../models/User.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Obtenir le profil de l'utilisateur connecté
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId)
      .populate('enrolledCourses', 'title teacher')
      .select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    res.json({
      message: 'Profil récupéré avec succès',
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Erreur lors de la récupération du profil:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Mettre à jour le profil
router.put('/profile', auth, async (req, res) => {
  try {
    const allowedUpdates = ['firstName', 'lastName', 'bio', 'preferences'];
    const updates = {};

    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({
        message: 'Utilisateur non trouvé'
      });
    }

    res.json({
      message: 'Profil mis à jour avec succès',
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour du profil:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Obtenir la liste des utilisateurs en ligne
router.get('/online', auth, async (req, res) => {
  try {
    const onlineUsers = await User.find({ 
      isOnline: true,
      _id: { $ne: req.user.userId } // Exclure l'utilisateur actuel
    })
    .select('firstName lastName matricule role department isOnline lastSeen')
    .sort({ lastSeen: -1 });

    res.json({
      message: 'Utilisateurs en ligne récupérés avec succès',
      users: onlineUsers.map(user => user.toPublicJSON())
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des utilisateurs en ligne:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Rechercher des utilisateurs
router.get('/search', auth, async (req, res) => {
  try {
    const { query, role, department } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        message: 'La recherche doit contenir au moins 2 caractères'
      });
    }

    let filter = {
      $or: [
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { matricule: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } }
      ]
    };

    if (role) {
      filter.role = role;
    }

    if (department) {
      filter.department = department;
    }

    const users = await User.find(filter)
      .select('-password')
      .limit(20)
      .sort({ firstName: 1, lastName: 1 });

    res.json({
      message: 'Recherche effectuée avec succès',
      users: users.map(user => user.toPublicJSON())
    });

  } catch (error) {
    console.error('Erreur lors de la recherche d\'utilisateurs:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Obtenir les statistiques des utilisateurs (admin seulement)
router.get('/stats', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (user.role !== 'admin') {
      return res.status(403).json({
        message: 'Accès réservé aux administrateurs'
      });
    }

    const stats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
          online: {
            $sum: {
              $cond: [{ $eq: ['$isOnline', true] }, 1, 0]
            }
          }
        }
      }
    ]);

    const totalUsers = await User.countDocuments();
    const onlineUsers = await User.countDocuments({ isOnline: true });

    res.json({
      message: 'Statistiques récupérées avec succès',
      stats: {
        total: totalUsers,
        online: onlineUsers,
        byRole: stats
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des statistiques:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Mettre à jour le statut en ligne
router.put('/status', auth, async (req, res) => {
  try {
    const { isOnline } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.userId,
      { 
        isOnline: isOnline !== undefined ? isOnline : true,
        lastSeen: new Date()
      },
      { new: true }
    ).select('-password');

    res.json({
      message: 'Statut mis à jour avec succès',
      user: user.toPublicJSON()
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour du statut:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

export default router;