import { apiClient } from './api'
import type { ContributionPassport } from '@/types/passport'

export const passportApi = {
  me: () => apiClient.get<ContributionPassport>('/passport/me').then((res) => res.data),
}
