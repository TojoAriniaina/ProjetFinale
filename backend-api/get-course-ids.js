import mongoose from 'mongoose';
import Course from './models/Course.js';
import User from './models/User.js';

async function getCourseIds() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/elearning');
    console.log('🔍 Récupération des IDs des cours...\n');

    const courses = await Course.find({}, 'title _id teacher')
      .populate('teacher', 'firstName lastName');

    console.log('📚 Liste des cours avec leurs IDs:');
    console.log('='.repeat(50));

    courses.forEach((course, index) => {
      console.log(`${index + 1}. ${course.title}`);
      console.log(`   ID: ${course._id}`);
      console.log(`   Enseignant: ${course.teacher.firstName} ${course.teacher.lastName}`);
      console.log('');
    });

    console.log('📋 Pour les tests étudiants, utilisez ces IDs:');
    courses.forEach((course, index) => {
      console.log(`   - Cours ${index + 1}: ${course._id}`);
    });

    await mongoose.disconnect();
  } catch (error) {
    console.error('❌ Erreur:', error.message);
  }
}

getCourseIds();
