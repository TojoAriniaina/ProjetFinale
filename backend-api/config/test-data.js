import mongoose from 'mongoose';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Message from '../models/Message.js';
import Presentation from '../models/Presentation.js';

export async function seedDatabase() {
  try {
    // Vérifier si la connexion existe déjà
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/elearning');
      console.log('✅ Connecté à MongoDB');
    } else {
      console.log('✅ Connexion MongoDB existante');
    }

    // Vider les collections existantes
    await User.deleteMany({});
    await Course.deleteMany({});
    await Message.deleteMany({});
    await Presentation.deleteMany({});
    console.log('🧹 Collections vidées');

    // Créer des enseignants
    const teachers = [
      {
        firstName: 'Marie',
        lastName: 'Dubois',
        email: 'marie.dubois@ecole.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'teacher',
        matricule: 'TCH001',
        department: 'Mathématiques',
        specialization: 'Algèbre et Géométrie',
        isOnline: false,
        lastSeen: new Date()
      },
      {
        firstName: 'Jean',
        lastName: 'Martin',
        email: 'jean.martin@ecole.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'teacher',
        matricule: 'TCH002',
        department: 'Physique',
        specialization: 'Mécanique Classique',
        isOnline: false,
        lastSeen: new Date()
      },
      {
        firstName: 'Sophie',
        lastName: 'Bernard',
        email: 'sophie.bernard@ecole.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'teacher',
        matricule: 'TCH003',
        department: 'Informatique',
        specialization: 'Développement Web',
        isOnline: false,
        lastSeen: new Date()
      }
    ];

    const createdTeachers = await User.insertMany(teachers);
    console.log(`✅ ${createdTeachers.length} enseignants créés`);

    // Créer des étudiants
    const students = [
      {
        firstName: 'Alice',
        lastName: 'Lefebvre',
        email: 'alice.lefebvre@etudiant.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'student',
        matricule: 'STD001',
        department: 'Sciences',
        level: 'L1',
        isOnline: false,
        lastSeen: new Date()
      },
      {
        firstName: 'Thomas',
        lastName: 'Moreau',
        email: 'thomas.moreau@etudiant.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'student',
        matricule: 'STD002',
        department: 'Sciences',
        level: 'L1',
        isOnline: false,
        lastSeen: new Date()
      },
      {
        firstName: 'Emma',
        lastName: 'Roux',
        email: 'emma.roux@etudiant.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'student',
        matricule: 'STD003',
        department: 'Sciences',
        level: 'L2',
        isOnline: false,
        lastSeen: new Date()
      },
      {
        firstName: 'Lucas',
        lastName: 'Fournier',
        email: 'lucas.fournier@etudiant.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'student',
        matricule: 'STD004',
        department: 'Sciences',
        level: 'L2',
        isOnline: false,
        lastSeen: new Date()
      },
      {
        firstName: 'Chloé',
        lastName: 'Girard',
        email: 'chloe.girard@etudiant.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'student',
        matricule: 'STD005',
        department: 'Sciences',
        level: 'L1',
        isOnline: false,
        lastSeen: new Date()
      },
      {
        firstName: 'Hugo',
        lastName: 'Bonnet',
        email: 'hugo.bonnet@etudiant.fr',
        password: '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', // password
        role: 'student',
        matricule: 'STD006',
        department: 'Sciences',
        level: 'L2',
        isOnline: false,
        lastSeen: new Date()
      }
    ];

    const createdStudents = await User.insertMany(students);
    console.log(`✅ ${createdStudents.length} étudiants créés`);

    // Créer des cours
    const courses = [
      {
        title: 'Mathématiques - Algèbre Linéaire',
        description: 'Cours d\'algèbre linéaire pour les étudiants de première année. Matrices, déterminants, espaces vectoriels.',
        content: 'Ce cours couvre les concepts fondamentaux de l\'algèbre linéaire : matrices, déterminants, systèmes d\'équations linéaires, espaces vectoriels, applications linéaires, valeurs propres et vecteurs propres.',
        teacher: createdTeachers[0]._id,
        department: 'Mathématiques',
        level: 'L1',
        credits: 6,
        duration: '2h30',
        objectives: [
          'Comprendre les concepts fondamentaux des matrices et des déterminants',
          'Maîtriser la résolution des systèmes d\'équations linéaires',
          'Appréhender les notions d\'espaces vectoriels et d\'applications linéaires',
          'Être capable de calculer les valeurs propres et vecteurs propres'
        ],
        enrolledStudents: [
          { student: createdStudents[0]._id, enrolledAt: new Date() },
          { student: createdStudents[1]._id, enrolledAt: new Date() },
          { student: createdStudents[2]._id, enrolledAt: new Date() },
          { student: createdStudents[3]._id, enrolledAt: new Date() }
        ],
        maxStudents: 30,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Physique - Mécanique',
        description: 'Introduction à la mécanique classique. Lois de Newton, énergie, mouvement des projectiles.',
        content: 'Ce cours présente les principes fondamentaux de la mécanique classique : lois de Newton, conservation de l\'énergie et de la quantité de mouvement, mécanique du point matériel, systèmes de particules.',
        teacher: createdTeachers[1]._id,
        department: 'Physique',
        level: 'L1',
        credits: 5,
        duration: '2h',
        objectives: [
          'Comprendre et appliquer les lois de Newton',
          'Maîtriser les concepts d\'énergie cinétique et potentielle',
          'Analyser les mouvements des projectiles et mouvements circulaires',
          'Étudier les systèmes de particules et la conservation de la quantité de mouvement'
        ],
        enrolledStudents: [
          { student: createdStudents[1]._id, enrolledAt: new Date() },
          { student: createdStudents[2]._id, enrolledAt: new Date() },
          { student: createdStudents[4]._id, enrolledAt: new Date() },
          { student: createdStudents[5]._id, enrolledAt: new Date() }
        ],
        maxStudents: 25,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Informatique - Programmation Web',
        description: 'Apprentissage des technologies web modernes : HTML, CSS, JavaScript, React.',
        content: 'Ce cours couvre l\'ensemble des technologies nécessaires au développement web moderne : HTML5, CSS3, JavaScript ES6+, React.js, Node.js, bases de données, et déploiement d\'applications web.',
        teacher: createdTeachers[2]._id,
        department: 'Informatique',
        level: 'L2',
        credits: 4,
        duration: '2h30',
        objectives: [
          'Maîtriser les langages HTML5, CSS3 et JavaScript',
          'Comprendre les concepts de programmation orientée objet avec JavaScript',
          'Apprendre à utiliser la bibliothèque React.js',
          'Être capable de développer une application web complète'
        ],
        enrolledStudents: [
          { student: createdStudents[0]._id, enrolledAt: new Date() },
          { student: createdStudents[3]._id, enrolledAt: new Date() },
          { student: createdStudents[4]._id, enrolledAt: new Date() },
          { student: createdStudents[5]._id, enrolledAt: new Date() }
        ],
        maxStudents: 20,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    const createdCourses = await Course.insertMany(courses);
    console.log(`✅ ${createdCourses.length} cours créés`);

    // Créer des présentations pour les cours
    const presentations = [
      {
        title: 'Introduction à l\'Algèbre Linéaire',
        description: 'Première présentation du cours d\'algèbre linéaire',
        courseId: createdCourses[0]._id,
        url: '/uploads/presentations/algebre-intro.pdf',
        type: 'application/pdf',
        name: 'Introduction à l\'Algèbre Linéaire',
        uploadedBy: createdTeachers[0]._id,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'Lois de Newton',
        description: 'Présentation sur les lois fondamentales de la mécanique',
        courseId: createdCourses[1]._id,
        url: '/uploads/presentations/mecanique-newton.pdf',
        type: 'application/pdf',
        name: 'Lois de Newton',
        uploadedBy: createdTeachers[1]._id,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        title: 'JavaScript Moderne',
        description: 'Introduction à ES6+ et aux concepts modernes du JavaScript',
        courseId: createdCourses[2]._id,
        url: '/uploads/presentations/js-moderne.pdf',
        type: 'application/pdf',
        name: 'JavaScript Moderne',
        uploadedBy: createdTeachers[2]._id,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    const createdPresentations = await Presentation.insertMany(presentations);
    console.log(`✅ ${createdPresentations.length} présentations créées`);

    // Créer quelques messages de test
    const messages = [
      {
        sender: createdStudents[0]._id,
        course: createdCourses[0]._id,
        content: 'Bonjour Madame Dubois, j\'ai une question sur les matrices.',
        isPrivate: false,
        createdAt: new Date(Date.now() - 3600000), // 1 heure ago
      },
      {
        sender: createdTeachers[0]._id,
        course: createdCourses[0]._id,
        content: 'Bonjour Alice, je suis disponible pour répondre à vos questions après le cours.',
        isPrivate: false,
        createdAt: new Date(Date.now() - 1800000), // 30 minutes ago
      },
      {
        sender: createdStudents[1]._id,
        course: createdCourses[1]._id,
        content: 'Est-ce que l\'examen portera sur les mouvements circulaires ?',
        isPrivate: false,
        createdAt: new Date(Date.now() - 900000), // 15 minutes ago
      }
    ];

    await Message.insertMany(messages);
    console.log(`✅ ${messages.length} messages créés`);

    // Afficher un résumé
    console.log('\n📊 RÉSUMÉ DES DONNÉES CRÉÉES:');
    console.log(`👥 ${createdTeachers.length} enseignants`);
    console.log(`🎓 ${createdStudents.length} étudiants`);
    console.log(`📚 ${createdCourses.length} cours`);
    console.log(`📄 ${createdPresentations.length} présentations`);
    console.log(`💬 ${messages.length} messages`);

    console.log('\n🔐 Informations de connexion:');
    console.log('Enseignants:');
    createdTeachers.forEach(teacher => {
      console.log(`  - ${teacher.firstName} ${teacher.lastName}: ${teacher.email} / password: password`);
    });
    console.log('Étudiants:');
    createdStudents.forEach(student => {
      console.log(`  - ${student.firstName} ${student.lastName}: ${student.email} / password: password`);
    });

    console.log('\n✅ Données de test créées avec succès!');

    await mongoose.disconnect();
    process.exit(0);

  } catch (error) {
    console.error('❌ Erreur lors de la création des données:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
}
