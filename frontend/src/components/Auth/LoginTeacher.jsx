import React from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import api from '../../config/api';
import { useNavigate } from 'react-router-dom';

const LoginTeacher = () => {
  const navigate = useNavigate();
  const onFinish = async (values) => {
    try {
      const res = await api.post('/auth/login', {
        matricule: values.matricule,
        password: values.password
      });

      // Vérifier si la réponse contient un message d'erreur
      if (res.data.message && res.data.message.includes('incorrect')) {
        message.error('Matricule ou mot de passe incorrect');
        return;
      }

      // Stocker le token et l'utilisateur
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      // Use the actual role from database instead of hardcoding
      const actualRole = res.data.user.role;
      localStorage.setItem('userType', actualRole);

      // Set appropriate authentication flag based on actual role
      if (actualRole === 'teacher') {
        localStorage.setItem('teacherAuthenticated', 'true');
        localStorage.setItem('teachers', 'true'); // Set teachers flag as requested
      } else if (actualRole === 'student') {
        localStorage.setItem('studentAuthenticated', 'true');
        localStorage.setItem('students', 'true'); // Set students flag as requested
      }

      // Route based on actual role, not hardcoded
      if (actualRole === 'teacher') {
        navigate('/coursedetail'); // Teachers go to course detail
      } else if (actualRole === 'student') {
        navigate('/waiting-room'); // Students go to waiting room
      } else {
        navigate('/'); // Default fallback
      }
    } catch (err) {
      // Afficher le message d'erreur du serveur ou un message par défaut
      const errorMessage = err.response?.data?.message || 'Erreur de connexion';
      message.error(errorMessage);
    }
  };

  return (
    <Card title="Connexion Enseignant" style={{ width: 400, margin: '50px auto' }}>
      <Form onFinish={onFinish}>
        <Form.Item name="matricule" rules={[{ required: true }]}>
          <Input prefix={<UserOutlined />} placeholder="N° Matricule" />
        </Form.Item>
        <Form.Item name="password" rules={[{ required: true }]}>
          <Input.Password prefix={<LockOutlined />} placeholder="Mot de passe" />
        </Form.Item>
        <Form.Item>
          <Button type="primary" htmlType="submit" block>
            Se connecter
          </Button>
        </Form.Item>
      </Form>
    </Card>
  );
};

export default LoginTeacher;