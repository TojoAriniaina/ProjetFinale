// src/pages/Home.jsx
import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Typography, Button, Space, Layout, Card, Row, Col, Divider } from 'antd';
import 'bootstrap/dist/css/bootstrap.min.css';
import 'aos/dist/aos.css';
import AOS from 'aos';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faGraduationCap, 
  faChalkboardTeacher, 
  faBook, 
  faUsers, 
  faEnvelope,
  faLaptopCode,
  faFlask,
  faChartLine,
  faBalanceScale,
  faMicroscope,
  faGlobe,
  faHeartbeat,
  faBuilding,
  faBookOpen,
  faRobot,
  faSeedling
} from '@fortawesome/free-solid-svg-icons';
import '../assets/css/all.min.css';
import background from '../assets/background.jpg'; 

const { Title, Paragraph } = Typography;
const { Header, Content, Footer } = Layout;

const Home = () => {
  const navigate = useNavigate();

  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true
    });
  }, []);

  // État pour afficher/masquer le formulaire d'inscription
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ nom: '', email: '', telephone: '', message: '' });

  // Gérer le changement de champ
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  // Générer le mailto
  const handleMailto = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent('Demande d\'inscription e-ANATRA');
    const body = encodeURIComponent(
      `Nom: ${form.nom}\nEmail: ${form.email}\nTéléphone: ${form.telephone}\nMessage: ${form.message}`
    );
    window.location.href = `mailto:contact@fjkm-learning.edu?subject=${subject}&body=${body}`;
  };

  // Données des filières
  const filieres = [
    { 
      id: 1, 
      name: "Informatique", 
      icon: faLaptopCode, 
      description: "Développement, programmation, réseaux et systèmes d'information",
      color: "#1890ff"
    },

    { 
      id: 3, 
      name: " Gestion", 
      icon: faChartLine, 
      description: "Commerce, management, finance et comptabilité",
      color: "#faad14"
    },
    { 
      id: 4, 
      name: "Droit ", 
      icon: faBalanceScale, 
      description: "Droit civil, droit des affaires, relations internationales",
      color: "#f56a00"
    },
  
    { 
      id: 6, 
      name: "Communication", 
      icon: faBookOpen, 
      description: "Littérature, philosophie, histoire et sociologie",
      color: "#722ed1"
    },

    { 
      id: 8, 
      name: "Agronomie ", 
      icon: faSeedling, 
      description: "Agronomie, production végétale et animale, transformation alimentaire",
      color: "#52c41a",
      style: { alignItems: 'center' }
    },

  ];

  // Statistiques
  const stats = [
    { number: "5000+", label: "Étudiants" },
    { number: "250+", label: "Enseignants" },
    { number: "50+", label: "Programmes" },
    { number: "98%", label: "Taux de réussite" }
  ];

  const closeForm = () => setShowForm(false);

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Navbar */}
      <Header style={{ background: '#ffffffff', boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)' }}>
        <nav className="navbar navbar-expand-lg navbar-light">
          <div className="container">
            <Link className="navbar-brand" to="/">
              <Title level={4} style={{ margin: 0, color: '#1890ff' }}>
                e-anatra
              </Title>
            </Link>
            <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
              <span className="navbar-toggler-icon"></span>
            </button>
            <div className="collapse navbar-collapse" id="navbarNav">
              <ul className="navbar-nav ms-auto">
                <li className="nav-item">
                  <a className="nav-link" href="#hero">Accueil</a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#filieres">Filières</a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#stat">Nos Statistiques</a>
                </li>
                <li className="nav-item">
                  <a className="nav-link" href="#contact">Contact</a>
                </li>
              </ul>
            </div>
          </div>
        </nav>
      </Header>

      <Layout style={{ 
        minHeight: '100vh',
        background: `linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.3)), 
                    url(${background}) no-repeat center center fixed`,
        backgroundSize: 'cover'
      }}>
        <Content style={{ 
          backgroundColor: 'rgba(255, 255, 255, 0.9)', 
          padding: '2rem',
          margin: '2rem',
          borderRadius: '8px'
        }}>
          {/* Hero Section */}
          <div className="container" id="hero">
            <div style={{ textAlign: 'center', padding: '5rem 0' }} data-aos="fade-up">
              <Title level={1} style={{ marginBottom: '1rem' }}>
                 AI & DEV Academy<br />
                e-anatra
              </Title>
              <Paragraph style={{ fontSize: '1.2rem', maxWidth: '800px', margin: '0 auto' }}>
                "Dia ho ataon'ny Jehovah ho lohany ianao fa tsy ho rambony" -Deotoronomia 28:13 b
                "L'Eternel fera de toi la tête et non la queue" - deutéronome 28:13 b
              </Paragraph>

              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: '2rem', gap: '1rem', flexWrap: 'wrap' }}>
                <Link to="/login-student">
                  <Button type="primary" size="large" icon={<FontAwesomeIcon icon={faGraduationCap} />} style={{ minWidth: 200 }}>
                    Espace Étudiant
                  </Button>
                </Link>
                <Link to="/login-teacher">
                  <Button type="default" size="large" icon={<FontAwesomeIcon icon={faChalkboardTeacher} />} style={{ minWidth: 200 }}>
                    Espace Enseignant
                  </Button>
                </Link>
              </div>
            </div>

           
            {/* Features Section */}
            <div className="row my-5 py-5" id="features" data-aos="fade-up">
              <div className="col-md-4 text-center mb-4">
                <FontAwesomeIcon icon={faBook} size="3x" className="mb-3 text-primary" />
                <h3>Cours en ligne</h3>
                <p>Accédez à une variété de cours conçus pour votre réussite académique.</p>
              </div>
              <div className="col-md-4 text-center mb-4">
                <FontAwesomeIcon icon={faChalkboardTeacher} size="3x" className="mb-3 text-primary" />
                <h3>Enseignants qualifiés</h3>
                <p>Apprenez avec des enseignants expérimentés et dévoués.</p>
              </div>
              <div className="col-md-4 text-center mb-4">
                <FontAwesomeIcon icon={faUsers} size="3x" className="mb-3 text-primary" />
                <h3>Communauté</h3>
                <p>Rejoignez une communauté d'apprentissage dynamique.</p>
              </div>
            </div>

            {/* Filières Section */}
            <Divider id="filieres">
              <Title level={2}>Nos Filières</Title>
            </Divider>
            
            <Paragraph style={{ textAlign: 'center', marginBottom: '3rem', fontSize: '1.1rem' }}>
              Découvrez nos différentes filières d'études et trouvez celle qui correspond à vos aspirations.
            </Paragraph>

            <Row gutter={[24, 24]} style={{ marginBottom: '4rem', justifyContent: 'center' }}>
              {/* Première ligne : Informatique, Gestion, Droit, Communication */}
              {filieres.filter(f => [
                'Informatique',
                'Gestion',
                'Droit',
                'Communication'
              ].includes(f.name.trim())).map((filiere) => (
                <Col xs={24} sm={12} md={8} lg={6} key={filiere.id} data-aos="fade-up">
                  <Card 
                    hoverable 
                    style={{ 
                      textAlign: 'center', 
                      height: '100%',
                      border: `2px solid ${filiere.color}20`,
                      borderRadius: '12px'
                    }}
                    bodyStyle={{ padding: '24px 16px' }}
                  >
                    <FontAwesomeIcon 
                      icon={filiere.icon} 
                      size="2x" 
                      className="mb-3" 
                      style={{ color: filiere.color }} 
                    />
                    <Title level={4} style={{ color: filiere.color }}>{filiere.name}</Title>
                    <Paragraph style={{ margin: 0 }}>{filiere.description}</Paragraph>
                    <Button 
                      type="link" 
                      style={{ 
                        marginTop: '16px', 
                        color: filiere.color, 
                        padding: 0,
                        fontWeight: 600
                      }}
                    >
                      En savoir plus →
                    </Button>
                  </Card>
                </Col>
              ))}
            </Row>
            {/* Deuxième ligne : Agronomie centrée */}
            <Row gutter={[24, 24]} style={{ justifyContent: 'center', marginBottom: '4rem' }}>
              {filieres.filter(f => f.name.trim() === 'Agronomie').map((filiere) => (
                <Col xs={24} sm={12} md={8} lg={6} key={filiere.id} data-aos="fade-up" style={{ display: 'flex', justifyContent: 'center' }}>
                  <Card 
                    hoverable 
                    style={{ 
                      textAlign: 'center', 
                      height: '100%',
                      border: `2px solid ${filiere.color}20`,
                      borderRadius: '12px'
                    }}
                    bodyStyle={{ padding: '24px 16px' }}
                  >
                    <FontAwesomeIcon 
                      icon={filiere.icon} 
                      size="2x" 
                      className="mb-3" 
                      style={{ color: filiere.color }} 
                    />
                    <Title level={4} style={{ color: filiere.color }}>{filiere.name}</Title>
                    <Paragraph style={{ margin: 0 }}>{filiere.description}</Paragraph>
                    <Button 
                      type="link" 
                      style={{ 
                        marginTop: '16px', 
                        color: filiere.color, 
                        padding: 0,
                        fontWeight: 600
                      }}
                    >
                      En savoir plus →
                    </Button>
                  </Card>
                </Col>
              ))}
            </Row>
 {/* Statistiques */}
 <Paragraph style={{ textAlign: 'center', marginBottom: '3rem', fontSize: '1.1rem' }} id="stat">
              Nos Statistiques
            </Paragraph>
            <Row gutter={[24, 24]} style={{ margin: '4rem 0', justifyContent: 'center', display: 'flex' }} data-aos="fade-up" >
              {stats.map((stat, index) => (
                <Col xs={12} sm={12} md={6} lg={3} key={index}>
                  <Card bordered={false} style={{ textAlign: 'center', background: 'transparent' }}>
                    <Title level={1} style={{ color: '#1890ff', margin: 0 }}>{stat.number}</Title>
                    <Paragraph style={{ margin: 0 }}>{stat.label}</Paragraph>
                  </Card>
                </Col>
              ))}
            </Row>

            {/* Call to Action */}
            <div 
              style={{ 
                background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)', 
                padding: '3rem 2rem',
                borderRadius: '12px',
                textAlign: 'center',
                color: 'white',
                margin: '4rem 0'
              }}
              data-aos="fade-up"
            >
              <Title level={2} style={{ color: 'white' }}>
                Prêt à commencer votre parcours académique ?
              </Title>
              <Paragraph style={{ fontSize: '1.1rem', marginBottom: '2rem' }}>
                Rejoignez notre communauté d'apprenants et accédez à des ressources pédagogiques de qualité.
              </Paragraph>
             <Space size="middle">
              <Button
                type="default"
                size="large"
                style={{ background: 'white', fontWeight: 600 }}
                onClick={() => setShowForm(!showForm)}
              >
                S'inscrire maintenant
              </Button>

              <Button
                type="primary"
                size="large"
                style={{ background: '#1890ff', fontWeight: 600 }}
                onClick={() => navigate('/coursedetail')}
              >
                Découvrir les cours
              </Button>
            </Space>

            </div>
            {/* Modal Formulaire d'inscription */}
            {showForm && (
              <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100vw',
                height: '100vh',
                background: 'rgba(0,0,0,0.5)',
                zIndex: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <div style={{
                  background: 'white',
                  color: '#222',
                  borderRadius: 8,
                  maxWidth: 500,
                  width: '90%',
                  padding: 24,
                  boxShadow: '0 2px 16px rgba(0,0,0,0.2)',
                  position: 'relative',
                }}>
                  <button onClick={closeForm} style={{
                    position: 'absolute',
                    top: 12,
                    right: 16,
                    background: 'none',
                    border: 'none',
                    fontSize: 22,
                    color: '#888',
                    cursor: 'pointer',
                  }} aria-label="Fermer">&times;</button>
                  <Title level={3} style={{ color: '#1890ff', textAlign: 'center' }}>Formulaire d'inscription</Title>
                  <form onSubmit={handleMailto}>
                    <div className="mb-3">
                      <label htmlFor="nom" className="form-label">Nom complet</label>
                      <input type="text" className="form-control" id="nom" name="nom" value={form.nom} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="email" className="form-label">Email</label>
                      <input type="email" className="form-control" id="email" name="email" value={form.email} onChange={handleChange} required />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="telephone" className="form-label">Téléphone</label>
                      <input type="text" className="form-control" id="telephone" name="telephone" value={form.telephone} onChange={handleChange} />
                    </div>
                    <div className="mb-3">
                      <label htmlFor="message" className="form-label">Message</label>
                      <textarea className="form-control" id="message" name="message" rows="3" value={form.message} onChange={handleChange} />
                    </div>
                    <div style={{ textAlign: 'center' }}>
                      <Button type="primary" htmlType="submit">Envoyer</Button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </Content>
      </Layout>

      {/* Footer */}
      <Footer style={{ background: '#001529', color: '#fff', padding: '3rem 0' }} id="contact">
        <div className="container">
          <div className="row">
            <div className="col-md-4 mb-4">
              <h5>e-anatra OniFRa</h5>
              <p>Plateforme d'apprentissage en ligne de l'OniFRa.</p>
            </div>
            <div className="col-md-4 mb-4">
              <h5>Liens rapides</h5>
              <ul className="list-unstyled">
                <li><Link to="/" className="text-light">Accueil</Link></li>
                <li><Link to="/filieres" className="text-light">Filières</Link></li>
                <li><Link to="/contact" className="text-light">Contact</Link></li>
              </ul>
            </div>
            <div className="col-md-4 mb-4">
              <h5>Contact</h5>
              <p><FontAwesomeIcon icon={faEnvelope} className="me-2" />ariniainatojo@gmail.com</p>
              <p>Antsirabe 110, Madagascar</p>
              <p>Tél : 0339138919/0342840567</p>
            </div>
          </div>
          <div className="text-center mt-4 pt-3" style={{ borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <p className="mb-0">&copy; {new Date().getFullYear()} e-anatra FJKM Ravelojaona. Tous droits réservés.</p>
          </div>
        </div>
      </Footer>
    </Layout>
  );
};

export default Home;