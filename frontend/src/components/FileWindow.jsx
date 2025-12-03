import React, { useState } from "react";
import { Card, Button, Upload, message, Popconfirm, List, Space } from "antd";
import { PlusOutlined, DeleteOutlined, CloseOutlined } from "@ant-design/icons";

const FileWindow = ({ initialFiles = [], onClose }) => {
  const [files, setFiles] = useState(initialFiles);
  const [visibleCount, setVisibleCount] = useState(5);

  const handleUpload = (file) => {
    const newFile = {
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type,
    };
    setFiles((prev) => [...prev, newFile]);
    message.success(`${file.name} ajouté avec succès`);
    return false;
  };

  const handleDelete = (index) => {
    const fileToDelete = files[index];
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);

    if (fileToDelete.url) {
      URL.revokeObjectURL(fileToDelete.url);
    }

    message.success(`${fileToDelete.name} supprimé avec succès`);
  };

  return (
    <Card
      title={
        <div style={{ textAlign: "center" }}>
          <Upload beforeUpload={handleUpload} showUploadList={false}>
            <Button type="primary" icon={<PlusOutlined />}>
              Ajouter un fichier
            </Button>
          </Upload>
        </div>
      }
      bordered
      style={{
        width: "100%",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
      bodyStyle={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        paddingTop: "0",
      }}
      extra={
        onClose && (
          <Button icon={<CloseOutlined />} onClick={onClose} />
        )
      }
    >
      <div style={{ flex: 1, overflowY: "auto" }}>
        {files.length === 0 ? (
          <p style={{ textAlign: "center" }}>Aucun fichier disponible</p>
        ) : (
          <List
            dataSource={files.slice(0, visibleCount)}
            renderItem={(file, index) => (
              <List.Item
                style={{
                  padding: "8px 0",
                  borderBottom: "1px solid #f0f0f0",
                }}
                actions={[
                  <Popconfirm
                    title="Êtes-vous sûr de vouloir supprimer ce fichier ?"
                    onConfirm={() => handleDelete(index)}
                    okText="Oui"
                    cancelText="Non"
                    key="delete"
                  >
                    <Button
                      type="text"
                      danger
                      icon={<DeleteOutlined />}
                    />
                  </Popconfirm>,
                ]}
              >
                <List.Item.Meta title={file.name} />
              </List.Item>
            )}
          />
        )}
      </div>

      {files.length > visibleCount && (
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            padding: "10px",
            borderTop: "1px solid #ddd",
            background: "#fff",
          }}
        >
          <Button
            type="link"
            onClick={() => setVisibleCount(visibleCount + 5)}
          >
            Voir plus
          </Button>
        </div>
      )}
    </Card>
  );
};

export default FileWindow;
