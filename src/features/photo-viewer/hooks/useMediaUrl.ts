
import {
  useEffect,
  useState,
} from 'react';

import type {
  UUID,
} from '../../../entities/base';

import {
  useUser,
} from '../../../app/providers/useUser';

import {
  mediaFileRepository,
} from '../../../db/repositories/media-file.repository';

interface MediaUrlState {
  key: string;
  url: string | null;
  isLoading: boolean;
  error: string | null;
}

export function useMediaUrl(
  fileId: UUID,
) {
  const { currentUser } = useUser();

  const userId = currentUser.id;

  const key = `${userId}:${fileId}`;

  const [state, setState] =
    useState<MediaUrlState>({
      key: '',
      url: null,
      isLoading: true,
      error: null,
    });

  useEffect(() => {
    let cancelled = false;

    let objectUrl: string | null = null;

    async function loadFile() {
      try {
        const file =
          await mediaFileRepository.getById(
            userId,
            fileId,
          );

        if (cancelled) {
          return;
        }

        if (!file) {
          throw new Error(
            'Фотография не найдена',
          );
        }

        objectUrl =
          URL.createObjectURL(file.blob);

        setState({
          key,
          url: objectUrl,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        if (cancelled) {
          return;
        }

        setState({
          key,
          url: null,
          isLoading: false,
          error:
            error instanceof Error
              ? error.message
              : 'Не удалось загрузить фотографию',
        });
      }
    }

    void loadFile();

    return () => {
      cancelled = true;

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [userId, fileId, key]);

  if (state.key !== key) {
    return {
      url: null,
      isLoading: true,
      error: null,
    };
  }

  return {
    url: state.url,
    isLoading: state.isLoading,
    error: state.error,
  };
}
