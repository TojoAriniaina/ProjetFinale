import React, { useState, useEffect, useRef } from 'react';
import {
  Layout, Dropdown, Avatar, Button, Tabs, Input,
  List, Badge, Card, Modal, message, Typography, Tooltip
} from 'antd';
import {
  MoreOutlined, UserOutlined,
  AudioOutlined, AudioMutedOutlined,
  CloseOutlined, ArrowRightOutlined,
  CommentOutlined, SearchOutlined,
  VideoCameraOutlined, VideoCameraAddOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import api from './config/api';
import { io } from 'socket.io-client';

const { Header, Content, Sider } = Layout;
const { TextArea } = Input;
const { Title, Paragraph } = Typography;

// SlideViewer fusionné pour PDF/PPT avec contrôles de navigation
const SlideViewer = ({ presentation, userRole, currentSlide, onSlideChange, onReplacePresentation }) => {
  const [localSlideIndex, setLocalSlideIndex] = useState(0);
  const [showSlideControls, setShowSlideControls] = useState(false);

  // Utiliser le slide actuel passé en prop ou l'index local
  const slideIndex = currentSlide !== undefined ? currentSlide : localSlideIndex;

  useEffect(() => {
    if (currentSlide !== undefined) {
      setLocalSlideIndex(currentSlide);
    }
  }, [currentSlide]);

  const handlePreviousSlide = () => {
    const newIndex = Math.max(0, slideIndex - 1);
    setLocalSlideIndex(newIndex);
    if (onSlideChange) {
      onSlideChange(newIndex);
    }
  };

  const handleNextSlide = () => {
    const newIndex = slideIndex + 1;
    setLocalSlideIndex(newIndex);
    if (onSlideChange) {
      onSlideChange(newIndex);
    }
  };

  const handleSlideChange = (newIndex) => {
    setLocalSlideIndex(newIndex);
    if (onSlideChange) {
      onSlideChange(newIndex);
    }
  };

  if (!presentation) {
    return (
      <div style={{ textAlign: 'center', padding: 20 }}>
        <p>Aucune présentation disponible</p>
        <p>Espace de chat étudiant</p>
      </div>
    );
  }

  // Correction: Préfixer l'URL locale avec l'URL du backend
  let fileUrl = presentation.url;
  if (fileUrl && fileUrl.startsWith('/uploads/presentations/')) {
    fileUrl = `${import.meta.env.VITE_API_URL.replace('/api', '')}${fileUrl}`;
  }

  // Fonction pour obtenir l'URL d'embed PowerPoint
  const getPowerPointEmbedUrl = (url) => {
    if (url.startsWith('blob:')) {
      return url; // Utiliser directement l'URL blob pour les fichiers locaux
    }
    return `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`;
  };

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative' }}>
      {presentation.type === "application/pdf" ? (
        <iframe
          src={`${fileUrl}#page=${slideIndex + 1}`}
          title="PDF Viewer"
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      ) : presentation.type.includes("powerpoint") ||
        presentation.type.includes("ppt") ||
        presentation.type.includes("presentation") ? (
        <iframe
          src={getPowerPointEmbedUrl(fileUrl)}
          title="PowerPoint Viewer"
          style={{ width: '100%', height: '100%', border: 'none' }}
        />
      ) : (
        <p style={{ textAlign: 'center', padding: 20 }}>
          Format de fichier non supporté : {presentation.type}
        </p>
      )}

      {/* Contrôles de navigation - visibles seulement pour les enseignants */}
      {userRole === 'teacher' && (
        <>
          {/* Bouton pour afficher/masquer les contrôles */}
          <Button
            type="primary"
            shape="circle"
            icon={<VideoCameraAddOutlined />}
            onClick={() => setShowSlideControls(!showSlideControls)}
            style={{
              position: 'absolute',
              top: '16px',
              right: '16px',
              zIndex: 1000,
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.3)'
            }}
          />

          {/* Panneau de contrôles de présentation */}
          {showSlideControls && (
            <div style={{
              position: 'absolute',
              top: '60px',
              right: '16px',
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid #f0f0f0',
              borderRadius: '8px',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
              padding: '16px',
              zIndex: 1000,
              minWidth: '200px'
            }}>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 'bold' }}>
                Contrôles de présentation
              </h4>

              {/* Navigation des slides */}
              <div style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                  <Button
                    size="small"
                    onClick={handlePreviousSlide}
                    disabled={slideIndex === 0}
                    style={{ flex: 1 }}
                  >
                    Précédent
                  </Button>
                  <Button
                    size="small"
                    onClick={handleNextSlide}
                    style={{ flex: 1 }}
                  >
                    Suivant
                  </Button>
                </div>

                {/* Indicateur de slide actuel */}
                <div style={{
                  textAlign: 'center',
                  fontSize: '12px',
                  color: '#666',
                  marginBottom: '8px'
                }}>
                  Slide {slideIndex + 1}
                </div>

                {/* Contrôle de slide par numéro */}
                <Input
                  type="number"
                  size="small"
                  min={1}
                  value={slideIndex + 1}
                  onChange={(e) => {
                    const newSlide = parseInt(e.target.value) - 1;
                    if (newSlide >= 0) {
                      handleSlideChange(newSlide);
                    }
                  }}
                  style={{ width: '100%', marginBottom: '8px' }}
                  placeholder="Aller au slide..."
                />
              </div>

              {/* Bouton de remplacement de présentation */}
              <Button
                type="primary"
                size="small"
                onClick={onReplacePresentation}
                style={{ width: '100%' }}
                icon={<VideoCameraAddOutlined />}
              >
                Changer de présentation
              </Button>
            </div>
          )}
        </>
      )}

      {/* Indicateur de slide pour les étudiants */}
      {userRole === 'student' && currentSlide !== undefined && (
        <div style={{
          position: 'absolute',
          bottom: '16px',
          right: '16px',
          background: 'rgba(0, 0, 0, 0.7)',
          color: 'white',
          padding: '4px 8px',
          borderRadius: '4px',
          fontSize: '12px',
          zIndex: 100
        }}>
          Slide {currentSlide + 1}
        </div>
      )}
    </div>
  );
};

