import express from 'express';
import Message from '../models/Message.js';
import User from '../models/User.js';
import Course from '../models/Course.js';
import { auth } from '../middleware/auth.js';

const router = express.Router();

// Obtenir les messages d'un cours
router.get('/course/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;
    const { isPrivate, recipient, page = 1, limit = 50 } = req.query;

    // Vérifier que l'utilisateur a accès au cours
    // Essayer de trouver par ObjectId d'abord, puis par courseId
    let course = await Course.findById(courseId);
    if (!course) {
      course = await Course.findOne({ courseId: courseId });
    }

    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    const user = await User.findById(req.user.userId);
    const isTeacher = course.teacher.toString() === req.user.userId;
    const isEnrolled = course.enrolledStudents.some(
      enrollment => enrollment.student.toString() === req.user.userId
    );

    if (!isTeacher && !isEnrolled && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Accès non autorisé à ce cours'
      });
    }

    // Construire le filtre pour les messages
    let filter = { course: courseId };

    if (isPrivate === 'true') {
      // Messages privés : soit envoyés par l'utilisateur, soit reçus par lui
      filter.$or = [
        { sender: req.user.userId, isPrivate: true },
        { recipient: req.user.userId, isPrivate: true }
      ];

      if (recipient) {
        // Messages privés avec un utilisateur spécifique
        filter.$or = [
          { sender: req.user.userId, recipient: recipient, isPrivate: true },
          { sender: recipient, recipient: req.user.userId, isPrivate: true }
        ];
      }
    } else {
      // Messages publics seulement
      filter.isPrivate = false;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const messages = await Message.find(filter)
      .populate('sender', 'firstName lastName matricule role')
      .populate('recipient', 'firstName lastName matricule role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    // Marquer les messages comme lus
    if (isPrivate === 'true') {
      await Message.updateMany(
        {
          course: courseId,
          recipient: req.user.userId,
          isRead: false
        },
        {
          $set: { isRead: true },
          $push: {
            readBy: {
              user: req.user.userId,
              readAt: new Date()
            }
          }
        }
      );
    }

    res.json({
      message: 'Messages récupérés avec succès',
      messages: messages.reverse(), // Inverser pour avoir les plus anciens en premier
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        hasMore: messages.length === parseInt(limit)
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des messages:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Envoyer un message
router.post('/send', auth, async (req, res) => {
  try {
    const { courseId, content, recipient, type = 'text', isPrivate = false } = req.body;

    // Validation des données
    if (!courseId || !content) {
      return res.status(400).json({
        message: 'ID du cours et contenu requis'
      });
    }

    if (content.length > 1000) {
      return res.status(400).json({
        message: 'Le message ne peut pas dépasser 1000 caractères'
      });
    }

    // Vérifier l'accès au cours
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    const user = await User.findById(req.user.userId);
    const isTeacher = course.teacher.toString() === req.user.userId;
    const isEnrolled = course.enrolledStudents.some(
      enrollment => enrollment.student.toString() === req.user.userId
    );

    if (!isTeacher && !isEnrolled && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Accès non autorisé à ce cours'
      });
    }

    // Vérifier le destinataire pour les messages privés
    if (isPrivate && recipient) {
      const recipientUser = await User.findById(recipient);
      if (!recipientUser) {
        return res.status(404).json({
          message: 'Destinataire non trouvé'
        });
      }

      // Vérifier que le destinataire a accès au cours
      const recipientIsTeacher = course.teacher.toString() === recipient;
      const recipientIsEnrolled = course.enrolledStudents.some(
        enrollment => enrollment.student.toString() === recipient
      );

      if (!recipientIsTeacher && !recipientIsEnrolled) {
        return res.status(403).json({
          message: 'Le destinataire n\'a pas accès à ce cours'
        });
      }
    }

    // Créer le message
    const newMessage = new Message({
      sender: req.user.userId,
      recipient: isPrivate ? recipient : null,
      course: courseId,
      content,
      type,
      isPrivate
    });

    await newMessage.save();
    await newMessage.populate([
      { path: 'sender', select: 'firstName lastName matricule role' },
      { path: 'recipient', select: 'firstName lastName matricule role' }
    ]);

    res.status(201).json({
      message: 'Message envoyé avec succès',
      messageData: newMessage
    });

  } catch (error) {
    console.error('Erreur lors de l\'envoi du message:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Marquer un message comme lu
router.put('/:messageId/read', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({
        message: 'Message non trouvé'
      });
    }

    // Vérifier que l'utilisateur est le destinataire
    if (message.recipient && message.recipient.toString() !== req.user.userId) {
      return res.status(403).json({
        message: 'Vous ne pouvez marquer comme lu que vos propres messages'
      });
    }

    // Marquer comme lu
    message.isRead = true;
    
    // Ajouter à la liste des lecteurs si pas déjà présent
    const alreadyRead = message.readBy.some(
      read => read.user.toString() === req.user.userId
    );

    if (!alreadyRead) {
      message.readBy.push({
        user: req.user.userId,
        readAt: new Date()
      });
    }

    await message.save();

    res.json({
      message: 'Message marqué comme lu'
    });

  } catch (error) {
    console.error('Erreur lors du marquage comme lu:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Obtenir le nombre de messages non lus
router.get('/unread-count/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;

    // Essayer de trouver par ObjectId d'abord, puis par courseId
    let course = await Course.findById(courseId);
    if (!course) {
      course = await Course.findOne({ courseId: courseId });
    }

    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    const unreadCount = await Message.countDocuments({
      course: course._id,
      recipient: req.user.userId,
      isRead: false
    });

    res.json({
      message: 'Nombre de messages non lus récupéré',
      unreadCount
    });

  } catch (error) {
    console.error('Erreur lors de la récupération du nombre de messages non lus:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Supprimer un message
router.delete('/:messageId', auth, async (req, res) => {
  try {
    const message = await Message.findById(req.params.messageId);

    if (!message) {
      return res.status(404).json({
        message: 'Message non trouvé'
      });
    }

    // Vérifier que l'utilisateur est l'expéditeur ou un admin
    const user = await User.findById(req.user.userId);
    if (message.sender.toString() !== req.user.userId && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Vous ne pouvez supprimer que vos propres messages'
      });
    }

    await Message.findByIdAndDelete(req.params.messageId);

    res.json({
      message: 'Message supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur lors de la suppression du message:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

export default router;