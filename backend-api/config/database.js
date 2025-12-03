import mongoose from 'mongoose';

// Configuration optimisée de Mongoose
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  try {
    // Options de connexion optimisées
    const options = {
      maxPoolSize: 10, // Maintenir jusqu'à 10 connexions socket
      serverSelectionTimeoutMS: 5000, // Timeout de sélection du serveur
      socketTimeoutMS: 45000, // Timeout socket
      family: 4, // Utiliser IPv4, ignorer IPv6 si non disponible
    };

    const conn = await mongoose.connect(process.env.MONGODB_URI, options);

    // Gestion des événements de connexion
    conn.connection.on('connected', () => {
      console.log(`✅ MongoDB connecté: ${conn.connection.host}`);
    });

    conn.connection.on('error', (err) => {
      console.error('❌ Erreur de connexion MongoDB:', err);
    });

    conn.connection.on('disconnected', () => {
      console.log('⚠️  MongoDB déconnecté');
    });

    return conn;
  } catch (error) {
    console.error('❌ Erreur de connexion MongoDB:', error);
    process.exit(1);
  }
};

export { connectDB };
