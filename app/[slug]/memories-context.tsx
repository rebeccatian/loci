"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { type MemoryMutationInput, type SavedMemory } from "./components/modal/memory-types";

type MemoriesContextValue = {
  memories: SavedMemory[];
  isLoadingMemories: boolean;
  memoriesError: string | null;
  lastSavedMemory: SavedMemory | null;
};

type MemoriesActionsContextValue = {
  isSavingMemory: boolean;
  createMemory: (memory: MemoryMutationInput) => Promise<SavedMemory>;
  updateMemory: (id: string, memory: MemoryMutationInput) => Promise<SavedMemory>;
  deleteMemory: (id: string) => Promise<void>;
};

const MemoriesContext = createContext<MemoriesContextValue | null>(null);
const MemoriesActionsContext = createContext<MemoriesActionsContextValue | null>(null);

function isMappableMemory(memory: SavedMemory) {
  return (
    memory.location &&
    Number.isFinite(memory.location.lat) &&
    Number.isFinite(memory.location.lng)
  );
}

function normalizeMemory(memory: SavedMemory) {
  return {
    ...memory,
    memoryDate: memory.memoryDate ?? memory.createdAt.slice(0, 10),
    attachments: memory.attachments.map((attachment) => ({
      ...attachment,
      id:
        attachment.id ||
        `${attachment.name}-${attachment.lastModified}-${attachment.size}`,
    })),
  };
}

async function parseMemoryResponse(response: Response) {
  if (!response.ok) {
    throw new Error("Unable to save this memory.");
  }

  return (await response.json()) as SavedMemory;
}

export function MemoriesProvider({ children }: { children: ReactNode }) {
  const [memories, setMemories] = useState<SavedMemory[]>([]);
  const [isLoadingMemories, setIsLoadingMemories] = useState(true);
  const [isSavingMemory, setIsSavingMemory] = useState(false);
  const [memoriesError, setMemoriesError] = useState<string | null>(null);
  const [lastSavedMemory, setLastSavedMemory] = useState<SavedMemory | null>(null);

  const upsertMemory = useCallback((memory: SavedMemory) => {
    const normalizedMemory = normalizeMemory(memory);

    setMemories((currentMemories) => {
      const existingMemoryIndex = currentMemories.findIndex(
        (currentMemory) => currentMemory.id === normalizedMemory.id
      );

      if (existingMemoryIndex === -1) {
        return [...currentMemories, normalizedMemory];
      }

      return currentMemories.map((currentMemory) =>
        currentMemory.id === normalizedMemory.id ? normalizedMemory : currentMemory
      );
    });
    setLastSavedMemory(normalizedMemory);
  }, []);

  useEffect(() => {
    let isMounted = true;

    fetch("/api/memories")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Saved memories could not be loaded.");
        }

        return response.json() as Promise<SavedMemory[]>;
      })
      .then((savedMemories) => {
        if (!isMounted) {
          return;
        }

        setMemories(savedMemories.map(normalizeMemory).filter(isMappableMemory));
      })
      .catch((loadError: Error) => {
        if (isMounted) {
          setMemoriesError(loadError.message);
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsLoadingMemories(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const createMemory = useCallback(async (memory: MemoryMutationInput) => {
    setIsSavingMemory(true);
    setMemoriesError(null);

    try {
      const savedMemory = await parseMemoryResponse(
        await fetch("/api/memories", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(memory),
        })
      );

      upsertMemory(savedMemory);
      return savedMemory;
    } catch (error) {
      setMemoriesError(error instanceof Error ? error.message : "Unable to save this memory.");
      throw error;
    } finally {
      setIsSavingMemory(false);
    }
  }, [upsertMemory]);

  const updateMemory = useCallback(async (id: string, memory: MemoryMutationInput) => {
    setIsSavingMemory(true);
    setMemoriesError(null);

    try {
      const savedMemory = await parseMemoryResponse(
        await fetch(`/api/memories/${id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(memory),
        })
      );

      upsertMemory(savedMemory);
      return savedMemory;
    } catch (error) {
      setMemoriesError(error instanceof Error ? error.message : "Unable to save this memory.");
      throw error;
    } finally {
      setIsSavingMemory(false);
    }
  }, [upsertMemory]);

  const deleteMemory = useCallback(async (id: string) => {
    const response = await fetch(`/api/memories/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("Unable to delete this memory.");
    }

    setMemories((currentMemories) => currentMemories.filter((memory) => memory.id !== id));
    setLastSavedMemory((memory) => (memory?.id === id ? null : memory));
  }, []);

  const value = useMemo(
    () => ({
      memories,
      isLoadingMemories,
      memoriesError,
      lastSavedMemory,
    }),
    [
      isLoadingMemories,
      lastSavedMemory,
      memories,
      memoriesError,
    ]
  );

  const actionsValue = useMemo(
    () => ({
      isSavingMemory,
      createMemory,
      deleteMemory,
      updateMemory,
    }),
    [
      createMemory,
      deleteMemory,
      isSavingMemory,
      updateMemory,
    ]
  );

  return (
    <MemoriesContext.Provider value={value}>
      <MemoriesActionsContext.Provider value={actionsValue}>
        {children}
      </MemoriesActionsContext.Provider>
    </MemoriesContext.Provider>
  );
}

export function useMemoriesState() {
  const context = useContext(MemoriesContext);

  if (!context) {
    throw new Error("useMemoriesState must be used within MemoriesProvider.");
  }

  return context;
}

export function useMemoriesActions() {
  const context = useContext(MemoriesActionsContext);

  if (!context) {
    throw new Error("useMemoriesActions must be used within MemoriesProvider.");
  }

  return context;
}
