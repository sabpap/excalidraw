import React, { useState, useRef, useEffect } from "react";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";
import type { SceneMetadata } from "./MongoDBButtons";

import "./LoadSceneDialog.scss";

interface LoadSceneDialogProps {
  scenes: SceneMetadata[];
  onClose: () => void;
  onLoad: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, newName: string) => void;
  isLoading?: boolean;
  isFetchingScenes?: boolean;
}

// Trash icon component
const TrashIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    <line x1="10" y1="11" x2="10" y2="17" />
    <line x1="14" y1="11" x2="14" y2="17" />
  </svg>
);

// Edit/pencil icon component
const EditIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

export const LoadSceneDialog: React.FC<LoadSceneDialogProps> = ({
  scenes,
  onClose,
  onLoad,
  onDelete,
  onRename,
  isLoading = false,
  isFetchingScenes = false,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingId]);

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const handleDoubleClick = (scene: SceneMetadata, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(scene.id);
    setEditingName(scene.name);
  };

  const handleRenameSubmit = (id: string) => {
    if (
      editingName.trim() &&
      editingName.trim() !== scenes.find((s) => s.id === id)?.name
    ) {
      onRename(id, editingName.trim());
    }
    setEditingId(null);
    setEditingName("");
  };

  const handleRenameKeyDown = (e: React.KeyboardEvent, id: string) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleRenameSubmit(id);
    } else if (e.key === "Escape") {
      setEditingId(null);
      setEditingName("");
    }
  };

  const handleDeleteClick = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const handleDeleteConfirm = (id: string) => {
    onDelete(id);
    setDeleteConfirmId(null);
  };

  const handleDeleteCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteConfirmId(null);
  };

  const handleEditClick = (e: React.MouseEvent, scene: SceneMetadata) => {
    e.stopPropagation();
    setEditingId(scene.id);
    setEditingName(scene.name);
  };

  return (
    <Dialog onCloseRequest={onClose} title="Load from MongoDB" size="small">
      <div className="LoadSceneDialog">
        {isFetchingScenes ? (
          <div className="LoadSceneDialog__empty">Loading scenes...</div>
        ) : scenes.length === 0 ? (
          <div className="LoadSceneDialog__empty">
            No saved scenes found. Save a scene first to see it here.
          </div>
        ) : (
          <div className="LoadSceneDialog__list">
            {scenes.map((scene) => (
              <div key={scene.id} className="LoadSceneDialog__item">
                {deleteConfirmId === scene.id ? (
                  <div className="LoadSceneDialog__delete-confirm">
                    <span>Delete "{scene.name}"?</span>
                    <div className="LoadSceneDialog__delete-confirm-actions">
                      <button
                        className="LoadSceneDialog__delete-confirm-btn LoadSceneDialog__delete-confirm-btn--cancel"
                        onClick={handleDeleteCancel}
                      >
                        Cancel
                      </button>
                      <button
                        className="LoadSceneDialog__delete-confirm-btn LoadSceneDialog__delete-confirm-btn--delete"
                        onClick={() => handleDeleteConfirm(scene.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      className="LoadSceneDialog__item-content"
                      onClick={() => onLoad(scene.id, scene.name)}
                      disabled={isLoading || editingId === scene.id}
                    >
                      {editingId === scene.id ? (
                        <input
                          ref={editInputRef}
                          type="text"
                          className="LoadSceneDialog__rename-input"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onKeyDown={(e) => handleRenameKeyDown(e, scene.id)}
                          onBlur={() => handleRenameSubmit(scene.id)}
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <span
                          className="LoadSceneDialog__item-name"
                          onDoubleClick={(e) => handleDoubleClick(scene, e)}
                        >
                          {scene.name}
                        </span>
                      )}
                      <span className="LoadSceneDialog__item-date">
                        {formatDate(scene.createdAt)}
                      </span>
                    </button>
                    <button
                      className="LoadSceneDialog__edit-btn"
                      onClick={(e) => handleEditClick(e, scene)}
                      disabled={isLoading}
                      title="Rename scene"
                    >
                      <EditIcon />
                    </button>
                    <button
                      className="LoadSceneDialog__delete-btn"
                      onClick={(e) => handleDeleteClick(e, scene.id)}
                      disabled={isLoading}
                      title="Delete scene"
                    >
                      <TrashIcon />
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  );
};
