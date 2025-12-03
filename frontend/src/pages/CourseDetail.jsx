import React, { useState, useEffect } from "react";
import axios from "axios";
import api from "../config/api";
import {
  Card,
  Divider,
  Typography,
  Button,
  Modal,
  Upload,
  message,
  Space,
  Spin,
} from "antd";
import {
  FilePptOutlined,
  CloseOutlined,
  PlusOutlined,
  FileOutlined,
} from "@ant-design/icons";
import FileWindow from "../components/FileWindow";
import { useNavigate } from "react-router-dom";

const { Title, Paragraph } = Typography;

const CourseDetail = () => {
  const [modalVisible, setModalVisible] = useState(false);
  const [activeCourse, setActiveCourse] = useState(null);
  const [pptFile, setPptFile] = useState(null);
  const [isSubmitDisabled, setIsSubmitDisabled] = useState(true);
  const [showFileWindow, setShowFileWindow] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState([
    { name: "Chapitre 1.pdf", url: "/documents/chapitre1.pdf", type: "application/pdf" },
    { name: "Chapitre 2.pptx", url: "/documents/chapitre2.pptx", type: "application/vnd.ms-powerpoint" },
  ]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  // Vérification de l'authentification enseignant
  const teacherAuthenticated = localStorage.getItem('teacherAuthenticated') === 'true';
  const userType = localStorage.getItem('userType');

  // Vérification stricte du rôle enseignant
  useEffect(() => {
    if (!teacherAuthenticated || userType !== 'teacher') {
      message.error('Accès réservé aux enseignants uniquement');
      navigate('/login-teacher');
      return;
    }

    // Check if teachers flag is set
    const teachersFlag = localStorage.getItem('teachers');
    if (teachersFlag !== 'true') {
      message.error('Accès réservé aux enseignants uniquement');
      navigate('/login-teacher');
      return;
    }
  }, [teacherAuthenticated, userType, navigate]);

  // Charger les cours depuis l'API
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        const response = await api.get("/courses");
        setCourses(response.data.courses || []);
      } catch (error) {
        console.error("Erreur lors du chargement des cours :", error);
        message.error("Impossible de charger les cours.");
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  // Fermer la fenêtre des fichiers si clic à l'extérieur
  useEffect(() => {
    const handleClickOutside = (e) => {
      const fileWindow = document.querySelector(".file-window-container");
      const fileButton = document.querySelector(".file-button");
      if (showFileWindow && fileWindow && !fileWindow.contains(e.target)) {
        if (fileButton && !fileButton.contains(e.target)) {
          setShowFileWindow(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showFileWindow]);

  // Vérifier si un cours a des fichiers de présentation
  const checkCoursePresentation = async (courseId) => {
    try {
      const response = await api.get(`/courses/${courseId}/active-presentation`);
      return response.data.presentation !== null;
    } catch (error) {
      console.error('Erreur lors de la vérification de la présentation:', error);
      return false;
    }
  };

  // Ouvrir le modal
  const handleCreateClick = (course) => {
    setActiveCourse(course);
    setModalVisible(true);
    setPptFile(null);
    setIsSubmitDisabled(true);
  };

  // Sélectionner un cours et naviguer vers le chat
  const handleSelectCourse = async (course) => {
    try {
      // Vérifier s'il y a une présentation active pour ce cours
      const hasPresentation = await checkCoursePresentation(course._id);

      // Authentification enseignant pour le chat
      localStorage.setItem('teacherAuthenticated', 'true');
      localStorage.setItem('userType', 'teacher');
      localStorage.setItem('courseId', course._id);

      if (hasPresentation) {
        // Le cours a une présentation, rediriger vers le chat
        message.success('Cours sélectionné ! Redirection vers la session...');
        navigate('/chat', {
          state: {
            presentation: null, // Will be loaded from backend
            courseTitle: course.title
          }
        });
      } else {
        // Le cours n'a pas de présentation, rediriger vers la page de création
        message.info('Ce cours n\'a pas de présentation. Veuillez en créer une.');
        handleCreateClick(course);
      }
    } catch (error) {
      console.error("Erreur lors de la sélection du cours:", error);
      message.error("Erreur lors de la sélection du cours.");
    }
  };

  // Vérifier le type de fichier
  const beforeUpload = (file) => {
    const isAccepted =
      file.type === "application/vnd.ms-powerpoint" ||
      file.type === "application/vnd.openxmlformats-officedocument.presentationml.presentation" ||
      file.type === "application/pdf";
    if (!isAccepted) {
      message.error("Seuls les fichiers PDF ou PowerPoint (PPT/PPTX) sont acceptés !");
      return Upload.LIST_IGNORE;
    }
    setPptFile(file);
    setIsSubmitDisabled(false);
    return false;
  };

  // Soumettre le fichier
  const handleSubmit = async () => {
    if (!pptFile || !activeCourse) return;

    try {
      const formData = new FormData();
      formData.append('presentation', pptFile);
      formData.append('courseId', activeCourse._id);
      formData.append('name', pptFile.name);
      formData.append('type', pptFile.type);

      const response = await api.post('/courses/upload-presentation', formData);

      if (response.data && response.data.presentation) {
        // Authentification enseignant pour le chat
        localStorage.setItem('teacherAuthenticated', 'true');
        localStorage.setItem('userType', 'teacher');
        localStorage.setItem('courseId', activeCourse._id);

        message.success('Présentation envoyée avec succès !');
        setModalVisible(false);
        setPptFile(null);
        setIsSubmitDisabled(true);

        // Naviguer vers le chat avec les informations de la présentation
        navigate('/chat', {
          state: {
            presentation: response.data.presentation,
            courseTitle: activeCourse.title
          }
        });
      } else {
        message.error("Erreur lors de l'upload du fichier. La présentation n'a pas été retournée.");
      }
    } catch (error) {
      console.error("Erreur détaillée:", error.message);
      message.error("Erreur lors de l'upload du fichier.");
    }
  };

  // Démarrer une session sans présentation
  const handleStartSession = async (course) => {
    try {
      // Authentification enseignant pour le chat
      localStorage.setItem('teacherAuthenticated', 'true');
      localStorage.setItem('userType', 'teacher');
      localStorage.setItem('courseId', course._id);

      message.success('Session démarrée avec succès !');
      navigate('/chat', {
        state: {
          presentation: null,
          courseTitle: course.title
        }
      });
    } catch (error) {
      console.error("Erreur lors du démarrage de la session:", error);
      message.error("Erreur lors du démarrage de la session.");
    }
  };

  // Déconnexion
  const handleLogout = () => {
    navigate("/"); // Redirige vers l'accueil principal
  };

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        background: "#f5f5f5",
        padding: "20px",
      }}
    >
      {/* Barre avec titre */}
      <div
        style={{
          width: "100%",
          maxWidth: 800,
          backgroundColor: "#bdbdbd",
          padding: "12px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          borderRadius: "6px 6px 0 0",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
          marginBottom: 0,
        }}
      >
        <h1
          style={{
            fontSize: "20px",
            fontWeight: "bold",
            margin: 0,
            color: "#333",
          }}
        >
          TABLEAU DE BORD
        </h1>

        <Space>
          <Button
            type="text"
            icon={<FileOutlined />}
            onClick={() => setShowFileWindow(!showFileWindow)}
            className="file-button"
            style={{ fontSize: "16px", width: "32px", height: "32px" }}
          />
          {showFileWindow && (
            <Button
              type="text"
              icon={<CloseOutlined />}
              onClick={() => setShowFileWindow(false)}
              aria-label="Fermer la fenêtre des fichiers"
              style={{ fontSize: "16px", width: "32px", height: "32px" }}
            />
          )}
          <Button
            type="text"
            onClick={handleLogout}
            style={{ fontSize: "12px" }}
          >
            Quitter
          </Button>
        </Space>
      </div>

      {/* Liste des cours */}
      <Card
        style={{
          width: "100%",
          maxWidth: 800,
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
          position: "relative",
          fontSize: "13px",
          borderRadius: "0 0 6px 6px",
          marginTop: 0,
        }}
        bodyStyle={{ padding: 20 }}
        variant="borderless"
      >
        <Title
          level={3}
          style={{ fontSize: "16px", marginBottom: 16, textAlign: "center" }}
        >
          Liste des cours
        </Title>

        {loading ? (
          <Spin />
        ) : courses.length === 0 ? (
          <Paragraph>Aucun cours disponible.</Paragraph>
        ) : (
          courses.map((course, index) => (
            <React.Fragment key={index}>
              <Title level={4} style={{ fontSize: "14px", marginBottom: 10 }}>
                {course.title}
              </Title>
              <Paragraph style={{ marginBottom: 16, fontSize: "13px" }}>
                {course.content}
              </Paragraph>
              {teacherAuthenticated && (
                <div style={{ display: 'flex', gap: '8px', marginBottom: 16 }}>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    size="small"
                    onClick={() => handleSelectCourse(course)}
                    style={{ fontSize: "12px" }}
                  >
                    📚 Sélectionner le cours
                  </Button>
                  <Button
                    type="default"
                    size="small"
                    onClick={() => handleCreateClick(course)}
                    style={{ fontSize: "12px" }}
                  >
                    Créer une présentation
                  </Button>
                  <Button
                    type="default"
                    size="small"
                    onClick={() => handleStartSession(course)}
                    style={{ fontSize: "12px" }}
                  >
                    🚀 Démarrer session
                  </Button>
                </div>
              )}

              {index < courses.length - 1 && (
                <Divider style={{ margin: "16px 0" }} />
              )}
            </React.Fragment>
          ))
        )}
        
        {/* Fenêtre flottante des fichiers */}
        {showFileWindow && (
          <div
            style={{
              position: "absolute",
              top: 50,
              right: 12,
              zIndex: 9,
              width: 320,
              maxHeight: "60vh",
              border: "1px solid #d9d9d9",
              borderRadius: "6px",
              backgroundColor: "white",
              boxShadow: "0 3px 6px rgba(0,0,0,0.16)",
            }}
            className="file-window-container"
          >
            <FileWindow
              initialFiles={uploadedFiles}
              onClose={() => setShowFileWindow(false)}
            />
          </div>
        )}
      </Card>

      {/* Modal upload */}
      <Modal
        title={
          <span style={{ fontSize: "14px" }}>
            Nouvelle présentation - {activeCourse?.title}
          </span>
        }
        open={modalVisible}
        onCancel={() => {
          setModalVisible(false);
          setPptFile(null);
          setIsSubmitDisabled(true);
        }}
        footer={null}
        centered
        width={500}
        destroyOnClose={false}
      >
        <div style={{ padding: "12px 0", textAlign: "center", fontSize: "13px" }}>
          <div style={{
            backgroundColor: '#f0f7ff',
            border: '1px solid #d1ecf1',
            borderRadius: '8px',
            padding: '16px',
            marginBottom: '20px'
          }}>
            <h4 style={{ color: '#1890ff', marginBottom: '8px' }}>
              📚 Préparation de votre cours
            </h4>
            <p style={{ margin: 0, color: '#666' }}>
              Uploadez votre présentation pour commencer la session avec vos étudiants.
              Formats supportés : PDF, PowerPoint (PPT/PPTX)
            </p>
          </div>

          <Upload.Dragger
            name="file"
            multiple={false}
            accept=".ppt,.pptx,.pdf"
            beforeUpload={beforeUpload}
            showUploadList={false}
            style={{
              padding: "30px 0",
              marginBottom: 20,
              border: "2px dashed #d9d9d9",
              backgroundColor: pptFile ? '#f6ffed' : '#fafafa'
            }}
          >
            <p className="ant-upload-drag-icon">
              <FilePptOutlined style={{ fontSize: 38, color: pptFile ? '#52c41a' : '#1890ff' }} />
            </p>
            <p className="ant-upload-text" style={{ fontSize: '14px' }}>
              {pptFile ? (
                <span style={{ color: '#52c41a', fontWeight: 'bold' }}>
                  ✅ {pptFile.name}
                </span>
              ) : (
                "Glissez-déposez votre fichier PDF/PPT ici"
              )}
            </p>
            <p className="ant-upload-hint" style={{ fontSize: '12px' }}>
              {pptFile ? (
                <span style={{ color: '#52c41a' }}>
                  Fichier prêt à être envoyé - {Math.round(pptFile.size / 1024)} KB
                </span>
              ) : (
                "Ou cliquez pour sélectionner un fichier (max 50MB)"
              )}
            </p>
          </Upload.Dragger>

          <div style={{ display: 'flex', gap: '8px' }}>
            <Button
              type="primary"
              size="small"
              onClick={handleSubmit}
              disabled={isSubmitDisabled}
              style={{ fontSize: "12px", height: "32px", flex: 1 }}
            >
              🚀 Commencer la session
            </Button>
            <Button
              size="small"
              onClick={() => {
                setModalVisible(false);
                setPptFile(null);
                setIsSubmitDisabled(true);
              }}
              style={{ fontSize: "12px", height: "32px" }}
            >
              Annuler
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default CourseDetail;