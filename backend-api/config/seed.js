/* import User from '../models/User.js';
import Course from '../models/Course.js';
import bcrypt from 'bcryptjs';

const seedDatabase = async () => {
  try {
    // Skip seeding in production unless explicitly requested
    if (process.env.NODE_ENV === 'production' && process.env.SKIP_SEED !== 'true') {
      console.log('✅ Mode production: seeding ignoré');
      return;
    }

    // Attendre que la connexion soit établie avant de faire des requêtes
    await new Promise(resolve => setTimeout(resolve, 100));

    // Vérifier si des données existent déjà (optimisé)
    const [existingUsers, existingCourses] = await Promise.all([
      User.countDocuments(),
      Course.countDocuments()
    ]);

    if (existingUsers > 0 && existingCourses > 0) {
      console.log('✅ Base de données déjà initialisée');
      return;
    }

    console.log('🔄 Initialisation de la base de données...');

    // Créer des utilisateurs de test
    const hashedPassword = await bcrypt.hash('password123', 12);

    // Enseignants
    const teachers = [
      {
        matricule: 'ENS001',
        email: 'prof.reseaux@fjkm.edu',
        password: hashedPassword,
        firstName: 'Jean',
        lastName: 'Rakoto',
        role: 'teacher',
        department: 'Informatique',
        specialization: 'Réseaux et Télécommunications'
      },
      {
        matricule: 'ENS002',
        email: 'prof.tcpip@fjkm.edu',
        password: hashedPassword,
        firstName: 'Marie',
        lastName: 'Rabe',
        role: 'teacher',
        department: 'Informatique',
        specialization: 'Protocoles Réseau'
      }
    ];

    // Étudiants
    const students = [
      {
        matricule: 'ETU001',
        email: 'isaia@student.fjkm.edu',
        password: hashedPassword,
        firstName: 'Isaia',
        lastName: 'Andry',
        role: 'student',
        level: 'L3',
        department: 'Informatique'
      },
      {
        matricule: 'ETU002',
        email: 'manea@student.fjkm.edu',
        password: hashedPassword,
        firstName: 'Manea',
        lastName: 'Hery',
        role: 'student',
        level: 'L3',
        department: 'Informatique'
      },
      {
        matricule: 'ETU003',
        email: 'simba@student.fjkm.edu',
        password: hashedPassword,
        firstName: 'Simba',
        lastName: 'Koto',
        role: 'student',
        level: 'L3',
        department: 'Informatique'
      },
      {
        matricule: 'ETU004',
        email: 'dairy@student.fjkm.edu',
        password: hashedPassword,
        firstName: 'Dairy',
        lastName: 'Nary',
        role: 'student',
        level: 'L3',
        department: 'Informatique'
      },
      {
        matricule: 'ETU005',
        email: 'lokea@student.fjkm.edu',
        password: hashedPassword,
        firstName: 'Lokéa',
        lastName: 'Soa',
        role: 'student',
        level: 'L3',
        department: 'Informatique'
      }
    ];

    // Insérer les utilisateurs en une seule opération
    const allUsers = [...teachers, ...students];
    await User.insertMany(allUsers, { ordered: false });
    console.log(`✅ ${allUsers.length} utilisateurs créés`);

    // Récupérer les IDs des enseignants et étudiants (optimisé)
    const teacherDocs = await User.find({ role: 'teacher' }).select('_id').lean();
    const studentDocs = await User.find({ role: 'student' }).select('_id').lean();

    // Créer des cours avec courseId
    const courses = [
      {
        courseId: 'COUR001',
        title: 'Réseaux',
        description: 'Introduction aux réseaux informatiques, topologies, protocoles de base et architecture réseau. Ce cours couvre les fondamentaux des communications réseau.',
        content: 'Cours complet sur les réseaux informatiques incluant les modèles OSI et TCP/IP, les équipements réseau, et les protocoles de communication.',
        teacher: teacherDocs[0]._id,
        department: 'Informatique',
        level: 'L3',
        credits: 4,
        duration: '14 semaines',
        objectives: [
          'Comprendre les principes des réseaux informatiques',
          'Maîtriser les protocoles de communication',
          'Configurer des équipements réseau de base'
        ],
        prerequisites: ['Systèmes d\'exploitation', 'Programmation'],
        isActive: true
      },
      {
        courseId: 'COUR002',
        title: 'TCP/IP',
        description: 'Étude approfondie de la suite de protocoles TCP/IP, routage, adressage IP et services réseau avancés.',
        content: 'Formation spécialisée sur TCP/IP couvrant IPv4, IPv6, routage dynamique, DNS, DHCP et sécurité réseau.',
        teacher: teacherDocs[1]._id,
        department: 'Informatique',
        level: 'L3',
        credits: 3,
        duration: '12 semaines',
        objectives: [
          'Maîtriser le protocole TCP/IP',
          'Comprendre le routage et l\'adressage',
          'Implémenter des services réseau'
        ],
        prerequisites: ['Réseaux', 'Mathématiques discrètes'],
        isActive: true
      },
      {
        courseId: 'COUR003',
        title: 'Sécurité Réseau',
        description: 'Principes de sécurité des réseaux, cryptographie, pare-feu et détection d\'intrusions.',
        content: 'Cours avancé sur la sécurisation des infrastructures réseau et la protection contre les cyberattaques.',
        teacher: teacherDocs[0]._id,
        department: 'Informatique',
        level: 'M1',
        credits: 5,
        duration: '16 semaines',
        objectives: [
          'Identifier les vulnérabilités réseau',
          'Implémenter des solutions de sécurité',
          'Gérer les incidents de sécurité'
        ],
        prerequisites: ['TCP/IP', 'Cryptographie'],
        isActive: true
      }
    ];

    await Course.insertMany(courses);
    console.log('✅ Cours créés');

    // Récupérer les IDs des cours et étudiants
    const courseDocs = await Course.find().select('_id').lean();

    // Inscrire les étudiants aux cours
    const coursesWithEnrollments = await Promise.all(courses.map(async (course, index) => {
      // Inscrire tous les étudiants au premier cours (Réseaux)
      if (index === 0) {
        course.enrolledStudents = studentDocs.map(student => ({
          student: student._id,
          enrolledAt: new Date(),
          progress: Math.floor(Math.random() * 30) + 10 // 10-40% progress
        }));
      }
      // Inscrire quelques étudiants aux autres cours
      else {
        const randomStudents = studentDocs
          .sort(() => 0.5 - Math.random())
          .slice(0, Math.floor(Math.random() * 3) + 2); // 2-4 étudiants

        course.enrolledStudents = randomStudents.map(student => ({
          student: student._id,
          enrolledAt: new Date(),
          progress: Math.floor(Math.random() * 20) + 5 // 5-25% progress
        }));
      }
      return course;
    }));

    // Mettre à jour les cours avec les inscriptions
    for (const course of coursesWithEnrollments) {
      await Course.findByIdAndUpdate(course._id, {
        enrolledStudents: course.enrolledStudents,
        stats: {
          totalEnrollments: course.enrolledStudents.length,
          averageProgress: Math.round(
            course.enrolledStudents.reduce((sum, student) => sum + student.progress, 0) /
            course.enrolledStudents.length
          ),
          totalSessions: 0
        }
      });
    }

    // Mettre à jour les étudiants avec leurs cours inscrits
    for (let i = 0; i < studentDocs.length; i++) {
      const student = studentDocs[i];
      const enrolledCourseIds = [];

      // Inscrire tous les étudiants au premier cours (Réseaux)
      enrolledCourseIds.push(courseDocs[0]._id);

      // Inscrire quelques étudiants aux autres cours
      if (i < 3) { // Les 3 premiers étudiants aux autres cours aussi
        enrolledCourseIds.push(courseDocs[1]._id);
      }
      if (i < 2) { // Les 2 premiers étudiants au troisième cours aussi
        enrolledCourseIds.push(courseDocs[2]._id);
      }

      await User.findByIdAndUpdate(student._id, {
        enrolledCourses: enrolledCourseIds
      });
    }

    console.log('✅ Étudiants inscrits aux cours');

    console.log('\n📚 Données de test créées:');
    console.log('👨‍🏫 Enseignants:');
    teachers.forEach(t => console.log(`  - ${t.firstName} ${t.lastName} (${t.matricule})`));
    console.log('👨‍🎓 Étudiants:');
    students.forEach(s => console.log(`  - ${s.firstName} ${s.lastName} (${s.matricule})`));
    console.log('📖 Cours:');
    courses.forEach(c => console.log(`  - ${c.title} (${c.courseId})`));
    console.log('\n🔑 Mot de passe par défaut: password123');

  } catch (error) {
    console.error('Erreur lors de l\'initialisation de la base de données:', error);
  }
};

export { seedDatabase };
 */