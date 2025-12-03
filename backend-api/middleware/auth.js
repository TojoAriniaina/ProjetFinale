import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const auth = async (req, res, next) => {
  try {
    // Récupérer le token depuis l'header Authorization
    const authHeader = req.header('Authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        message: 'Accès refusé. Token manquant ou invalide.'
      });
    }

    const token = authHeader.substring(7); // Enlever 'Bearer '

    // Vérifier le token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Vérifier que l'utilisateur existe toujours
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        message: 'Token invalide. Utilisateur non trouvé.'
      });
    }

    // Ajouter les informations de l'utilisateur à la requête
    req.user = {
      userId: decoded.userId,
      matricule: decoded.matricule,
      role: decoded.role
    };

    next();

  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        message: 'Token invalide.'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        message: 'Token expiré. Veuillez vous reconnecter.'
      });
    }

    console.error('Erreur d\'authentification:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
};

// Middleware pour vérifier les rôles
const authorize = (...roles) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          message: 'Authentification requise'
        });
      }

      const user = await User.findById(req.user.userId);
      
      if (!user || !roles.includes(user.role)) {
        return res.status(403).json({
          message: 'Accès refusé. Permissions insuffisantes.'
        });
      }

      next();
    } catch (error) {
      console.error('Erreur d\'autorisation:', error);
      res.status(500).json({
        message: 'Erreur interne du serveur'
      });
    }
  };
};

export { auth, authorize };