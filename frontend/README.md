# e-ANATRA FJKM Platform

Plateforme d'apprentissage en ligne pour l'Université FJKM Ravelojaona.

## 🏗️ Architecture

Le projet est organisé en deux parties distinctes :

- **frontend/** - Application React avec Vite
- **backend-api/** - API Node.js avec Express et MongoDB

## 🚀 Démarrage rapide

### Prérequis

- Node.js (v16 ou supérieur)
- MongoDB (v4.4 ou supérieur)
- npm ou yarn

### Installation

1. **Cloner le projet**
```bash
git clone <repository-url>
cd elearning-fjkm
```

2. **Configuration du backend**
```bash
cd backend-api
npm install
cp .env.example .env
# Modifier les variables dans .env selon votre configuration
npm run dev
```

3. **Configuration du frontend** (dans un nouveau terminal)
```bash
cd frontend
npm install
cp .env.example .env
# Modifier les variables dans .env si nécessaire
npm run dev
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

## 📁 Structure du projet

```
elearning-fjkm/
├── frontend/                 # Application React
│   ├── src/
│   │   ├── components/      # Composants réutilisables
│   │   ├── pages/          # Pages de l'application
│   │   ├── config/         # Configuration (API, etc.)
│   │   └── assets/         # Ressources statiques
│   ├── public/             # Fichiers publics
│   └── package.json        # Dépendances frontend
├── backend-api/             # API Node.js
│   ├── config/             # Configuration base de données
│   ├── models/             # Modèles MongoDB
│   ├── routes/             # Routes API
│   ├── middleware/         # Middlewares
│   ├── socket/             # Gestion WebSocket
│   └── package.json        # Dépendances backend
└── README.md               # Documentation principale
```

## 🔧 Configuration

### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_APP_NAME=e-ANATRA FJKM
```

### Backend (.env)
```env
MONGODB_URI=mongodb://localhost:27017/elearning_fjkm
JWT_SECRET=your_super_secret_jwt_key
PORT=5000
FRONTEND_URL=http://localhost:5173
```

## 🌐 URLs de développement

- **Frontend** : http://localhost:5173
- **Backend API** : http://localhost:5000/api
- **Documentation API** : http://localhost:5000/api/health

## 📚 Fonctionnalités

- ✅ Authentification JWT
- ✅ Gestion des cours dynamique
- ✅ Chat temps réel avec Socket.IO
- ✅ Upload de fichiers sécurisé
- ✅ Interface responsive avec Ant Design
- ✅ WebRTC pour audio/vidéo
- ✅ Base de données MongoDB

## 🔐 Comptes de test

**Enseignants :**
- Jean Rakoto (ENS001) - prof.reseaux@fjkm.edu
- Marie Rabe (ENS002) - prof.tcpip@fjkm.edu

**Étudiants :**
- Isaia Andry (ETU001) - isaia@student.fjkm.edu
- Manea Hery (ETU002) - manea@student.fjkm.edu

**Mot de passe par défaut :** `password123`

## 🛠️ Scripts disponibles

### Frontend
```bash
npm run dev      # Démarrer le serveur de développement
npm run build    # Construire pour la production
npm run preview  # Prévisualiser la build de production
npm run lint     # Vérifier le code avec ESLint
```

### Backend
```bash
npm run dev      # Démarrer avec nodemon (auto-reload)
npm start        # Démarrer en mode production
```

## 📖 Documentation détaillée

- [Documentation Frontend](./frontend/README.md)
- [Documentation Backend](./backend-api/README.md)

## 🤝 Contribution

1. Fork le projet
2. Créer une branche feature (`git checkout -b feature/AmazingFeature`)
3. Commit les changements (`git commit -m 'Add some AmazingFeature'`)
4. Push vers la branche (`git push origin feature/AmazingFeature`)
5. Ouvrir une Pull Request

## 📝 License

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.