import { MeResponse } from '@societyos/shared';
import { cache } from 'react';
import { apiFetch } from './api-client';

/** One /auth/me call per request, shared by the layout and the page. */
export const getMe = cache(() => apiFetch<MeResponse>('/auth/me'));
