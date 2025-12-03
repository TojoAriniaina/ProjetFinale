import React from 'react';
import { Form, Input, Button, Card, message } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import api from '../../config/api';

const LoginStudent = () => {
  const navigate = useNavigate();
  const onFinish = async (values) => {
    try {
      const res = await api.post('/auth/login', {
        matricule: values.matricule,
        password: values.password
      });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      localStorage.setItem('studentAuthenticated', 'true');
      localStorage.setItem('userType', 'student');
      navigate('/chat');
    } catch (err) {
      message.error(err.response?.data?.message || 'Erreur de connexion');
    }
  };

  return (
    <Card title="Connexion Étudiant" style={{ width: 400, margin: '50px auto' }}>
      <Form onFinish={onFinish}>
        <Form.Item name="matricule" rules={[{ required: true }]}>
          <Input prefix={<UserOutlined />} placeholder="N° Matricule" />
        </Form.Item>
        <Form.Item name="cours" rules={[{ required: true }]}>
          <Input placeholder="ID Cours" />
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

export default LoginStudent;