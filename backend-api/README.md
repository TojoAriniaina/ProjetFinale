# Backend e-ANATRA FJKM

Backend Node.js pour la plateforme e-ANATRA de l'Université FJKM Ravelojaona.

## 🚀 Technologies utilisées

- **Node.js** - Runtime JavaScript
- **Express.js** - Framework web
- **MongoDB** - Base de données NoSQL
- **Socket.IO** - Communication temps réel
- **JWT** - Authentification
- **bcryptjs** - Hachage des mots de passe
- **Multer** - Upload de fichiers
- **Helmet** - Sécurité HTTP

## 📋 Prérequis

- Node.js (v16 ou supérieur)
- MongoDB (v4.4 ou supérieur)
- npm ou yarn

## 🛠️ Installation

1. **Cloner le projet**
```bash
git clone <repository-url>
cd backend
```

2. **Installer les dépendances**
```bash
npm install
```

3. **Configuration de l'environnement**
```bash
cp .env.example .env
# Modifier les variables dans .env
```

4. **Démarrer MongoDB**
```bash
# Sur Ubuntu/Debian
sudo systemctl start mongod

# Sur macOS avec Homebrew
brew services start mongodb-community

# Ou avec Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

5. **Démarrer le serveur**
```bash
# Mode développement
npm run dev

# Mode production
npm start
```

## 🔧 Configuration

### Variables d'environnement (.env)

```env
# Base de données
MONGODB_URI=mongodb://localhost:27017/elearning_fjkm
DB_NAME=elearning_fjkm

# JWT
JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

# Serveur
PORT=5000
NODE_ENV=development

# CORS
FRONTEND_URL=http://localhost:5173

# Upload de fichiers
MAX_FILE_SIZE=50000000
UPLOAD_PATH=./uploads

# SSL (production)
SSL_KEY_PATH=./ssl/private.key
SSL_CERT_PATH=./ssl/certificate.crt
```

## 📊 Structure de la base de données

### Collections principales

- **users** - Utilisateurs (étudiants, enseignants, admins)
- **courses** - Cours disponibles
- **messages** - Messages de chat
- **sessions** - Sessions de cours en direct

### Données de test

Le système initialise automatiquement des données de test :

**Enseignants :**
- Jean Rakoto (ENS001) - prof.reseaux@fjkm.edu
- Marie Rabe (ENS002) - prof.tcpip@fjkm.edu

**Étudiants :**
- Isaia Andry (ETU001) - isaia@student.fjkm.edu
- Manea Hery (ETU002) - manea@student.fjkm.edu
- Simba Koto (ETU003) - simba@student.fjkm.edu
- Dairy Nary (ETU004) - dairy@student.fjkm.edu
- Lokéa Soa (ETU005) - lokea@student.fjkm.edu

**Mot de passe par défaut :** `password123`

## 🔐 API Endpoints

### Authentification
- `POST /api/auth/login` - Connexion
- `POST /api/auth/logout` - Déconnexion
- `GET /api/auth/verify` - Vérification du token
- `PUT /api/auth/change-password` - Changement de mot de passe

### Cours
- `GET /api/courses` - Liste des cours
- `GET /api/courses/:id` - Détails d'un cours
- `POST /api/courses` - Créer un cours (enseignants)
- `PUT /api/courses/:id` - Modifier un cours
- `POST /api/courses/:id/enroll` - S'inscrire à un cours

### Utilisateurs
- `GET /api/users/profile` - Profil utilisateur
- `PUT /api/users/profile` - Modifier le profil
- `GET /api/users/online` - Utilisateurs en ligne
- `GET /api/users/search` - Rechercher des utilisateurs

### Chat
- `GET /api/chat/course/:courseId` - Messages d'un cours
- `POST /api/chat/send` - Envoyer un message
- `PUT /api/chat/:messageId/read` - Marquer comme lu

### Fichiers
- `POST /api/files/upload` - Upload d'un fichier
- `POST /api/files/upload-multiple` - Upload multiple
- `DELETE /api/files/:filename` - Supprimer un fichier
- `GET /api/files/download/:filename` - Télécharger un fichier

## 🔌 WebSocket Events

### Connexion
- `join-course` - Rejoindre un cours
- `leave-course` - Quitter un cours

### Chat
- `send-message` - Envoyer un message
- `new-message` - Nouveau message reçu
- `typing-start` - Commencer à taper
- `typing-stop` - Arrêter de taper

### Présentation
- `start-presentation` - Démarrer une présentation
- `change-slide` - Changer de diapositive
- `presentation-started` - Présentation démarrée
- `slide-changed` - Diapositive changée

### WebRTC (Audio/Vidéo)
- `webrtc-offer` - Offre WebRTC
- `webrtc-answer` - Réponse WebRTC
- `webrtc-ice-candidate` - Candidat ICE
- `toggle-audio` - Activer/désactiver l'audio
- `toggle-video` - Activer/désactiver la vidéo

## 🛡️ Sécurité

### Mesures implémentées

- **Hachage des mots de passe** avec bcryptjs (salt rounds: 12)
- **JWT** pour l'authentification
- **Rate limiting** (100 requêtes/15min par IP)
- **Helmet.js** pour les headers de sécurité
- **CORS** configuré
- **Validation des entrées**
- **Protection contre les injections**
- **Upload de fichiers sécurisé**

### Headers de sécurité (.htaccess)

- X-Content-Type-Options: nosniff
- X-Frame-Options: DENY
- X-XSS-Protection: 1; mode=block
- Strict-Transport-Security (HSTS)
- Content-Security-Policy (CSP)

## 📁 Structure du projet

```
backend/
├── config/
│   ├── database.js      # Configuration MongoDB
│   └── seed.js          # Données de test
├── middleware/
│   └── auth.js          # Middleware d'authentification
├── models/
│   ├── User.js          # Modèle utilisateur
│   ├── Course.js        # Modèle cours
│   ├── Message.js       # Modèle message
│   └── Session.js       # Modèle session
├── routes/
│   ├── auth.js          # Routes d'authentification
│   ├── courses.js       # Routes des cours
│   ├── users.js         # Routes des utilisateurs
│   ├── chat.js          # Routes du chat
│   └── files.js         # Routes des fichiers
├── socket/
│   └── socketHandler.js # Gestion WebSocket
├── ssl/
│   └── README.md        # Configuration SSL
├── uploads/             # Fichiers uploadés
├── .env                 # Variables d'environnement
├── .htaccess           # Configuration Apache
├── server.js           # Point d'entrée
└── README.md           # Documentation
```

## 🚀 Déploiement

### Développement
```bash
npm run dev
```

### Production
```bash
# Installer PM2 pour la gestion des processus
npm install -g pm2

# Démarrer avec PM2
pm2 start server.js --name "elearning-backend"

# Configurer le démarrage automatique
pm2 startup
pm2 save
```

### Docker
```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 5000
CMD ["node", "server.js"]
```

## 🔍 Monitoring et Logs

### Logs
Les logs sont affichés dans la console. Pour la production, configurez un système de logs approprié.

### Health Check
```bash
curl http://localhost:5000/api/health
```

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📝 License

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## 📞 Support

Pour toute question ou problème :
- Email: support@fjkm-learning.edu
- Issues GitHub: [Créer une issue](https://github.com/votre-repo/issues)

## 🔄 Changelog

### v1.0.0 (2024-01-XX)
- ✅ Authentification JWT
- ✅ Gestion des cours dynamique
- ✅ Chat temps réel
- ✅ Upload de fichiers
- ✅ WebRTC pour audio/vidéo
- ✅ Sécurisation SSL
- ✅ Base de données MongoDB