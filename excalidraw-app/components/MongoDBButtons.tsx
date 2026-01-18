import React, { useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  useExcalidrawElements,
  useExcalidrawAppState,
  useExcalidrawSetAppState,
  useApp,
} from "@excalidraw/excalidraw/components/App";
import { useUIAppState } from "@excalidraw/excalidraw/context/ui-appState";
import { serializeAsJSON } from "@excalidraw/excalidraw/data/json";
import { restore } from "@excalidraw/excalidraw/data/restore";
import { CaptureUpdateAction } from "@excalidraw/excalidraw/store";
import { SaveSceneDialog } from "./SaveSceneDialog";
import { LoadSceneDialog } from "./LoadSceneDialog";
import { openConfirmModal } from "@excalidraw/excalidraw/components/OverwriteConfirm/OverwriteConfirmState";
import Trans from "@excalidraw/excalidraw/components/Trans";

import "./MongoDBButtons.scss";

const BACKEND_V2_GET = import.meta.env.VITE_APP_BACKEND_V2_GET_URL;
const BACKEND_V2_POST = import.meta.env.VITE_APP_BACKEND_V2_POST_URL;
const BACKEND_V2_BASE = import.meta.env.VITE_APP_BACKEND_V2_GET_URL?.replace(
  /\/$/,
  "",
);

export interface SceneMetadata {
  id: string;
  name: string;
  createdAt: string;
}

// API functions for scene management
const fetchScenesList = async (): Promise<SceneMetadata[]> => {
  const response = await fetch(BACKEND_V2_BASE);
  if (!response.ok) {
    throw new Error("Failed to fetch scenes list");
  }
  const data = await response.json();
  return data.scenes || [];
};

const deleteSceneApi = async (id: string): Promise<void> => {
  const response = await fetch(`${BACKEND_V2_BASE}/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("Failed to delete scene");
  }
};

const renameSceneApi = async (id: string, name: string): Promise<void> => {
  const response = await fetch(`${BACKEND_V2_BASE}/${id}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) {
    throw new Error("Failed to rename scene");
  }
};

// MongoDB leaf icon
const MongoIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 2C8 6 6 10 6 14c0 4 2.5 6 6 6s6-2 6-6c0-4-2-8-6-12z" />
    <path d="M12 22v-8" />
  </svg>
);

// Save icon
const SaveIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 3v12M12 15l-4-4M12 15l4-4" />
    <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
  </svg>
);

// Load icon
const LoadIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="14"
    height="14"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M12 17V5M12 5l-4 4M12 5l4 4" />
    <path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" />
  </svg>
);

