import React, { useState, useEffect } from 'react';
import { Card, Typography, Button, Avatar, List, Spin, message, Modal, Dropdown, Menu } from 'antd';
import {
  ClockCircleOutlined,
  UserOutlined,
  TeamOutlined,
  PlayCircleOutlined,
  LogoutOutlined,
  MessageOutlined,
  UserDeleteOutlined,
  MoreOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../config/api';
import { io } from 'socket.io-client';

const { Title, Paragraph } = Typography;

const socket = io(import.meta.env.VITE_API_URL.replace('/api', ''), {
  auth: { token: localStorage.getItem('token') }
});

const CourseWaitingRoom = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [courseStatus, setCourseStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [connectedUsers, setConnectedUsers] = useState([]);
  const [sessionStarted, setSessionStarted] = useState(false);
  const [showExitModal, setShowExitModal] = useState(false);

  const courseId = localStorage.getItem('courseId');
  const userType = localStorage.getItem('userType');

  useEffect(() => {
    if (!courseId) {
      message.error('Aucun cours sélectionné');
      navigate('/');
      return;
    }

    // Vérifier le statut du cours
    checkCourseStatus();

    // Rejoindre la salle de cours pour les mises à jour en temps réel
    socket.emit('join-course', courseId);

    // Écouter les événements de session
    socket.on('course-session-started', (data) => {
      console.log('📚 Session started:', data);
      setSessionStarted(true);
      message.success('Le cours va commencer ! Redirection vers la session...');

      // Rediriger vers le chat après un court délai
      setTimeout(() => {
        navigate('/chat', {
          state: {
            presentation: data.session.presentation || null,
            courseTitle: courseStatus?.course?.title
          }
        });
      }, 2000);
    });

    socket.on('course-session-ended', (data) => {
      console.log('🏁 Session ended:', data);
      message.info('La session de cours est terminée');
    });

    socket.on('participants-list', (participants) => {
      setConnectedUsers(participants);
    });

    socket.on('user-joined', (data) => {
      console.log('👥 User joined:', data);
      // Mettre à jour la liste des participants
      setConnectedUsers(prev => {
        const exists = prev.some(user => user._id === data.user._id);
        if (!exists) {
          return [...prev, { ...data.user, isOnline: true, isTeacher: data.user.role === 'teacher' }];
        }
        return prev;
      });
    });

    socket.on('user-left', (data) => {
      console.log('👋 User left:', data);
      // Retirer l'utilisateur de la liste
      setConnectedUsers(prev => prev.filter(user => user._id !== data.user._id));
    });

    socket.on('user-banned', (data) => {
      console.log('🚫 User banned:', data);
      // Retirer l'utilisateur banni de la liste
      setConnectedUsers(prev => prev.filter(user => user._id !== data.userId));

      // Si l'utilisateur banni est l'utilisateur actuel, le déconnecter
      const currentUser = JSON.parse(localStorage.getItem('user'));
      if (currentUser && currentUser._id === data.userId) {
        message.error('Vous avez été banni de cette session de cours');
        setTimeout(() => {
          handleExit();
        }, 2000);
      } else {
        message.info(`${data.userName} a été banni de la session`);
      }
    });

    socket.on('force-disconnect', (data) => {
      console.log('🔌 Force disconnect:', data);
      message.error(data.reason || 'Vous avez été déconnecté de force');
      setTimeout(() => {
        handleExit();
      }, 2000);
    });

    return () => {
      socket.off('course-session-started');
      socket.off('course-session-ended');
      socket.off('participants-list');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('user-banned');
      socket.off('force-disconnect');
      socket.emit('leave-course', courseId);
    };
  }, [courseId, navigate]);

  const checkCourseStatus = async () => {
    try {
      setLoading(true);
      const response = await api.get(`/courses/${courseId}/status`);

      if (response.data.status.canJoin) {
        // Le cours est déjà en session, rediriger vers le chat
        navigate('/chat', {
          state: {
            presentation: response.data.status.activeSession?.presentation || null,
            courseTitle: response.data.status.course.title
          }
        });
        return;
      }

      setCourseStatus(response.data.status);
    } catch (error) {
      console.error('Erreur lors de la vérification du statut:', error);
      message.error('Impossible de vérifier le statut du cours');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const handleExit = () => {
    setShowExitModal(true);
  };

  const confirmExit = () => {
    localStorage.removeItem('studentAuthenticated');
    localStorage.removeItem('teacherAuthenticated');
    localStorage.removeItem('userType');
    localStorage.removeItem('courseId');
    setShowExitModal(false);
    navigate('/');
  };

  const handleRefresh = () => {
    checkCourseStatus();
  };

  const handlePrivateChat = (user) => {
    // Stocker l'utilisateur sélectionné pour le chat privé
    localStorage.setItem('privateChatUser', JSON.stringify({
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role
    }));

    // Naviguer vers le chat avec les informations du chat privé
    navigate('/chat', {
      state: {
        isPrivateChat: true,
        privateChatUser: user,
        courseTitle: courseStatus?.course?.title
      }
    });
  };

  const handleBanUser = async (user) => {
    try {
      // Vérifier que l'utilisateur actuel est enseignant ou admin
      const currentUser = JSON.parse(localStorage.getItem('user'));
      if (currentUser.role !== 'teacher' && currentUser.role !== 'admin') {
        message.error('Seuls les enseignants et administrateurs peuvent bannir des utilisateurs');
        return;
      }

      // Émettre l'événement de bannissement via Socket.IO
      socket.emit('user-banned', {
        userId: user._id,
        courseId: courseId,
        bannedBy: currentUser
      });

      message.success(`${user.firstName} ${user.lastName} a été banni du cours`);
    } catch (error) {
      console.error('Erreur lors du bannissement:', error);
      message.error('Erreur lors du bannissement de l\'utilisateur');
    }
  };

  const getUserActions = (user) => {
    const currentUser = JSON.parse(localStorage.getItem('user'));
    const isCurrentUser = currentUser._id === user._id;
    const canManageUsers = currentUser.role === 'teacher' || currentUser.role === 'admin';

    const menuItems = [];

    // Ne pas afficher d'actions pour l'utilisateur actuel
    if (isCurrentUser) {
      return null;
    }

    // Ajouter l'option de chat privé pour tous les utilisateurs
    menuItems.push({
      key: 'private-chat',
      icon: <MessageOutlined />,
      label: 'Chat privé',
      onClick: () => handlePrivateChat(user)
    });

    // Ajouter l'option de bannissement pour les enseignants/admins
    if (canManageUsers) {
      menuItems.push({
        key: 'ban-user',
        icon: <UserDeleteOutlined />,
        label: 'Banir de la session',
        danger: true,
        onClick: () => handleBanUser(user)
      });
    }

    return menuItems;
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#f5f5f5'
      }}>
        <Spin size="large" />
      </div>
    );
  }

  if (!courseStatus) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#f5f5f5'
      }}>
        <Card style={{ maxWidth: 400, textAlign: 'center' }}>
          <Title level={4}>Erreur</Title>
          <Paragraph>Impossible de charger les informations du cours.</Paragraph>
          <Button onClick={() => navigate('/')}>Retour à l'accueil</Button>
        </Card>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      padding: '20px'
    }}>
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

      <div style={{
        maxWidth: '800px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
      }}>
        {/* Header */}
        <Card style={{
          background: 'rgba(255, 255, 255, 0.95)',
          backdropFilter: 'blur(10px)',
          border: 'none',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div>
              <Title level={2} style={{ margin: 0, color: '#1890ff' }}>
                {courseStatus.course.title}
              </Title>
              <Paragraph style={{ margin: 0, color: '#666' }}>
                Enseignant: {courseStatus.course.teacher.firstName} {courseStatus.course.teacher.lastName}
              </Paragraph>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button
                icon={<LogoutOutlined />}
                onClick={handleExit}
                danger
              >
                Quitter
              </Button>
            </div>
          </div>
        </Card>

        {/* Main Content */}
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '20px' }}>
          {/* Waiting Area */}
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ClockCircleOutlined style={{ color: '#faad14' }} />
                Salle d'attente
              </div>
            }
            style={{
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              border: 'none',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
            }}
          >
            <div style={{
              textAlign: 'center',
              padding: '40px 20px',
              minHeight: '300px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center'
            }}>
              <div style={{
                fontSize: '64px',
                color: '#faad14',
                marginBottom: '20px'
              }}>
                <ClockCircleOutlined />
              </div>

              <Title level={3} style={{ color: '#faad14', marginBottom: '16px' }}>
                En attente du démarrage du cours
              </Title>

              <Paragraph style={{ fontSize: '16px', color: '#666' }}>
                {courseStatus.message}
              </Paragraph>

              <Paragraph style={{ fontSize: '14px', color: '#999' }}>
                Vous serez automatiquement redirigé vers la session dès que l'enseignant la démarrera.
              </Paragraph>

              <div style={{
                marginTop: '20px',
                padding: '16px',
                background: '#f6ffed',
                border: '1px solid #b7eb8f',
                borderRadius: '8px'
              }}>
                <Paragraph style={{ margin: 0, color: '#52c41a' }}>
                  <strong>💡 Astuce:</strong> Vous pouvez fermer cette fenêtre et revenir plus tard.
                  Vous recevrez une notification dès que le cours commencera.
                </Paragraph>
              </div>
            </div>
          </Card>

          {/* Participants */}
          <Card
            title={
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <TeamOutlined style={{ color: '#1890ff' }} />
                Participants connectés ({connectedUsers.length})
              </div>
            }
            style={{
              background: 'rgba(255, 255, 255, 0.95)',
              backdropFilter: 'blur(10px)',
              border: 'none',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
            }}
            extra={
              <Button
                type="text"
                size="small"
                onClick={handleRefresh}
                style={{ color: '#1890ff' }}
              >
                Actualiser
              </Button>
            }
          >
            <List
              dataSource={connectedUsers}
              renderItem={(user) => {
                const actions = getUserActions(user);

                return (
                  <List.Item
                    style={{ padding: '8px 0' }}
                    actions={actions ? [
                      <Dropdown
                        key="actions"
                        menu={{
                          items: actions.map(action => ({
                            key: action.key,
                            icon: action.icon,
                            label: action.label,
                            danger: action.danger,
                            onClick: action.onClick
                          }))
                        }}
                        trigger={['click']}
                      >
                        <Button
                          type="text"
                          icon={<MoreOutlined />}
                          size="small"
                          style={{ color: '#1890ff' }}
                        />
                      </Dropdown>
                    ] : []}
                  >
                    <List.Item.Meta
                      avatar={
                        <Avatar
                          icon={<UserOutlined />}
                          style={{
                            backgroundColor: user.isTeacher ? '#1890ff' : user.isOnline ? '#52c41a' : '#d9d9d9'
                          }}
                        />
                      }
                      title={
                        <span style={{ fontWeight: user.isTeacher ? 'bold' : 'normal' }}>
                          {user.firstName} {user.lastName}
                          {user.isTeacher && ' (Enseignant)'}
                        </span>
                      }
                      description={
                        <span style={{
                          fontSize: '12px',
                          color: user.isOnline ? '#52c41a' : '#999',
                          fontWeight: 'bold'
                        }}>
                          {user.isOnline ? 'En ligne' : 'Hors ligne'}
                        </span>
                      }
                    />
                  </List.Item>
                );
              }}
              locale={{ emptyText: 'Aucun participant connecté' }}
            />
          </Card>
        </div>

        {/* Course Info */}
        <Card
          title="Informations du cours"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(10px)',
            border: 'none',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.1)'
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div>
              <strong>Département:</strong> {courseStatus.course.department}
            </div>
            <div>
              <strong>Niveau:</strong> {courseStatus.course.level}
            </div>
            <div>
              <strong>Statut:</strong>
              <span style={{
                color: courseStatus.course.isActive ? '#52c41a' : '#ff4d4f',
                marginLeft: '8px'
              }}>
                {courseStatus.course.isActive ? 'Actif' : 'Inactif'}
              </span>
            </div>
            <div>
              <strong>Étudiants inscrits:</strong> {courseStatus.course.enrolledStudents?.length || 0}
            </div>
          </div>

          {courseStatus.course.description && (
            <div style={{ marginTop: '16px' }}>
              <strong>Description:</strong>
              <Paragraph style={{ marginTop: '8px' }}>
                {courseStatus.course.description}
              </Paragraph>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default CourseWaitingRoom;
