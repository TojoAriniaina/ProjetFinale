import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { auth } from '../middleware/auth.js';
import File from '../models/File.js';
import Course from '../models/Course.js';
import User from '../models/User.js';

const router = express.Router();

// Configuration de multer pour l'upload de fichiers
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    
    // Créer le dossier s'il n'existe pas
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    // Générer un nom unique pour le fichier
    const uniqueName = `${uuidv4()}-${Date.now()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

// Filtres pour les types de fichiers
const fileFilter = (req, file, cb) => {
  const allowedTypes = [
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/gif',
    'video/mp4',
    'video/avi',
    'video/mov'
  ];

  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Type de fichier non autorisé'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 50000000 // 50MB par défaut
  }
});

// Upload d'un fichier
router.post('/upload', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Aucun fichier fourni' });
    }
    const { courseId } = req.body;
    const fileDoc = await File.create({
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimetype: req.file.mimetype,
      size: req.file.size,
      url: `/uploads/${req.file.filename}`,
      uploadedBy: req.user.userId,
      uploadedAt: new Date(),
      course: courseId || null
    });
    res.json({
      message: 'Fichier uploadé avec succès',
      file: fileDoc
    });
  } catch (error) {
    console.error('Erreur lors de l\'upload:', error);
    res.status(500).json({ message: 'Erreur lors de l\'upload du fichier' });
  }
});

// Upload multiple de fichiers
router.post('/upload-multiple', auth, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        message: 'Aucun fichier fourni'
      });
    }

    const filesInfo = req.files.map(file => ({
      originalName: file.originalname,
      filename: file.filename,
      mimetype: file.mimetype,
      size: file.size,
      url: `/uploads/${file.filename}`,
      uploadedBy: req.user.userId,
      uploadedAt: new Date()
    }));

    res.json({
      message: 'Fichiers uploadés avec succès',
      files: filesInfo
    });

  } catch (error) {
    console.error('Erreur lors de l\'upload multiple:', error);
    res.status(500).json({
      message: 'Erreur lors de l\'upload des fichiers'
    });
  }
});

// Supprimer un fichier
router.delete('/:filename', auth, async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads', filename);

    // Vérifier si le fichier existe
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'Fichier non trouvé'
      });
    }

    // Supprimer le fichier
    fs.unlinkSync(filePath);

    res.json({
      message: 'Fichier supprimé avec succès'
    });

  } catch (error) {
    console.error('Erreur lors de la suppression:', error);
    res.status(500).json({
      message: 'Erreur lors de la suppression du fichier'
    });
  }
});

// Obtenir les informations d'un fichier
router.get('/:filename', auth, async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads', filename);

    // Vérifier si le fichier existe
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'Fichier non trouvé'
      });
    }

    const stats = fs.statSync(filePath);

    res.json({
      message: 'Informations du fichier récupérées',
      file: {
        filename,
        size: stats.size,
        createdAt: stats.birthtime,
        modifiedAt: stats.mtime,
        url: `/uploads/${filename}`
      }
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des informations:', error);
    res.status(500).json({
      message: 'Erreur lors de la récupération des informations du fichier'
    });
  }
});

// Obtenir les fichiers d'un cours
router.get('/byCourse/:courseId', auth, async (req, res) => {
  try {
    const { courseId } = req.params;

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

    // Récupérer les fichiers du cours
    const files = await File.find({ course: courseId })
      .populate('uploadedBy', 'firstName lastName')
      .sort({ uploadedAt: -1 });

    res.json({
      message: 'Fichiers récupérés avec succès',
      files
    });

  } catch (error) {
    console.error('Erreur lors de la récupération des fichiers:', error);
    res.status(500).json({
      message: 'Erreur lors de la récupération des fichiers'
    });
  }
});

// Télécharger un fichier
router.get('/download/:filename', auth, async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, '../uploads', filename);

    // Vérifier si le fichier existe
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: 'Fichier non trouvé'
      });
    }

    // Définir les headers pour le téléchargement
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/octet-stream');

    // Envoyer le fichier
    res.sendFile(filePath);

  } catch (error) {
    console.error('Erreur lors du téléchargement:', error);
    res.status(500).json({
      message: 'Erreur lors du téléchargement du fichier'
    });
  }
});

// Gestion des erreurs multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        message: 'Fichier trop volumineux'
      });
    }
    if (error.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        message: 'Trop de fichiers'
      });
    }
  }
  
  if (error.message === 'Type de fichier non autorisé') {
    return res.status(400).json({
      message: 'Type de fichier non autorisé'
    });
  }

  next(error);
});

export default router;