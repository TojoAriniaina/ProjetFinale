import express from 'express';
import Course from '../models/Course.js';
import User from '../models/User.js';
import Presentation from '../models/Presentation.js';
import { auth } from '../middleware/auth.js';
import multer from 'multer';

const router = express.Router();

// Configuration de multer pour l'upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/presentations/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// Obtenir tous les cours actifs
router.get('/', auth, async (req, res) => {
  try {
    const { department, level, search } = req.query;
    
    // Construire le filtre
    let filter = { isActive: true };
    
    if (department) {
      filter.department = department;
    }
    
    if (level) {
      filter.level = level;
    }
    
    if (search) {
      filter.$text = { $search: search };
    }

    const courses = await Course.find(filter)
      .populate('teacher', 'firstName lastName email specialization')
      .sort({ createdAt: -1 });

    res.json({
      message: 'Cours récupérés avec succès',
      courses
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des cours:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Obtenir un cours spécifique
router.get('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('teacher', 'firstName lastName email specialization')
      .populate('enrolledStudents.student', 'firstName lastName matricule');

    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    res.json({
      message: 'Cours récupéré avec succès',
      course
    });

  } catch (error) {
    console.error('Erreur lors de la récupération du cours:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Créer un nouveau cours (enseignants seulement)
router.post('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (user.role !== 'teacher' && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Seuls les enseignants peuvent créer des cours'
      });
    }

    const {
      title,
      description,
      content,
      department,
      level,
      credits,
      duration,
      objectives,
      prerequisites,
      startDate,
      endDate
    } = req.body;

    // Validation des données
    if (!title || !description || !content || !department || !level || !credits || !duration) {
      return res.status(400).json({
        message: 'Tous les champs obligatoires doivent être remplis'
      });
    }

    const newCourse = new Course({
      title,
      description,
      content,
      teacher: req.user.userId,
      department,
      level,
      credits,
      duration,
      objectives: objectives || [],
      prerequisites: prerequisites || [],
      startDate: startDate || new Date(),
      endDate
    });

    await newCourse.save();
    await newCourse.populate('teacher', 'firstName lastName email specialization');

    res.status(201).json({
      message: 'Cours créé avec succès',
      course: newCourse
    });

  } catch (error) {
    console.error('Erreur lors de la création du cours:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Mettre à jour un cours
router.put('/:id', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    const user = await User.findById(req.user.userId);
    
    // Vérifier les permissions
    if (user.role !== 'admin' && course.teacher.toString() !== req.user.userId) {
      return res.status(403).json({
        message: 'Vous n\'avez pas l\'autorisation de modifier ce cours'
      });
    }

    const allowedUpdates = [
      'title', 'description', 'content', 'department', 'level', 
      'credits', 'duration', 'objectives', 'prerequisites', 
      'startDate', 'endDate', 'isActive'
    ];

    const updates = {};
    Object.keys(req.body).forEach(key => {
      if (allowedUpdates.includes(key)) {
        updates[key] = req.body[key];
      }
    });

    const updatedCourse = await Course.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).populate('teacher', 'firstName lastName email specialization');

    res.json({
      message: 'Cours mis à jour avec succès',
      course: updatedCourse
    });

  } catch (error) {
    console.error('Erreur lors de la mise à jour du cours:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Inscription à un cours (étudiants)
router.post('/:id/enroll', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (user.role !== 'student') {
      return res.status(403).json({
        message: 'Seuls les étudiants peuvent s\'inscrire aux cours'
      });
    }

    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    if (!course.isActive) {
      return res.status(400).json({
        message: 'Ce cours n\'est pas disponible pour l\'inscription'
      });
    }

    // Vérifier si l'étudiant est déjà inscrit
    const isAlreadyEnrolled = course.enrolledStudents.some(
      enrollment => enrollment.student.toString() === req.user.userId
    );

    if (isAlreadyEnrolled) {
      return res.status(409).json({
        message: 'Vous êtes déjà inscrit à ce cours'
      });
    }

    // Ajouter l'étudiant au cours
    course.enrolledStudents.push({
      student: req.user.userId,
      enrolledAt: new Date(),
      progress: 0
    });

    // Ajouter le cours à la liste des cours de l'étudiant
    user.enrolledCourses.push(course._id);

    await Promise.all([course.save(), user.save()]);

    res.json({
      message: 'Inscription réussie',
      course: {
        _id: course._id,
        title: course.title,
        teacher: course.teacher
      }
    });

  } catch (error) {
    console.error('Erreur lors de l\'inscription:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Désinscrire d'un cours
router.delete('/:id/unenroll', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    const course = await Course.findById(req.params.id);
    
    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    // Retirer l'étudiant du cours
    course.enrolledStudents = course.enrolledStudents.filter(
      enrollment => enrollment.student.toString() !== req.user.userId
    );

    // Retirer le cours de la liste des cours de l'étudiant
    user.enrolledCourses = user.enrolledCourses.filter(
      courseId => courseId.toString() !== req.params.id
    );

    await Promise.all([course.save(), user.save()]);

    res.json({
      message: 'Désinscription réussie'
    });

  } catch (error) {
    console.error('Erreur lors de la désinscription:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Obtenir les cours d'un enseignant
router.get('/teacher/my-courses', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    
    if (user.role !== 'teacher') {
      return res.status(403).json({
        message: 'Accès réservé aux enseignants'
      });
    }

    const courses = await Course.find({ teacher: req.user.userId })
      .populate('enrolledStudents.student', 'firstName lastName matricule')
      .sort({ createdAt: -1 });

    res.json({
      message: 'Cours récupérés avec succès',
      courses
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des cours:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Obtenir les cours d'un étudiant
router.get('/student/my-courses', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).populate({
      path: 'enrolledCourses',
      populate: {
        path: 'teacher',
        select: 'firstName lastName email'
      }
    });

    if (user.role !== 'student') {
      return res.status(403).json({
        message: 'Accès réservé aux étudiants'
      });
    }

    res.json({
      message: 'Cours récupérés avec succès',
      courses: user.enrolledCourses
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des cours:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Upload d'une présentation
router.post('/upload-presentation', auth, upload.single('presentation'), async (req, res) => {
  try {
    const { courseId, name, type } = req.body;

    // Vérifier si un fichier a été uploadé
    if (!req.file) {
      return res.status(400).json({
        message: 'Aucun fichier n\'a été uploadé. Veuillez sélectionner un fichier de présentation.'
      });
    }

    // Vérifier si le nom du fichier est accessible
    if (!req.file.filename) {
      return res.status(500).json({
        message: 'Erreur lors de l\'upload du fichier. Le nom du fichier n\'est pas disponible.'
      });
    }

    const presentation = new Presentation({
      courseId,
      url: `/uploads/presentations/${req.file.filename}`,
      type,
      name,
      isActive: true,
      uploadedBy: req.user.userId // Correction: utiliser userId du token
    });

    await presentation.save();

    // Émettre l'événement Socket.io
    req.app.get('io').to(courseId).emit('newPresentation', presentation);

    res.json({
      success: true,
      message: 'Présentation uploadée avec succès',
      presentation
    });

  } catch (error) {
    console.error('Erreur lors de l\'upload de la présentation:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur lors de l\'upload de la présentation',
      error: error.message
    });
  }
});

// Récupérer la présentation active d'un cours
router.get('/:courseId/active-presentation', async (req, res) => {
  try {
    const courseId = req.params.courseId;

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

    const presentation = await Presentation.findOne({ courseId: course._id, isActive: true }).sort({ createdAt: -1 });
    if (presentation) {
      res.json({ presentation });
    } else {
      res.json({ presentation: null });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Vérifier le statut d'un cours (étudiants)
router.get('/:id/status', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate('teacher', 'firstName lastName email')
      .populate('enrolledStudents.student', 'firstName lastName matricule');

    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    // Vérifier si l'utilisateur est inscrit au cours
    const user = await User.findById(req.user.userId);
    const isEnrolled = course.enrolledStudents.some(
      enrollment => enrollment.student.toString() === req.user.userId
    );

    if (user.role === 'student' && !isEnrolled) {
      return res.status(403).json({
        message: 'Vous n\'êtes pas inscrit à ce cours'
      });
    }

    // Vérifier s'il y a une session active
    const activeSession = course.sessions.find(session => session.isLive);

    // Vérifier s'il y a une présentation active pour ce cours
    const activePresentation = await Presentation.findOne({
      courseId: course._id,
      isActive: true
    }).sort({ createdAt: -1 });

    // Les étudiants peuvent rejoindre si :
    // 1. Ils sont inscrits au cours
    // 2. Il y a une présentation active (même sans session démarrée)
    // 3. OU il y a une session active
    const canJoin = isEnrolled && (activePresentation || activeSession);

    const status = {
      course: {
        _id: course._id,
        title: course.title,
        description: course.description,
        teacher: course.teacher,
        isActive: course.isActive
      },
      isEnrolled,
      hasActiveSession: !!activeSession,
      activeSession: activeSession || null,
      hasPresentation: !!activePresentation,
      activePresentation: activePresentation || null,
      canJoin: canJoin,
      message: canJoin
        ? 'Le cours est en session avec une présentation, vous pouvez rejoindre'
        : !activePresentation
        ? 'En attente du téléchargement d\'une présentation par l\'enseignant'
        : 'En attente du démarrage de la session par l\'enseignant'
    };

    res.json({
      message: 'Statut du cours récupéré avec succès',
      status
    });

  } catch (error) {
    console.error('Erreur lors de la vérification du statut du cours:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Démarrer une session de cours (enseignants seulement)
router.post('/:id/start-session', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (user.role !== 'teacher' && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Seuls les enseignants peuvent démarrer des sessions'
      });
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    // Vérifier que l'utilisateur est l'enseignant du cours
    if (user.role !== 'admin' && course.teacher.toString() !== req.user.userId) {
      return res.status(403).json({
        message: 'Vous n\'êtes pas l\'enseignant de ce cours'
      });
    }

    const { title, description, duration } = req.body;

    // Validation des données
    if (!title || !description || !duration) {
      return res.status(400).json({
        message: 'Titre, description et durée sont requis'
      });
    }

    // Vérifier s'il y a déjà une session active
    const existingActiveSession = course.sessions.find(session => session.isLive);
    if (existingActiveSession) {
      return res.status(409).json({
        message: 'Une session est déjà active pour ce cours'
      });
    }

    // Créer la nouvelle session
    const newSession = {
      title,
      description,
      scheduledAt: new Date(),
      duration: parseInt(duration),
      isLive: true,
      attendees: []
    };

    course.sessions.push(newSession);
    await course.save();

    // Notifier tous les étudiants inscrits via Socket.IO
    const io = req.app.get('io');
    io.to(`course-${course._id}`).emit('course-session-started', {
      courseId: course._id,
      session: newSession,
      teacher: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName
      }
    });

    res.json({
      message: 'Session démarrée avec succès',
      session: newSession,
      course: {
        _id: course._id,
        title: course.title
      }
    });

  } catch (error) {
    console.error('Erreur lors du démarrage de la session:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

// Terminer une session de cours (enseignants seulement)
router.post('/:id/end-session', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);

    if (user.role !== 'teacher' && user.role !== 'admin') {
      return res.status(403).json({
        message: 'Seuls les enseignants peuvent terminer des sessions'
      });
    }

    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    // Vérifier que l'utilisateur est l'enseignant du cours
    if (user.role !== 'admin' && course.teacher.toString() !== req.user.userId) {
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

    // Notifier tous les participants via Socket.IO
    const io = req.app.get('io');
    io.to(`course-${course._id}`).emit('course-session-ended', {
      courseId: course._id,
      session: course.sessions[activeSessionIndex],
      teacher: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName
      }
    });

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

// Obtenir les sessions d'un cours
router.get('/:id/sessions', auth, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({
        message: 'Cours non trouvé'
      });
    }

    const user = await User.findById(req.user.userId);

    // Vérifier les permissions
    if (user.role === 'student') {
      const isEnrolled = course.enrolledStudents.some(
        enrollment => enrollment.student.toString() === req.user.userId
      );
      if (!isEnrolled) {
        return res.status(403).json({
          message: 'Vous n\'êtes pas inscrit à ce cours'
        });
      }
    }

    res.json({
      message: 'Sessions récupérées avec succès',
      sessions: course.sessions
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des sessions:', error);
    res.status(500).json({
      message: 'Erreur interne du serveur'
    });
  }
});

export default router;
