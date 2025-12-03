import React, { useState } from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined, BookOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../config/api';

const LoginStudent = () => {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onFinish = async (values) => {
    setLoading(true);
    try {
      const res = await api.post('/auth/login', {
        matricule: values.matricule,
        password: values.password,
      });

      // Vérifier si la réponse contient un message d'erreur
      if (res.data.message && res.data.message.includes('incorrect')) {
        message.error('Matricule ou mot de passe incorrect');
        setLoading(false);
        return;
      }

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      // Use the actual role from database instead of hardcoding
      const actualRole = res.data.user.role;
      localStorage.setItem('userType', actualRole);

      // Set appropriate authentication flag based on actual role
      if (actualRole === 'student') {
        localStorage.setItem('studentAuthenticated', 'true');
      } else if (actualRole === 'teacher') {
        localStorage.setItem('teacherAuthenticated', 'true');
      }

      localStorage.setItem('courseId', values.courseId);
      localStorage.setItem('students', 'true'); // Set students flag as requested

      // First, validate that the user is enrolled in the course
      try {
        const courseRes = await api.get(`/courses/${values.courseId}`);

        if (actualRole === 'student') {
          // Check if student is enrolled in the course
          const user = res.data.user;
          const isEnrolled = courseRes.data.course.enrolledStudents?.some(
            enrollment => {
              const studentId = enrollment.student?._id || enrollment.student;
              return studentId?.toString() === user._id?.toString();
            }
          );

          if (!isEnrolled) {
            message.error('Vous n\'êtes pas inscrit à ce cours. Veuillez contacter votre enseignant.');
            setLoading(false);
            return;
          }
        }

        // Check course status to determine if there's an active presentation
        const statusRes = await api.get(`/courses/${values.courseId}/status`);

        if (statusRes.data.status.hasPresentation && statusRes.data.status.canJoin) {
          // There's an active presentation and student can join, redirect to chat
          message.success('Connexion réussie ! Redirection vers la session...');
          navigate('/chat');
        } else {
          // No active presentation or cannot join, redirect to waiting room
          message.success('Connexion réussie ! Redirection vers la salle d\'attente...');
          navigate('/waiting-room');
        }
      } catch (statusError) {
        console.error('Erreur lors de la vérification du cours:', statusError);

        // If it's an enrollment error, show specific message
        if (statusError.response?.status === 403) {
          message.error('Vous n\'êtes pas autorisé à accéder à ce cours. Vérifiez votre inscription.');
        } else {
          // For other errors, redirect to waiting room instead of chat
          message.warning('Connexion réussie ! Redirection vers la salle d\'attente...');
          navigate('/waiting-room');
        }
      }

    } catch (err) {
      // Afficher le message d'erreur du serveur ou un message par défaut
      const errorMessage = err.response?.data?.message || 'Erreur de connexion';
      message.error(errorMessage);
    }
    setLoading(false);
  };

  return (
    <Card title="Connexion Étudiant" style={{ width: 400, margin: '50px auto' }}>
      <Form onFinish={onFinish}>
        <Form.Item name="matricule" rules={[{ required: true, message: 'Veuillez entrer votre matricule' }]}>
          <Input prefix={<UserOutlined />} placeholder="N° Matricule" />
        </Form.Item>
        <Form.Item name="courseId" rules={[{ required: true, message: 'Veuillez entrer l\'ID du cours' }]}>
          <Input prefix={<BookOutlined />} placeholder="ID Cours" />
        </Form.Item>
        <Form.Item name="password" rules={[{ required: true, message: 'Veuillez entrer votre mot de passe' }]}>
          <Input.Password prefix={<LockOutlined />} placeholder="Mot de passe" />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            Se connecter
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default LoginStudent;