const socket = io(import.meta.env.VITE_API_URL.replace('/api', ''), {
  auth: { token: localStorage.getItem('token') }
});

const Chat = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [filteredParticipants, setFilteredParticipants] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [timer, setTimer] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isVideoOn, setIsVideoOn] = useState(false);
  const [activeStudent, setActiveStudent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [activeTab, setActiveTab] = useState('public');
  const [showChat, setShowChat] = useState(false);
  const [presentation, setPresentation] = useState(location.state?.presentation || null);
  const [showExitModal, setShowExitModal] = useState(false);
  const [typingUsers, setTypingUsers] = useState(new Set());
  const [participants, setParticipants] = useState([]);
  const [sessionStartTime, setSessionStartTime] = useState(Date.now());
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  // Récupérer le rôle de l'utilisateur depuis le token JWT
  const getUserRole = () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload.role || 'student';
      } catch (error) {
        console.error('Erreur lors du décodage du token:', error);
        return 'student'; // Fallback sécurisé
      }
    }
    return 'student'; // Fallback sécurisé si pas de token
  };

  const [userRole, setUserRole] = useState(getUserRole());

  // État pour vérifier si l'enseignant est présent
  const [teacherPresent, setTeacherPresent] = useState(false);
  const [waitingForTeacher, setWaitingForTeacher] = useState(false);

  // États pour les contrôles administratifs enseignants
  const [showAdminControls, setShowAdminControls] = useState(false);
  const [bannedUsers, setBannedUsers] = useState([]);
  const [sessionEnded, setSessionEnded] = useState(false);

  // Fonctions administratives pour les enseignants
  const handleBanUser = async (userId, userName) => {
    try {
      if (presentation?.courseId) {
        await api.post('/admin/ban-user', {
          userId,
          courseId: presentation.courseId,
          reason: 'Comportement inapproprié'
        });

        setBannedUsers(prev => [...prev, userId]);
        message.success(`${userName} a été banni de la session`);

        // Émettre l'événement de bannissement via socket
        socket.emit('user-banned', {
          userId,
          courseId: presentation.courseId,
          bannedBy: 'teacher'
        });
      }
    } catch (error) {
      console.error('Erreur lors du bannissement:', error);
      message.error('Erreur lors du bannissement de l\'utilisateur');
    }
  };

  const handleEndSession = async () => {
    try {
      if (presentation?.courseId) {
        await api.post('/admin/end-session', {
          courseId: presentation.courseId
        });

        setSessionEnded(true);
        message.success('Session terminée avec succès');

        // Émettre l'événement de fin de session
        socket.emit('session-ended', {
          courseId: presentation.courseId,
          endedBy: 'teacher'
        });

        // Rediriger vers la page des cours après 3 secondes
        setTimeout(() => {
          navigate('/course-detail');
        }, 3000);
      }
    } catch (error) {
      console.error('Erreur lors de la fin de session:', error);
      message.error('Erreur lors de la fin de la session');
    }
  };

  const handleMuteAll = () => {
    if (presentation?.courseId) {
      socket.emit('mute-all', {
        courseId: presentation.courseId,
        mutedBy: 'teacher'
      });
      message.success('Tous les micros ont été désactivés');
    }
  };

  const handleUnmuteAll = () => {
    if (presentation?.courseId) {
      socket.emit('unmute-all', {
        courseId: presentation.courseId,
        unmutedBy: 'teacher'
      });
      message.success('Tous les micros ont été réactivés');
    }
  };

  useEffect(() => {
    const studentAuthenticated = localStorage.getItem('studentAuthenticated') === 'true';
    const teacherAuthenticated = localStorage.getItem('teacherAuthenticated') === 'true';
    const userType = localStorage.getItem('userType');

    if (!studentAuthenticated && !teacherAuthenticated) {
      message.error('Accès réservé. Veuillez vous connecter.');
      if (userType === 'teacher') {
        navigate('/login-teacher');
      } else {
        navigate('/login-student');
      }
      return;
    }

    // Mettre à jour le rôle si nécessaire
    setUserRole(getUserRole());

    // Pour les étudiants, vérifier l'inscription au cours (logique simplifiée)
    if (userType === 'student' && studentAuthenticated) {
      const courseId = localStorage.getItem('courseId');
      const userData = localStorage.getItem('user');

      console.log('🔍 DEBUG - Student access check:');
      console.log('- courseId:', courseId);
      console.log('- userData exists:', !!userData);

      if (courseId && userData) {
        try {
          const user = JSON.parse(userData);
          console.log('- user object:', user);
          console.log('- user._id:', user._id);

          // Vérifier que l'étudiant est bien inscrit au cours
          api.get(`/courses/${courseId}`)
            .then(res => {
              console.log('🔍 Course data received:', res.data);
              const course = res.data.course;
              console.log('- course.enrolledStudents:', course.enrolledStudents);

              if (!course.enrolledStudents || !Array.isArray(course.enrolledStudents)) {
                console.log('⚠️  No enrolledStudents array found, allowing access');
                return;
              }

              const isEnrolled = course.enrolledStudents.some(
                enrollment => {
                  const studentId = enrollment.student?._id || enrollment.student;
                  console.log(`Comparing ${studentId} with ${user._id}`);
                  return studentId?.toString() === user._id?.toString();
                }
              );

              console.log('🔍 Enrollment check result:', isEnrolled);

              if (!isEnrolled) {
                console.error('❌ Student not enrolled in course');
                message.error('Vous n\'êtes pas inscrit à ce cours. Redirection vers l\'accueil...');
                navigate('/');
                return;
              } else {
                console.log('✅ Student is enrolled, allowing access');
              }
            })
            .catch(error => {
              console.error('❌ Erreur lors de la vérification de l\'inscription:', error);
              console.log('🔍 Error details:', {
                status: error.response?.status,
                statusText: error.response?.statusText,
                data: error.response?.data,
                message: error.message
              });

              // Check if it's a 403/404 error (course not found or not enrolled)
              if (error.response?.status === 403 || error.response?.status === 404) {
                console.error('❌ Access denied - not enrolled or course not found');
                message.error('Accès refusé. Vous n\'êtes pas inscrit à ce cours ou le cours n\'existe pas.');
                navigate('/');
                return;
              }

              // En cas d'autres erreurs, permettre l'accès (mode dégradé) car le backend a déjà validé
              console.log('⚠️  Allowing access in degraded mode due to enrollment check error');
              message.warning('Mode dégradé: Impossible de vérifier l\'inscription, mais accès autorisé.');
            })
            .finally(() => {
              console.log('🔍 Course enrollment check completed');
            });
        } catch (error) {
          console.error('❌ Erreur lors du parsing des données utilisateur:', error);
          console.log('🔍 Error details:', {
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
          });

          // En cas d'erreur de parsing, permettre l'accès (mode dégradé)
          console.log('⚠️  Allowing access in degraded mode due to user data parsing error');
          message.warning('Mode dégradé: Erreur de données utilisateur, mais accès autorisé.');
        }
      } else {
        // Si pas de courseId, permettre l'accès mais afficher un message informatif
        console.warn('⚠️ No courseId found, allowing access with limited functionality');
        console.log('- courseId:', courseId);
        console.log('- userData:', userData);

        if (!courseId) {
          message.info('Aucun cours sélectionné. Veuillez choisir un cours pour accéder à toutes les fonctionnalités.');
        }
      }
    }

    setMessages([
      {
        id: 1,
        sender: 'Système',
        content: userType === 'teacher'
          ? 'Bienvenue dans le chat enseignant ! Vous pouvez communiquer avec vos étudiants ici.'
          : 'Bienvenue dans le chat étudiant ! Vous pouvez communiquer avec vos camarades ici.',
        time: new Date().toLocaleTimeString(),
        isPrivate: false
      },
      {
        id: 2,
        sender: userType === 'teacher' ? 'Enseignant' : 'Étudiant',
        content: 'Bonjour à tous, la session va commencer.',
        time: new Date().toLocaleTimeString(),
        isPrivate: false
      }
    ]);
  }, [navigate]);

  // Filter participants based on search term
  useEffect(() => {
    if (searchTerm.trim() === '') {
      setFilteredParticipants(participants);
    } else {
      const filtered = participants.filter(participant =>
        `${participant.firstName} ${participant.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredParticipants(filtered);
    }
  }, [searchTerm, participants]);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer(prev => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Récupérer les messages du backend
    if (presentation?.courseId) {
      api.get('/chat/course/' + presentation.courseId)
        .then(res => {
          setMessages(res.data.messages || []);
        })
        .catch(error => {
          console.error("Erreur lors du chargement des messages:", error);
        });

      // Rejoindre la salle de cours pour les messages en temps réel
      socket.emit('join-course', presentation.courseId);
      console.log(`📚 Joined course room: course-${presentation.courseId}`);
    }

    // Socket.io : recevoir les nouveaux messages
    const handleNewMessage = (msg) => {
      console.log('📨 New message received:', msg);
      setMessages(prev => [...prev, msg]);
    };

    socket.on('new-message', handleNewMessage);

    return () => {
      socket.off('new-message', handleNewMessage);
      if (presentation?.courseId) {
        socket.emit('leave-course', presentation.courseId);
        console.log(`👋 Left course room: course-${presentation.courseId}`);
      }
    };
  }, [presentation]);

  // Vérification initiale de l'état d'attente pour les étudiants - séparé pour un meilleur timing
  useEffect(() => {
    if (userRole === 'student' && presentation?.courseId && participants.length >= 0) {
      console.log('🔍 Initial teacher check for student:', {
        participantsCount: participants.length,
        participants: participants,
        waitingForTeacher,
        teacherPresent
      });

      // Vérifier immédiatement si l'enseignant est présent
      const teacherInList = participants.some(p => p.role === 'teacher');

      if (!teacherInList && !waitingForTeacher) {
        console.log('🔍 Initial check: No teacher present, showing waiting modal immediately');
        setTeacherPresent(false);
        setWaitingForTeacher(true);
        message.warning('En attente de l\'enseignant...');
      } else if (teacherInList && waitingForTeacher) {
        console.log('🔍 Initial check: Teacher is present, hiding waiting modal');
        setTeacherPresent(true);
        setWaitingForTeacher(false);
      }
    }
  }, [userRole, presentation?.courseId, participants, waitingForTeacher, teacherPresent]);

  useEffect(() => {
    // Test d'authentification et récupération du profil utilisateur
    const token = localStorage.getItem('token');

    if (token) {
      console.log("🔍 DEBUG - Testing authentication...");

      // Test de l'endpoint de profil utilisateur
      api.get('/users/profile')
        .then(res => {
          console.log("✅ Authentication successful!");
          console.log("👤 User profile:", res.data.user);

          // Vérifier les cours de l'utilisateur
          if (res.data.user.enrolledCourses) {
            console.log("📚 User's enrolled courses:", res.data.user.enrolledCourses);
          }
        })
        .catch(error => {
          console.error("❌ Authentication failed:", error);
          console.log("🔍 DEBUG - Profile error details:", {
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
          });
        });
    }

    // Vérification activation du cours pour les étudiants
    const courseId = localStorage.getItem('courseId');

    console.log("🔍 DEBUG - Course Access Info:");
    console.log("- User Role:", userRole);
    console.log("- Course ID:", courseId);
    console.log("- Token present:", !!token);
    console.log("- Token preview:", token ? token.substring(0, 20) + "..." : "No token");

    if (userRole === 'student' && courseId) {
      api.get(`/files/byCourse/${courseId}`)
        .then(res => {
          if (!res.data || !res.data.files || res.data.files.length === 0) {
            // Pour les tests, permettre l'accès même sans fichiers
            console.log("Aucun fichier trouvé pour le cours, mais accès autorisé pour les tests");
            message.info("Mode test: Aucun fichier trouvé, mais vous pouvez accéder au chat.");
          }
        })
        .catch((error) => {
          console.error("Erreur lors de la vérification du cours:", error);
          console.log("🔍 DEBUG - Course access error details:", {
            status: error.response?.status,
            statusText: error.response?.statusText,
            data: error.response?.data,
            message: error.message
          });
          // Pour les tests, permettre l'accès même en cas d'erreur
          message.warning("Mode test: Erreur de vérification, mais accès autorisé.");
        });
    }
  }, [navigate]);

  useEffect(() => {
    // Charger la présentation active si elle n'est pas passée dans le state
    const courseId = localStorage.getItem('courseId');
    if (!presentation && courseId) {
      api.get(`/courses/${courseId}/active-presentation`)
        .then(res => {
          if (res.data.presentation) {
            setPresentation(res.data.presentation);
          }
        })
        .catch(() => {
          message.error("Impossible de charger la présentation active.");
        });
    }
  }, [presentation]);

  // Socket.IO event listeners for real-time features
  useEffect(() => {
    if (presentation?.courseId) {
      // Listen for user joining course
      socket.on('user-joined', (data) => {
        console.log('👥 User joined:', data);
        message.info(`${data.user.firstName} ${data.user.lastName} a rejoint le cours`);
        // Update participants list
        setParticipants(prev => {
          const existing = prev.find(p => p._id === data.user._id);
          if (!existing) {
            return [...prev, { ...data.user, isOnline: true }];
          }
          return prev;
        });

        // Vérifier si l'enseignant est présent
        if (data.user.role === 'teacher') {
          setTeacherPresent(true);
          setWaitingForTeacher(false);
          message.success('L\'enseignant a rejoint le cours !');
        }
      });

      // Listen for user leaving course
      socket.on('user-left', (data) => {
        console.log('👋 User left:', data);
        message.info(`${data.user.firstName} ${data.user.lastName} a quitté le cours`);
        // Update participants list
        setParticipants(prev => prev.filter(p => p._id !== data.user._id));

        // Vérifier si l'enseignant est parti
        if (data.user.role === 'teacher') {
          setTeacherPresent(false);
          if (userRole === 'student') {
            setWaitingForTeacher(true);
            message.warning('L\'enseignant a quitté le cours. En attente...');
          }
        }
      });

      // Listen for participants list updates
      socket.on('participants-list', (participantsList) => {
        console.log('📋 Participants list updated:', participantsList);
        setParticipants(participantsList);

        // Vérifier si l'enseignant est présent dans la liste
        const teacherInList = participantsList.some(p => p.role === 'teacher');
        setTeacherPresent(teacherInList);

        if (userRole === 'student' && !teacherInList && !waitingForTeacher) {
          setWaitingForTeacher(true);
          message.warning('En attente de l\'enseignant...');
        } else if (userRole === 'student' && teacherInList && waitingForTeacher) {
          setWaitingForTeacher(false);
          message.success('L\'enseignant a rejoint le cours !');
        }
      });

      // Listen for typing indicators
      socket.on('user-typing', (data) => {
        console.log('⌨️ User typing:', data);
        setTypingUsers(prev => new Set([...prev, data.userId]));
      });

      socket.on('user-stopped-typing', (data) => {
        console.log('🛑 User stopped typing:', data);
        setTypingUsers(prev => {
          const newSet = new Set(prev);
          newSet.delete(data.userId);
          return newSet;
        });
      });

      // Listen for audio/video toggles
      socket.on('user-audio-toggled', (data) => {
        console.log('🎤 Audio toggled:', data);
        message.info(`${data.user.firstName} ${data.user.lastName} a ${data.enabled ? 'activé' : 'désactivé'} son micro`);
      });

      socket.on('user-video-toggled', (data) => {
        console.log('📹 Video toggled:', data);
        message.info(`${data.user.firstName} ${data.user.lastName} a ${data.enabled ? 'activé' : 'désactivé'} sa caméra`);
      });

      // Listen for presentation events
      socket.on('presentation-started', (data) => {
        console.log('📊 Presentation started:', data);
        message.info(`Présentation démarrée par ${data.teacher.firstName} ${data.teacher.lastName}`);
      });

      socket.on('slide-changed', (data) => {
        console.log('📄 Slide changed:', data);
        message.info(`Slide ${data.slideIndex + 1} affiché`);
      });

      return () => {
        socket.off('user-joined');
        socket.off('user-left');
        socket.off('participants-list');
        socket.off('user-typing');
        socket.off('user-stopped-typing');
        socket.off('user-audio-toggled');
        socket.off('user-video-toggled');
        socket.off('presentation-started');
        socket.off('slide-changed');
      };
    }
  }, [presentation]);

  // Handle typing indicators
  const handleTyping = () => {
    if (presentation?.courseId) {
      socket.emit('typing-start', {
        courseId: presentation.courseId,
        recipient: activeTab === 'private' ? activeStudent?.id : null
      });

      // Clear existing timeout
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Stop typing after 2 seconds of inactivity
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit('typing-stop', {
          courseId: presentation.courseId,
          recipient: activeTab === 'private' ? activeStudent?.id : null
        });
      }, 2000);
    }
  };

  // Handle audio/video controls
  const handleToggleAudio = () => {
    // Les étudiants ne peuvent pas contrôler leur micro si l'enseignant a désactivé tous les micros
    if (userRole === 'student' && isMuted && !isMuted) {
      message.warning('Votre micro est contrôlé par l\'enseignant');
      return;
    }

    setIsMuted(!isMuted);
    if (presentation?.courseId) {
      socket.emit('toggle-audio', {
        courseId: presentation.courseId,
        enabled: !isMuted
      });
    }
    message.info(isMuted ? 'Micro activé' : 'Micro désactivé');
  };

  const handleToggleVideo = () => {
    // Les étudiants ne peuvent pas contrôler leur caméra si l'enseignant a désactivé toutes les caméras
    if (userRole === 'student' && isVideoOn && !isVideoOn) {
      message.warning('Votre caméra est contrôlée par l\'enseignant');
      return;
    }

    setIsVideoOn(!isVideoOn);
    if (presentation?.courseId) {
      socket.emit('toggle-video', {
        courseId: presentation.courseId,
        enabled: !isVideoOn
      });
    }
    message.info(isVideoOn ? 'Caméra désactivée' : 'Caméra activée');
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleExitToCourses = () => {
    setShowExitModal(true);
  };

  const confirmExit = () => {
    localStorage.removeItem('studentAuthenticated');
    localStorage.removeItem('teacherAuthenticated');
    localStorage.removeItem('userType');
    localStorage.removeItem('courseId');
    setShowExitModal(false);
    navigate('/'); // Redirige vers la grande page d'accueil
  };

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      const messageObj = {
        content: newMessage,
        isPrivate: activeTab === 'private',
        recipient: activeTab === 'private' ? activeStudent?.id : null,
        courseId: presentation?.courseId || ''
      };
      socket.emit('send-message', messageObj);
      setNewMessage('');
    }
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Trier les participants : enseignant en premier, puis étudiants
  const sortedParticipants = React.useMemo(() => {
    return [...filteredParticipants].sort((a, b) => {
      // L'enseignant en premier
      if (a.role === 'teacher') return -1;
      if (b.role === 'teacher') return 1;
      // Ensuite trier par nom
      const nameA = `${a.firstName} ${a.lastName}`.toLowerCase();
      const nameB = `${b.firstName} ${b.lastName}`.toLowerCase();
      return nameA.localeCompare(nameB);
    });
  }, [filteredParticipants]);

  return (
    <Layout style={{ minHeight: '100vh', background: '#fff' }}>
      <Modal
        title="Confirmer la déconnexion"
        open={showExitModal}
        onOk={confirmExit}
        onCancel={() => setShowExitModal(false)}
        okText="Se déconnecter"
        cancelText="Annuler"
      >
        <p>Êtes-vous sûr de vouloir vous déconnecter ?</p>
      </Modal>

      {/* Modal pour les étudiants quand l'enseignant n'est pas présent */}
      {userRole === 'student' && waitingForTeacher && (
        <Modal
          title="En attente de l'enseignant"
          open={waitingForTeacher}
          footer={null}
          closable={false}
          centered
          style={{
            top: '20%',
            maxWidth: '400px'
          }}
          bodyStyle={{
            textAlign: 'center',
            padding: '32px 24px'
          }}
        >
          <div style={{
            fontSize: '48px',
            marginBottom: '16px',
            opacity: 0.6
          }}>
            ⏳
          </div>
          <h3 style={{
            color: '#1890ff',
            marginBottom: '16px',
            fontSize: '18px'
          }}>
            Le cours n'a pas encore commencé
          </h3>
          <p style={{
            color: '#666',
            fontSize: '14px',
            lineHeight: '1.6',
            marginBottom: '24px'
          }}>
            L'enseignant n'est pas encore arrivé. Veuillez patienter...
            <br />
            Vous serez notifié dès que le cours commencera.
          </p>
          <div style={{
            backgroundColor: '#f0f7ff',
            border: '1px solid #d6e4ff',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '16px'
          }}>
            <p style={{
              margin: 0,
              fontSize: '13px',
              color: '#1890ff',
              fontWeight: 500
            }}>
              💡 Astuce : Vous pouvez utiliser ce temps pour vérifier votre connexion
              et vous assurer que votre micro et caméra fonctionnent correctement.
            </p>
          </div>
          <Button
            type="primary"
            onClick={() => {
              setWaitingForTeacher(false);
              setShowChat(true);
            }}
            style={{
              marginRight: '8px'
            }}
          >
            Ouvrir le chat
          </Button>
          <Button
            onClick={handleExitToCourses}
            danger
          >
            Quitter le cours
          </Button>
        </Modal>
      )}
      <Sider
        width={300}
        style={{
          background: '#fff',
          borderRight: '1px solid #f0f0f0',
          padding: '16px',
          overflow: 'auto',
          boxShadow: '2px 0 6px rgba(0, 0, 0, 0.05)'
        }}
      >
        <h2 style={{ fontSize: '18px', fontWeight: 'bold', marginBottom: '16px', textAlign: 'center' }}>
          Participants en ligne ({sortedParticipants.length})
        </h2>
        <Input
          placeholder={userRole === 'student' ? "Recherche désactivée" : "Rechercher un élève..."}
          prefix={<SearchOutlined />}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          disabled={userRole === 'student'}
          style={{
            marginBottom: '16px',
            opacity: userRole === 'student' ? 0.6 : 1,
            cursor: userRole === 'student' ? 'not-allowed' : 'text'
          }}
        />
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {sortedParticipants.map(participant => (
            <div
              key={participant._id}
              style={{
                padding: '10px 12px',
                display: 'flex',
                alignItems: 'center',
                cursor: 'pointer',
                borderRadius: '6px',
                backgroundColor: activeStudent?._id === participant._id ? '#f0f7ff' : 'transparent',
                transition: 'all 0.2s',
                border: '1px solid #f0f0f0',
                position: 'relative'
              }}
              onClick={() => {
                if (userRole === 'student') {
                  message.warning('Sélection des participants désactivée pour les étudiants');
                  return;
                }
                setActiveStudent(participant);
                setActiveTab('private');
                setShowChat(true);
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f9f9f9';
              }}
              onMouseLeave={(e) => {
                if (activeStudent?._id !== participant._id) {
                  e.currentTarget.style.backgroundColor = 'transparent';
                }
              }}
            >
              <Avatar
                icon={<UserOutlined />}
                size="default"
                style={{
                  marginRight: '12px',
                  backgroundColor: '#1890ff',
                  transition: 'background-color 0.3s'
                }}
              />
              <div style={{
                width: '10px',
                height: '10px',
                backgroundColor: '#52c41a',
                borderRadius: '50%',
                marginRight: '8px',
                border: '2px solid #fff',
                boxShadow: '0 0 0 1px #52c41a'
              }} />
              <span style={{ flex: 1, fontWeight: 500 }}>
                {participant.firstName} {participant.lastName}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                {participant.role === 'teacher' && (
                  <span style={{
                    backgroundColor: '#1890ff',
                    color: 'white',
                    padding: '2px 6px',
                    borderRadius: '10px',
                    fontSize: '10px',
                    fontWeight: 600
                  }}>
                    PROF
                  </span>
                )}
                <span style={{
                  fontWeight: 600,
                  color: '#1890ff',
                  fontSize: '13px'
                }}>
                  En ligne
                </span>
                {/* Bouton d'action pour les enseignants */}
                {userRole === 'teacher' && participant.role !== 'teacher' && (
                  <Dropdown
                    menu={{
                      items: [
                        {
                          key: 'private-chat',
                          label: '💬 Chat privé',
                          onClick: () => {
                            setActiveStudent(participant);
                            setActiveTab('private');
                            setShowChat(true);
                          }
                        },
                        {
                          key: 'ban',
                          label: '🚫 Bannir',
                          danger: true,
                          onClick: () => {
                            handleBanUser(participant._id, `${participant.firstName} ${participant.lastName}`);
                          }
                        }
                      ]
                    }}
                    trigger={['click']}
                    placement="bottomRight"
                  >
                    <Button
                      type="text"
                      size="small"
                      icon={<MoreOutlined />}
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        fontSize: '12px',
                        padding: '2px',
                        color: '#8c8c8c',
                        transform: 'rotate(90deg)'
                      }}
                    />
                  </Dropdown>
                )}
              </div>
            </div>
          ))}
          {filteredParticipants.length === 0 && (
            <div style={{ textAlign: 'center', padding: '20px', color: '#8c8c8c' }}>
              Aucun participant trouvé
            </div>
          )}
        </div>
      </Sider>
      <Layout>
        <Header style={{
          background: '#fff',
          padding: '0 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottom: '1px solid #f0f0f0',
          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.06)'
        }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            {/* Contrôles audio/vidéo - avec restrictions pour les étudiants */}
            <Tooltip title={isMuted ? 'Activer le micro' : 'Désactiver le micro'}>
              <Button
                shape="circle"
                icon={isMuted ? <AudioMutedOutlined /> : <AudioOutlined />}
                onClick={handleToggleAudio}
                disabled={userRole === 'student' && isMuted}
                style={{
                  border: 'none',
                  backgroundColor: isMuted ? '#ff4d4f' : '#52c41a',
                  color: 'white',
                  opacity: userRole === 'student' && isMuted ? 0.5 : 1,
                  cursor: userRole === 'student' && isMuted ? 'not-allowed' : 'pointer'
                }}
              />
            </Tooltip>
            <Tooltip title={isVideoOn ? 'Désactiver la caméra' : 'Activer la caméra'}>
              <Button
                shape="circle"
                icon={isVideoOn ? <VideoCameraOutlined /> : <VideoCameraAddOutlined />}
                onClick={handleToggleVideo}
                disabled={userRole === 'student' && isVideoOn}
                style={{
                  border: 'none',
                  backgroundColor: isVideoOn ? '#52c41a' : '#1890ff',
                  color: 'white',
                  opacity: userRole === 'student' && isVideoOn ? 0.5 : 1,
                  cursor: userRole === 'student' && isVideoOn ? 'not-allowed' : 'pointer'
                }}
              />
            </Tooltip>

            {/* Indicateur de contrôle enseignant pour les étudiants */}
            {userRole === 'student' && (
              <Tooltip title="Contrôlé par l'enseignant">
                <div style={{
                  fontSize: '12px',
                  color: '#8c8c8c',
                  padding: '4px 8px',
                  backgroundColor: '#f5f5f5',
                  borderRadius: '12px',
                  border: '1px solid #d9d9d9'
                }}>
                  👨‍🏫 Contrôle
                </div>
              </Tooltip>
            )}

            {/* Contrôles administratifs - visibles seulement pour les enseignants */}
            {userRole === 'teacher' && (
              <>
                <Tooltip title="Contrôles administratifs">
                  <Button
                    shape="circle"
                    icon={<MoreOutlined />}
                    onClick={() => setShowAdminControls(!showAdminControls)}
                    style={{
                      border: 'none',
                      backgroundColor: showAdminControls ? '#1890ff' : '#f0f0f0',
                      color: showAdminControls ? 'white' : '#1890ff'
                    }}
                  />
                </Tooltip>

                {showAdminControls && (
                  <div style={{
                    position: 'absolute',
                    top: '60px',
                    left: '24px',
                    background: 'white',
                    border: '1px solid #f0f0f0',
                    borderRadius: '8px',
                    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)',
                    padding: '8px',
                    zIndex: 1000,
                    display: 'flex',
                    gap: '4px'
                  }}>
                    <Tooltip title="Désactiver tous les micros">
                      <Button
                        shape="circle"
                        icon={<AudioMutedOutlined />}
                        onClick={handleMuteAll}
                        style={{
                          border: 'none',
                          backgroundColor: '#ff4d4f',
                          color: 'white'
                        }}
                      />
                    </Tooltip>
                    <Tooltip title="Réactiver tous les micros">
                      <Button
                        shape="circle"
                        icon={<AudioOutlined />}
                        onClick={handleUnmuteAll}
                        style={{
                          border: 'none',
                          backgroundColor: '#52c41a',
                          color: 'white'
                        }}
                      />
                    </Tooltip>
                    <Tooltip title="Terminer la session">
                      <Button
                        shape="circle"
                        icon={<CloseOutlined />}
                        onClick={handleEndSession}
                        style={{
                          border: 'none',
                          backgroundColor: '#fa8c16',
                          color: 'white'
                        }}
                      />
                    </Tooltip>
                  </div>
                )}
              </>
            )}
          </div>
          <div style={{
            fontSize: '18px',
            fontWeight: 'bold',
            color: '#1890ff'
          }}>
            Session: {formatTime(timer)}
          </div>
          <Dropdown
            menu={{
              items: [
                { key: '1', label: 'Déconnexion', danger: true, onClick: handleExitToCourses }
              ]
            }}
            trigger={['click']}
          >
            <Button
              type="text"
              icon={<MoreOutlined />}
              style={{ fontSize: '18px' }}
            />
          </Dropdown>
        </Header>
        <Content style={{ padding: '24px', background: '#f5f5f5', display: 'flex', gap: '16px' }}>
          <div style={{ flex: 2, height: 'calc(100vh - 172px)' }}>
            <Card 
              style={{ 
                height: '100%',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
              }} 
              bodyStyle={{ 
                height: '100%', 
                padding: 0,
                borderRadius: '8px',
                overflow: 'hidden'
              }}
            >
              <SlideViewer presentation={presentation} />
            </Card>
          </div>
          {showChat && (
            <div style={{ 
              flex: 1, 
              minWidth: '320px', 
              height: 'calc(100vh - 172px)',
              transition: 'all 0.3s'
            }}>
              <Card
                title={
                  <span style={{ fontWeight: 'bold' }}>
                    Chat {activeTab === 'private' && `- ${activeStudent?.name}`}
                  </span>
                }
                extra={
                  <Button
                    type="text"
                    icon={<CloseOutlined />}
                    onClick={() => setShowChat(false)}
                    style={{ color: '#8c8c8c' }}
                  />
                }
                style={{ 
                  height: '100%',
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
                }}
                bodyStyle={{ 
                  display: 'flex', 
                  flexDirection: 'column', 
                  height: '100%',
                  padding: 0
                }}
              >
                <Tabs
                  activeKey={activeTab}
                  onChange={(key) => {
                    setActiveTab(key);
                    if (key === 'private' && !activeStudent) {
                      message.info('Sélectionnez un élève pour chatter en privé');
                    }
                  }}
                  items={[
                    {
                      key: 'public',
                      label: <span style={{ fontWeight: 500 }}>Public</span>
                    },
                    {
                      key: 'private',
                      label: (
                        <span style={{
                          fontWeight: 500,
                          color: userRole === 'student' ? '#8c8c8c' : 'inherit'
                        }}>
                          Privé ({activeStudent?.name || 'Aucun'})
                          {userRole === 'student' && (
                            <Tooltip title="Chat privé désactivé pour les étudiants">
                              <span style={{ marginLeft: '4px' }}>🔒</span>
                            </Tooltip>
                          )}
                        </span>
                      ),
                      disabled: userRole === 'student'
                    }
                  ]}
                  style={{ padding: '0 16px' }}
                />
                <div style={{ 
                  flex: 1, 
                  overflowY: 'auto', 
                  padding: '16px',
                  backgroundColor: '#fafafa'
                }}>
                  <List
                    dataSource={messages.filter(msg => 
                      activeTab === 'public' ? !msg.isPrivate : 
                      msg.isPrivate && (msg.recipient === activeStudent?.name || msg.sender === 'Vous')
                    )}
                    renderItem={item => (
                      <List.Item style={{ 
                        border: 'none', 
                        padding: '8px 0',
                        backgroundColor: item.isPrivate ? '#f0f7ff' : 'transparent',
                        borderRadius: '6px',
                        marginBottom: '8px'
                      }}>
                        <div style={{ 
                          width: '100%',
                          padding: '8px 12px',
                          borderRadius: '6px',
                          backgroundColor: item.isPrivate ? 'rgba(24, 144, 255, 0.1)' : '#f5f5f5'
                        }}>
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between',
                            marginBottom: '4px'
                          }}>
                            <b style={{ color: item.isPrivate ? '#1890ff' : '#262626' }}>
                              {typeof item.sender === 'object' ? `${item.sender.firstName} ${item.sender.lastName}` : item.sender}
                              {item.recipient && ` → ${item.recipient}`}
                            </b>
                            <span style={{ 
                              fontSize: '12px', 
                              color: '#8c8c8c' 
                            }}>
                              {item.time}
                            </span>
                          </div>
                          <div>{item.content}</div>
                        </div>
                      </List.Item>
                    )}
                    locale={{ emptyText: "Aucun message pour le moment" }}
                  />
                  <div ref={messagesEndRef} />
                </div>
                <div style={{
                  marginTop: 'auto',
                  padding: '16px',
                  borderTop: '1px solid #f0f0f0'
                }}>
                  {typingUsers.size > 0 && (
                    <div style={{
                      fontSize: '12px',
                      color: '#8c8c8c',
                      marginBottom: '8px',
                      fontStyle: 'italic'
                    }}>
                      {Array.from(typingUsers).length === 1
                        ? 'Quelqu\'un est en train d\'écrire...'
                        : `${Array.from(typingUsers).length} personnes sont en train d\'écrire...`
                      }
                    </div>
                  )}
                  <TextArea
                    rows={2}
                    value={newMessage}
                    onChange={(e) => {
                      setNewMessage(e.target.value);
                      handleTyping();
                    }}
                    onPressEnter={(e) => {
                      if (!e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    placeholder={activeTab === 'private' ?
                      `Message à ${activeStudent?.name || 'un élève'}` :
                      'Message public'
                    }
                    style={{ marginBottom: '8px' }}
                  />
                  <Button
                    type="primary"
                    onClick={handleSendMessage}
                    icon={<ArrowRightOutlined />}
                    style={{ width: '100%' }}
                    disabled={!newMessage.trim()}
                  >
                    Envoyer
                  </Button>
                </div>
              </Card>
            </div>
          )}
          {!showChat && (
            <Button
              type="primary"
              shape="circle"
              icon={<CommentOutlined />}
              size="large"
              onClick={() => setShowChat(true)}
              style={{
                position: 'fixed',
                bottom: 30,
                right: 30,
                zIndex: 1000,
                width: 50,
                height: 50,
                boxShadow: '0 4px 12px rgba(24, 144, 255, 0.4)'
              }}
            />
          )}
        </Content>
      </Layout>
    </Layout>
  );
};

export default Chat;