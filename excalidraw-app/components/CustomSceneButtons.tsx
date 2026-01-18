import React, { useState, useCallback } from "react";
import { createPortal } from "react-dom";
import DropdownMenuItem from "@excalidraw/excalidraw/components/dropdownMenu/DropdownMenuItem";
import {
  useExcalidrawElements,
  useExcalidrawAppState,
  useExcalidrawSetAppState,
  useApp,
} from "@excalidraw/excalidraw/components/App";
import { save, LoadIcon } from "@excalidraw/excalidraw/components/icons";
import { serializeAsJSON } from "@excalidraw/excalidraw/data/json";
import { restore } from "@excalidraw/excalidraw/data/restore";
import { CaptureUpdateAction } from "@excalidraw/excalidraw/store";
import { SaveSceneDialog } from "./SaveSceneDialog";
import { LoadSceneDialog } from "./LoadSceneDialog";
import { openConfirmModal } from "@excalidraw/excalidraw/components/OverwriteConfirm/OverwriteConfirmState";
import Trans from "@excalidraw/excalidraw/components/Trans";

import "./CustomSceneButtons.scss";

const BACKEND_V2_GET = import.meta.env.VITE_APP_BACKEND_V2_GET_URL;
const BACKEND_V2_POST = import.meta.env.VITE_APP_BACKEND_V2_POST_URL;

const SCENES_STORAGE_KEY = "excalidraw-mongo-scenes";

export interface SceneMetadata {
  id: string;
  name: string;
  createdAt: string;
}

// Helper functions for localStorage scene metadata
const getSavedScenes = (): SceneMetadata[] => {
  try {
    const data = localStorage.getItem(SCENES_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const saveSceneMetadata = (scene: SceneMetadata): void => {
  const scenes = getSavedScenes();
  scenes.unshift(scene);
  localStorage.setItem(SCENES_STORAGE_KEY, JSON.stringify(scenes));
};

const updateSceneMetadata = (
  id: string,
  updates: Partial<SceneMetadata>,
): void => {
  const scenes = getSavedScenes();
  const index = scenes.findIndex((s) => s.id === id);
  if (index !== -1) {
    scenes[index] = { ...scenes[index], ...updates };
    localStorage.setItem(SCENES_STORAGE_KEY, JSON.stringify(scenes));
  }
};

const deleteSceneMetadata = (id: string): void => {
  const scenes = getSavedScenes();
  const filtered = scenes.filter((s) => s.id !== id);
  localStorage.setItem(SCENES_STORAGE_KEY, JSON.stringify(filtered));
};

export const SaveToMongo: React.FC = () => {
  const [showDialog, setShowDialog] = useState(false);
  const [scenes, setScenes] = useState<SceneMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const elements = useExcalidrawElements();
  const appState = useExcalidrawAppState();

  const handleOpenSave = useCallback(() => {
    const savedScenes = getSavedScenes();
    setScenes(savedScenes);
    setShowDialog(true);
  }, []);

  const handleSave = useCallback(
    async (name: string) => {
      setIsLoading(true);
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

        saveSceneMetadata({
          id: result.id,
          name,
          createdAt: new Date().toISOString(),
        });

        setShowDialog(false);
        alert(`Scene "${name}" saved successfully!`);
      } catch (error) {
        console.error("Error saving scene:", error);
        alert("Failed to save scene. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [elements, appState],
  );

  const handleUpdate = useCallback(
    async (id: string, name: string) => {
      setIsLoading(true);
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

        updateSceneMetadata(id, {
          name,
          createdAt: new Date().toISOString(),
        });

        setShowDialog(false);
        alert(`Scene "${name}" updated successfully!`);
      } catch (error) {
        console.error("Error updating scene:", error);
        alert("Failed to update scene. Please try again.");
      } finally {
        setIsLoading(false);
      }
    },
    [elements, appState],
  );

  return (
    <DropdownMenuItem
      icon={save}
      onSelect={handleOpenSave}
      className="custom-menu-item--yellow"
      aria-label="Save to MongoDB"
    >
      Save to MongoDB
      {showDialog &&
        createPortal(
          <SaveSceneDialog
            scenes={scenes}
            onClose={() => setShowDialog(false)}
            onSave={handleSave}
            onUpdate={handleUpdate}
            isLoading={isLoading}
          />,
          document.body,
        )}
    </DropdownMenuItem>
  );
};
SaveToMongo.displayName = "SaveToMongo";

export const LoadFromMongo: React.FC = () => {
  const [showDialog, setShowDialog] = useState(false);
  const [scenes, setScenes] = useState<SceneMetadata[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const elements = useExcalidrawElements();
  const app = useApp();
  const setAppState = useExcalidrawSetAppState();

  const fetchScenes = useCallback(() => {
    const savedScenes = getSavedScenes();
    setScenes(savedScenes);
    setShowDialog(true);
  }, []);

  const handleDelete = useCallback((id: string) => {
    deleteSceneMetadata(id);
    const updatedScenes = getSavedScenes();
    setScenes(updatedScenes);
  }, []);

  const handleRename = useCallback((id: string, newName: string) => {
    updateSceneMetadata(id, { name: newName });
    const updatedScenes = getSavedScenes();
    setScenes(updatedScenes);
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

        setShowDialog(false);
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
    <DropdownMenuItem
      icon={LoadIcon}
      onSelect={fetchScenes}
      className="custom-menu-item--yellow"
      aria-label="Load from MongoDB"
    >
      {isLoading ? "Loading..." : "Load from MongoDB"}
      {showDialog &&
        createPortal(
          <LoadSceneDialog
            scenes={scenes}
            onClose={() => setShowDialog(false)}
            onLoad={loadScene}
            onDelete={handleDelete}
            onRename={handleRename}
            isLoading={isLoading}
          />,
          document.body,
        )}
    </DropdownMenuItem>
  );
};
LoadFromMongo.displayName = "LoadFromMongo";
