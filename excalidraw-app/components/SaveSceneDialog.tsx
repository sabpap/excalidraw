import React, { useState } from "react";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";
import type { SceneMetadata } from "./MongoDBButtons";

import "./SaveSceneDialog.scss";

interface SaveSceneDialogProps {
  scenes: SceneMetadata[];
  onClose: () => void;
  onSave: (name: string) => void;
  onUpdate: (id: string, name: string) => void;
  isLoading?: boolean;
  isFetchingScenes?: boolean;
}

export const SaveSceneDialog: React.FC<SaveSceneDialogProps> = ({
  scenes,
  onClose,
  onSave,
  onUpdate,
  isLoading = false,
  isFetchingScenes = false,
}) => {
  const [name, setName] = useState("");
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      if (selectedSceneId) {
        onUpdate(selectedSceneId, name.trim());
      } else {
        onSave(name.trim());
      }
    }
  };

  const handleSceneSelect = (scene: SceneMetadata) => {
    if (selectedSceneId === scene.id) {
      // Deselect if clicking the same scene
      setSelectedSceneId(null);
      setName("");
    } else {
      setSelectedSceneId(scene.id);
      setName(scene.name);
    }
  };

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

  return (
    <Dialog onCloseRequest={onClose} title="Save to MongoDB" size="small">
      <form onSubmit={handleSubmit} className="SaveSceneDialog">
        <div className="SaveSceneDialog__field">
          <label htmlFor="scene-name">Scene Name</label>
          <input
            id="scene-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Enter a name for your scene"
            autoFocus
            disabled={isLoading}
          />
        </div>

        {isFetchingScenes ? (
          <div className="SaveSceneDialog__loading">Loading scenes...</div>
        ) : (
          scenes.length > 0 && (
            <>
              <div className="SaveSceneDialog__separator">
                <span>or update existing</span>
              </div>
              <div className="SaveSceneDialog__scenes">
                <div className="SaveSceneDialog__scenes-list">
                  {scenes.map((scene) => (
                    <button
                      key={scene.id}
                      type="button"
                      className={`SaveSceneDialog__scene-item ${
                        selectedSceneId === scene.id
                          ? "SaveSceneDialog__scene-item--selected"
                          : ""
                      }`}
                      onClick={() => handleSceneSelect(scene)}
                      disabled={isLoading}
                    >
                      <span className="SaveSceneDialog__scene-name">
                        {scene.name}
                      </span>
                      <span className="SaveSceneDialog__scene-date">
                        {formatDate(scene.createdAt)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )
        )}

        <div className="SaveSceneDialog__actions">
          <button
            type="button"
            className="SaveSceneDialog__button SaveSceneDialog__button--cancel"
            onClick={onClose}
            disabled={isLoading}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="SaveSceneDialog__button SaveSceneDialog__button--save"
            disabled={!name.trim() || isLoading}
          >
            {isLoading ? "Saving..." : selectedSceneId ? "Update" : "Save New"}
          </button>
        </div>
      </form>
    </Dialog>
  );
};
