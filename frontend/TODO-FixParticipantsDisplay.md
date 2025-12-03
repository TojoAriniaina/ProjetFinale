# TODO - Correction de l'affichage des participants

## Problème identifié
Les participants en ligne n'affichaient pas les professeurs dans la salle d'attente.

## Cause du problème
La fonction `getParticipantsInCourse` dans `socketHandler.js` ne retournait que les utilisateurs présents dans la room Socket.IO, mais les enseignants n'étaient pas inclus car ils ne rejoignaient pas automatiquement la room.

## Modifications apportées

### Backend (`backend-api/socket/socketHandler.js`)
1. **Modifié la fonction `getParticipantsInCourse`** :
   - Rendue asynchrone pour pouvoir récupérer les données des cours
   - Inclut maintenant tous les utilisateurs connectés qui sont dans la room OU qui sont enseignants du cours
   - Pour les enseignants, inclut aussi tous les étudiants inscrits au cours (même hors ligne)
   - Ajoute les propriétés `isOnline` et `isTeacher` pour une meilleure gestion frontend

2. **Modifié l'événement `join-course`** :
   - Passe l'utilisateur demandeur à `getParticipantsInCourse` pour permettre la logique spécifique aux enseignants

### Frontend (`frontend/src/components/CourseWaitingRoom.jsx`)
1. **Amélioré l'affichage des participants** :
   - Utilise `user.isTeacher` au lieu de `user.role === 'teacher'` pour la cohérence
   - Affiche correctement le statut en ligne/hors ligne
   - Couleur d'avatar différente pour les enseignants (bleu) vs étudiants (vert pour en ligne, gris pour hors ligne)

2. **Ajouté les écouteurs d'événements temps réel** :
   - `user-joined` : Met à jour la liste quand un utilisateur se connecte
   - `user-left` : Retire l'utilisateur de la liste quand il se déconnecte

## Résultat attendu
- Les enseignants apparaissent maintenant dans la liste des participants
- Les étudiants inscrits mais non connectés sont visibles pour les enseignants
- La liste se met à jour en temps réel
- Affichage visuel différencié entre enseignants et étudiants

## Tests à effectuer
1. Vérifier qu'un enseignant voit tous les étudiants inscrits (même hors ligne)
2. Vérifier qu'un étudiant voit l'enseignant et les autres étudiants connectés
3. Vérifier que la liste se met à jour quand des utilisateurs se connectent/déconnectent
4. Vérifier l'affichage visuel (couleurs d'avatar, statuts)

## État : ✅ TERMINÉ