export const MongoDBButtons: React.FC = () => {
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [scenes, setScenes] = useState<SceneMetadata[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetchingScenes, setIsFetchingScenes] = useState(false);

  const elements = useExcalidrawElements();
  const appState = useExcalidrawAppState();
  const setAppState = useExcalidrawSetAppState();
  const app = useApp();
  const uiAppState = useUIAppState();

  const showIconOnly = uiAppState.width < 700;

  const handleOpenSave = useCallback(async () => {
    setShowSaveDialog(true);
    setIsFetchingScenes(true);
    try {
      const savedScenes = await fetchScenesList();
      setScenes(savedScenes);
    } catch (error) {
      console.error("Error fetching scenes:", error);
      setScenes([]);
    } finally {
      setIsFetchingScenes(false);
    }
  }, []);

  const handleSave = useCallback(
    async (name: string) => {
      setIsSaving(true);
      try {
        const jsonData = serializeAsJSON(elements, appState, {}, "database");
        const payload = new TextEncoder().encode(jsonData);

        const response = await fetch(BACKEND_V2_POST, {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-Scene-Name": name,
          },
          body: payload,
        });

        if (!response.ok) {
          throw new Error("Failed to save scene");
        }

        const result = await response.json();
        setShowSaveDialog(false);
        console.log(`Scene "${name}" saved successfully with id ${result.id}`);
      } catch (error) {
        console.error("Error saving scene:", error);
        alert("Failed to save scene. Please try again.");
      } finally {
        setIsSaving(false);
      }
    },
    [elements, appState],
  );

  const handleUpdate = useCallback(
    async (id: string, name: string) => {
      setIsSaving(true);
      try {
        const jsonData = serializeAsJSON(elements, appState, {}, "database");
        const payload = new TextEncoder().encode(jsonData);

        const response = await fetch(BACKEND_V2_POST, {
          method: "POST",
          headers: {
            "Content-Type": "application/octet-stream",
            "X-Scene-Name": name,
            "X-Scene-Id": id,
          },
          body: payload,
        });

        if (!response.ok) {
          throw new Error("Failed to update scene");
        }

        setShowSaveDialog(false);
        console.log(`Scene "${name}" updated successfully`);
      } catch (error) {
        console.error("Error updating scene:", error);
        alert("Failed to update scene. Please try again.");
      } finally {
        setIsSaving(false);
      }
    },
    [elements, appState],
  );

  const handleOpenLoad = useCallback(async () => {
    setShowLoadDialog(true);
    setIsFetchingScenes(true);
    try {
      const savedScenes = await fetchScenesList();
      setScenes(savedScenes);
    } catch (error) {
      console.error("Error fetching scenes:", error);
      setScenes([]);
    } finally {
      setIsFetchingScenes(false);
    }
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteSceneApi(id);
      // Refresh the scenes list
      const updatedScenes = await fetchScenesList();
      setScenes(updatedScenes);
      console.log(`Scene ${id} deleted from MongoDB`);
    } catch (error) {
      console.error("Error deleting scene:", error);
      alert("Failed to delete scene. Please try again.");
    }
  }, []);

  const handleRename = useCallback(async (id: string, newName: string) => {
    try {
      await renameSceneApi(id, newName);
      // Refresh the scenes list
      const updatedScenes = await fetchScenesList();
      setScenes(updatedScenes);
      console.log(`Scene ${id} renamed to "${newName}"`);
    } catch (error) {
      console.error("Error renaming scene:", error);
      alert("Failed to rename scene. Please try again.");
    }
  }, []);

  const loadScene = useCallback(
    async (sceneId: string, sceneName: string) => {
      if (elements.length > 0) {
        const confirmed = await openConfirmModal({
          title: "Load Scene",
          actionLabel: "Load",
          color: "warning",
          description: (
            <Trans
              i18nKey="overwriteConfirm.modal.loadFromFile.description"
              bold={(text) => <strong>{text}</strong>}
              br={() => <br />}
            />
          ),
        });

        if (!confirmed) {
          return;
        }
      }

      setIsLoading(true);
      setAppState({ isLoading: true });

      try {
        const response = await fetch(`${BACKEND_V2_GET}${sceneId}`);
        if (!response.ok) {
          throw new Error("Failed to load scene");
        }

        const buffer = await response.arrayBuffer();
        const sceneData = JSON.parse(new TextDecoder().decode(buffer));
        const restoredData = restore(sceneData, null, null, {
          repairBindings: true,
        });

        app.syncActionResult({
          elements: restoredData.elements,
          appState: {
            ...restoredData.appState,
            isLoading: false,
          },
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });

        setShowLoadDialog(false);
        console.log(`Scene "${sceneName}" loaded successfully`);
      } catch (error) {
        console.error("Error loading scene:", error);
        setAppState({ isLoading: false });
        alert("Failed to load scene. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [app, elements.length, setAppState],
  );

  return (
    <div className="mongodb-buttons">
      <div className="mongodb-buttons__container">
        <button
          className="mongodb-btn mongodb-btn--save"
          onClick={handleOpenSave}
          disabled={isSaving}
          title="Save to MongoDB"
        >
          <span className="mongodb-btn__icon">
            <SaveIcon />
          </span>
          {!showIconOnly && <span className="mongodb-btn__text">Save</span>}
        </button>

        <button
          className="mongodb-btn mongodb-btn--load"
          onClick={handleOpenLoad}
          disabled={isLoading}
          title="Load from MongoDB"
        >
          <span className="mongodb-btn__icon">
            <LoadIcon />
          </span>
          {!showIconOnly && <span className="mongodb-btn__text">Load</span>}
        </button>

        <div className="mongodb-buttons__badge">
          <MongoIcon />
        </div>
      </div>

      {showSaveDialog &&
        createPortal(
          <SaveSceneDialog
            scenes={scenes}
            onClose={() => setShowSaveDialog(false)}
            onSave={handleSave}
            onUpdate={handleUpdate}
            isLoading={isSaving}
            isFetchingScenes={isFetchingScenes}
          />,
          document.body,
        )}

      {showLoadDialog &&
        createPortal(
          <LoadSceneDialog
            scenes={scenes}
            onClose={() => setShowLoadDialog(false)}
            onLoad={loadScene}
            onDelete={handleDelete}
            onRename={handleRename}
            isLoading={isLoading}
            isFetchingScenes={isFetchingScenes}
          />,
          document.body,
        )}
    </div>
  );
};

MongoDBButtons.displayName = "MongoDBButtons";
