import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Message from '../models/Message.js';
import Session from '../models/Session.js';

// Stockage des connexions actives
const activeConnections = new Map();
const activeSessions = new Map();

const socketHandler = (io) => {
  // Middleware d'authentification pour Socket.IO
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error('Token manquant'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select('-password');
      
      if (!user) {
        return next(new Error('Utilisateur non trouvé'));
      }

      socket.userId = user._id.toString();
      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentification échouée'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`✅ Utilisateur connecté: ${socket.user.firstName} ${socket.user.lastName} (${socket.userId})`);

    // Ajouter la connexion à la liste active
    activeConnections.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      joinedAt: new Date()
    });

    // Mettre à jour le statut en ligne
    updateUserOnlineStatus(socket.userId, true);

    // Rejoindre une salle de cours
    socket.on('join-course', async (courseId) => {
      try {
        socket.join(`course-${courseId}`);
        socket.currentCourse = courseId;

        console.log(`👥 ${socket.user.firstName} a rejoint le cours ${courseId}`);

        // Notifier les autres participants
        socket.to(`course-${courseId}`).emit('user-joined', {
          user: {
            _id: socket.userId,
            firstName: socket.user.firstName,
            lastName: socket.user.lastName,
            role: socket.user.role
          },
          timestamp: new Date()
        });

        // Envoyer la liste des participants connectés
        const participants = await getParticipantsInCourse(courseId, socket.user);
        socket.emit('participants-list', participants);

      } catch (error) {
        console.error('Erreur lors de la connexion au cours:', error);
        socket.emit('error', { message: 'Erreur lors de la connexion au cours' });
      }
    });

    // Quitter une salle de cours
    socket.on('leave-course', (courseId) => {
      socket.leave(`course-${courseId}`);
      socket.to(`course-${courseId}`).emit('user-left', {
        user: {
          _id: socket.userId,
          firstName: socket.user.firstName,
          lastName: socket.user.lastName
        },
        timestamp: new Date()
      });
      
      console.log(`👋 ${socket.user.firstName} a quitté le cours ${courseId}`);
    });

    // Gestion des messages de chat
    socket.on('send-message', async (data) => {
      try {
        const { courseId, content, recipient, isPrivate = false } = data;

        // Créer le message en base de données
        const newMessage = new Message({
          sender: socket.userId,
          recipient: isPrivate ? recipient : null,
          course: courseId,
          content,
          isPrivate
        });

        await newMessage.save();
        await newMessage.populate([
          { path: 'sender', select: 'firstName lastName matricule role' },
          { path: 'recipient', select: 'firstName lastName matricule role' }
        ]);

        if (isPrivate && recipient) {
          // Message privé - envoyer seulement à l'expéditeur et au destinataire
          const recipientConnection = activeConnections.get(recipient);
          if (recipientConnection) {
            io.to(recipientConnection.socketId).emit('new-message', newMessage);
          }
          socket.emit('new-message', newMessage);
        } else {
          // Message public - envoyer à tous les participants du cours
          io.to(`course-${courseId}`).emit('new-message', newMessage);
        }

      } catch (error) {
        console.error('Erreur lors de l\'envoi du message:', error);
        socket.emit('error', { message: 'Erreur lors de l\'envoi du message' });
      }
    });

    // Gestion des présentations
    socket.on('start-presentation', async (data) => {
      try {
        const { courseId, presentationData } = data;
        
        // Vérifier que l'utilisateur est enseignant
        if (socket.user.role !== 'teacher') {
          socket.emit('error', { message: 'Seuls les enseignants peuvent démarrer une présentation' });
          return;
        }

        // Créer ou mettre à jour la session
        let session = activeSessions.get(courseId);
        if (!session) {
          session = {
            courseId,
            teacher: socket.userId,
            presentation: presentationData,
            currentSlide: 0,
            participants: new Set(),
            startTime: new Date()
          };
          activeSessions.set(courseId, session);
        } else {
          session.presentation = presentationData;
          session.currentSlide = 0;
        }

        // Notifier tous les participants
        io.to(`course-${courseId}`).emit('presentation-started', {
          presentation: presentationData,
          currentSlide: 0,
          teacher: {
            _id: socket.userId,
            firstName: socket.user.firstName,
            lastName: socket.user.lastName
          }
        });

        console.log(`📊 Présentation démarrée dans le cours ${courseId}`);

      } catch (error) {
        console.error('Erreur lors du démarrage de la présentation:', error);
        socket.emit('error', { message: 'Erreur lors du démarrage de la présentation' });
      }
    });

    // Navigation dans les slides
    socket.on('change-slide', (data) => {
      try {
        const { courseId, slideIndex } = data;
        
        // Vérifier que l'utilisateur est enseignant
        if (socket.user.role !== 'teacher') {
          return;
        }

        const session = activeSessions.get(courseId);
        if (session) {
          session.currentSlide = slideIndex;
          
          // Synchroniser avec tous les participants
          socket.to(`course-${courseId}`).emit('slide-changed', {
            slideIndex,
            timestamp: new Date()
          });
        }

      } catch (error) {
        console.error('Erreur lors du changement de slide:', error);
      }
    });

    // Gestion de l'audio/vidéo (WebRTC signaling)
    socket.on('webrtc-offer', (data) => {
      const { targetUserId, offer } = data;
      const targetConnection = activeConnections.get(targetUserId);
      
      if (targetConnection) {
        io.to(targetConnection.socketId).emit('webrtc-offer', {
          fromUserId: socket.userId,
          offer
        });
      }
    });

    socket.on('webrtc-answer', (data) => {
      const { targetUserId, answer } = data;
      const targetConnection = activeConnections.get(targetUserId);
      
      if (targetConnection) {
        io.to(targetConnection.socketId).emit('webrtc-answer', {
          fromUserId: socket.userId,
          answer
        });
      }
    });

    socket.on('webrtc-ice-candidate', (data) => {
      const { targetUserId, candidate } = data;
      const targetConnection = activeConnections.get(targetUserId);
      
      if (targetConnection) {
        io.to(targetConnection.socketId).emit('webrtc-ice-candidate', {
          fromUserId: socket.userId,
          candidate
        });
      }
    });

    // Gestion de l'état audio/vidéo
    socket.on('toggle-audio', (data) => {
      const { courseId, enabled } = data;
      socket.to(`course-${courseId}`).emit('user-audio-toggled', {
        userId: socket.userId,
        enabled,
        user: {
          firstName: socket.user.firstName,
          lastName: socket.user.lastName
        }
      });
    });

    socket.on('toggle-video', (data) => {
      const { courseId, enabled } = data;
      socket.to(`course-${courseId}`).emit('user-video-toggled', {
        userId: socket.userId,
        enabled,
        user: {
          firstName: socket.user.firstName,
          lastName: socket.user.lastName
        }
      });
    });

    // Indicateur de frappe
    socket.on('typing-start', (data) => {
      const { courseId, recipient } = data;
      if (recipient) {
        const targetConnection = activeConnections.get(recipient);
        if (targetConnection) {
          io.to(targetConnection.socketId).emit('user-typing', {
            userId: socket.userId,
            user: socket.user
          });
        }
      } else {
        socket.to(`course-${courseId}`).emit('user-typing', {
          userId: socket.userId,
          user: socket.user
        });
      }
    });

    socket.on('typing-stop', (data) => {
      const { courseId, recipient } = data;
      if (recipient) {
        const targetConnection = activeConnections.get(recipient);
        if (targetConnection) {
          io.to(targetConnection.socketId).emit('user-stopped-typing', {
            userId: socket.userId
          });
        }
      } else {
        socket.to(`course-${courseId}`).emit('user-stopped-typing', {
          userId: socket.userId
        });
      }
    });

    // Rejoindre une session de cours
    socket.on('join-session', async (data) => {
      try {
        const { courseId, sessionId } = data;

        // Vérifier que l'utilisateur est dans le bon cours
        if (socket.currentCourse !== courseId) {
          socket.emit('error', { message: 'Vous devez d\'abord rejoindre le cours' });
          return;
        }

        // Ajouter l'utilisateur aux participants de la session
        const session = activeSessions.get(courseId);
        if (session && session.participants) {
          session.participants.add(socket.userId);

          // Notifier les autres participants
          socket.to(`course-${courseId}`).emit('user-joined-session', {
            user: {
              _id: socket.userId,
              firstName: socket.user.firstName,
              lastName: socket.user.lastName,
              role: socket.user.role
            },
            sessionId,
            timestamp: new Date()
          });

          // Envoyer les informations de session à l'utilisateur
          socket.emit('session-joined', {
            session: session,
            participants: Array.from(session.participants).map(userId => {
              const connection = activeConnections.get(userId);
              return connection ? {
                _id: userId,
                firstName: connection.user.firstName,
                lastName: connection.user.lastName,
                role: connection.user.role
              } : null;
            }).filter(Boolean)
          });
        }

      } catch (error) {
        console.error('Erreur lors de la connexion à la session:', error);
        socket.emit('error', { message: 'Erreur lors de la connexion à la session' });
      }
    });

    // Quitter une session de cours
    socket.on('leave-session', (data) => {
      try {
        const { courseId } = data;

        const session = activeSessions.get(courseId);
        if (session && session.participants) {
          session.participants.delete(socket.userId);

          socket.to(`course-${courseId}`).emit('user-left-session', {
            user: {
              _id: socket.userId,
              firstName: socket.user.firstName,
              lastName: socket.user.lastName
            },
            timestamp: new Date()
          });
        }

      } catch (error) {
        console.error('Erreur lors de la déconnexion de la session:', error);
      }
    });

    // Écouter les événements de session de cours
    socket.on('course-session-started', (data) => {
      console.log('📚 Course session started:', data);
      // Cet événement est émis par le serveur, pas par le client
    });

    socket.on('course-session-ended', (data) => {
      console.log('🏁 Course session ended:', data);
      // Cet événement est émis par le serveur, pas par le client
    });

    // Gestion des contrôles administratifs
    socket.on('mute-all', (data) => {
      const { courseId, mutedBy } = data;

      // Vérifier que l'utilisateur est enseignant
      if (socket.user.role !== 'teacher') {
        socket.emit('error', { message: 'Seuls les enseignants peuvent contrôler les micros' });
        return;
      }

      socket.to(`course-${courseId}`).emit('all-muted', {
        mutedBy: {
          _id: socket.userId,
          firstName: socket.user.firstName,
          lastName: socket.user.lastName
        },
        timestamp: new Date()
      });
    });

    socket.on('unmute-all', (data) => {
      const { courseId, unmutedBy } = data;

      // Vérifier que l'utilisateur est enseignant
      if (socket.user.role !== 'teacher') {
        socket.emit('error', { message: 'Seuls les enseignants peuvent contrôler les micros' });
        return;
      }

      socket.to(`course-${courseId}`).emit('all-unmuted', {
        unmutedBy: {
          _id: socket.userId,
          firstName: socket.user.firstName,
          lastName: socket.user.lastName
        },
        timestamp: new Date()
      });
    });

    socket.on('user-banned', async (data) => {
      console.log('🚫 User banned:', data);

      try {
        // Vérifier que l'utilisateur qui bannit a les permissions
        if (socket.user.role !== 'teacher' && socket.user.role !== 'admin') {
          socket.emit('error', { message: 'Permissions insuffisantes pour bannir un utilisateur' });
          return;
        }

        // Vérifier que l'utilisateur à bannir existe
        const bannedUser = await User.findById(data.userId);
        if (!bannedUser) {
          socket.emit('error', { message: 'Utilisateur à bannir introuvable' });
          return;
        }

        // Vérifier que l'utilisateur banni fait partie du cours
        const Course = (await import('../models/Course.js')).default;
        const course = await Course.findById(data.courseId);
        if (!course) {
          socket.emit('error', { message: 'Cours introuvable' });
          return;
        }

        // Vérifier que l'utilisateur qui bannit est bien l'enseignant du cours
        if (socket.user.role === 'teacher' && course.teacher.toString() !== socket.user._id.toString()) {
          socket.emit('error', { message: 'Seul l\'enseignant du cours peut bannir des utilisateurs' });
          return;
        }

        // Forcer la déconnexion de l'utilisateur banni
        const bannedSocketId = activeConnections.get(data.userId)?.socketId;
        if (bannedSocketId) {
          const bannedSocket = io.sockets.sockets.get(bannedSocketId);
          if (bannedSocket) {
            bannedSocket.emit('force-disconnect', {
              reason: 'Vous avez été banni de cette session de cours',
              bannedBy: socket.user.firstName + ' ' + socket.user.lastName
            });
            bannedSocket.disconnect(true);
          }
        }

        // Notifier les autres participants
        socket.to(`course-${data.courseId}`).emit('user-banned', {
          userId: data.userId,
          userName: bannedUser.firstName + ' ' + bannedUser.lastName,
          bannedBy: socket.user.firstName + ' ' + socket.user.lastName,
          timestamp: new Date()
        });

        console.log(`✅ User ${bannedUser.firstName} ${bannedUser.lastName} banned from course ${course.title}`);

      } catch (error) {
        console.error('❌ Error banning user:', error);
        socket.emit('error', { message: 'Erreur lors du bannissement de l\'utilisateur' });
      }
    });

    socket.on('session-ended', (data) => {
      const { courseId, endedBy } = data;

      // Vérifier que l'utilisateur est enseignant ou admin
      if (socket.user.role !== 'teacher' && socket.user.role !== 'admin') {
        socket.emit('error', { message: 'Seuls les enseignants et administrateurs peuvent terminer des sessions' });
        return;
      }

      // Notifier tous les participants
      io.to(`course-${courseId}`).emit('session-ended-notification', {
        courseId,
        endedBy: {
          _id: socket.userId,
          firstName: socket.user.firstName,
          lastName: socket.user.lastName
        },
        timestamp: new Date()
      });

      // Nettoyer la session active
      activeSessions.delete(courseId);
    });

    // Déconnexion
    socket.on('disconnect', () => {
      console.log(`❌ Utilisateur déconnecté: ${socket.user.firstName} ${socket.user.lastName}`);

      // Retirer de la liste des connexions actives
      activeConnections.delete(socket.userId);

      // Retirer des sessions actives
      activeSessions.forEach((session, courseId) => {
        if (session.participants) {
          session.participants.delete(socket.userId);
        }
      });

      // Mettre à jour le statut hors ligne
      updateUserOnlineStatus(socket.userId, false);

      // Notifier les autres participants si dans un cours
      if (socket.currentCourse) {
        socket.to(`course-${socket.currentCourse}`).emit('user-left', {
          user: {
            _id: socket.userId,
            firstName: socket.user.firstName,
            lastName: socket.user.lastName
          },
          timestamp: new Date()
        });
      }
    });
  });

  // Fonctions utilitaires
  async function getParticipantsInCourse(courseId, requestingUser) {
    const participants = [];

    // Inclure tous les utilisateurs connectés qui sont dans le cours
    // ou qui sont enseignants du cours
    for (const [userId, connection] of activeConnections.entries()) {
      const user = connection.user;

      // Vérifier si l'utilisateur est dans la room du cours
      const isInCourseRoom = io.sockets.adapter.rooms.get(`course-${courseId}`)?.has(connection.socketId);

      // Vérifier si l'utilisateur est enseignant du cours
      const isTeacherOfCourse = user.role === 'teacher' && user.courses?.includes(courseId);

      // Inclure l'utilisateur s'il est dans la room ou s'il est enseignant
      if (isInCourseRoom || isTeacherOfCourse) {
        participants.push({
          _id: userId,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          isOnline: true,
          isTeacher: user.role === 'teacher'
        });
      }
    }

    // Pour les enseignants, inclure aussi les étudiants inscrits au cours
    // même s'ils ne sont pas encore connectés
    if (requestingUser?.role === 'teacher') {
      try {
        const Course = (await import('../models/Course.js')).default;
        const course = await Course.findById(courseId).populate('enrolledStudents.student', 'firstName lastName role');

        if (course) {
          course.enrolledStudents.forEach(enrollment => {
            const student = enrollment.student;
            const isAlreadyInList = participants.some(p => p._id === student._id.toString());

            if (!isAlreadyInList) {
              participants.push({
                _id: student._id.toString(),
                firstName: student.firstName,
                lastName: student.lastName,
                role: student.role || 'student',
                isOnline: false,
                isTeacher: false
              });
            }
          });
        }
      } catch (error) {
        console.error('Erreur lors de la récupération des étudiants inscrits:', error);
      }
    }

    return participants;
  }

  async function updateUserOnlineStatus(userId, isOnline) {
    try {
      await User.findByIdAndUpdate(userId, {
        isOnline,
        lastSeen: new Date()
      });
    } catch (error) {
      console.error('Erreur lors de la mise à jour du statut:', error);
    }
  }
};

export default socketHandler;