import { apiClient } from './api'
import type {
  ClubAnalytics,
  ClubPoll,
  DiscussionMessage,
  DiscussionThread,
} from '@/types/community'

export const discussionApi = {
  threads: (clubId: string) =>
    apiClient.get<DiscussionThread[]>(`/discussions/clubs/${clubId}/threads`).then((res) => res.data),
  createThread: (clubId: string, title: string) =>
    apiClient
      .post<DiscussionThread>(`/discussions/clubs/${clubId}/threads`, { title })
      .then((res) => res.data),
  messages: (threadId: string) =>
    apiClient
      .get<DiscussionMessage[]>(`/discussions/threads/${threadId}/messages`)
      .then((res) => res.data),
  postMessage: (threadId: string, body: string) =>
    apiClient
      .post<DiscussionMessage>(`/discussions/threads/${threadId}/messages`, { body })
      .then((res) => res.data),
  deleteThread: (threadId: string) => apiClient.delete(`/discussions/threads/${threadId}`),
  deleteMessage: (threadId: string, messageId: string) =>
    apiClient.delete(`/discussions/threads/${threadId}/messages/${messageId}`),
}

export const pollsApi = {
  list: (clubId: string) => apiClient.get<ClubPoll[]>(`/polls/clubs/${clubId}`).then((res) => res.data),
  create: (
    clubId: string,
    data: { question: string; description?: string; options: string[]; closesAt?: string },
  ) => apiClient.post<ClubPoll>(`/polls/clubs/${clubId}`, data).then((res) => res.data),
  vote: (pollId: string, optionId: string) =>
    apiClient.post<ClubPoll>(`/polls/${pollId}/vote`, { optionId }).then((res) => res.data),
  close: (pollId: string) =>
    apiClient.post<ClubPoll>(`/polls/${pollId}/close`).then((res) => res.data),
}

export const analyticsApi = {
  club: (clubId: string) =>
    apiClient.get<ClubAnalytics>(`/clubs/${clubId}/analytics`).then((res) => res.data),
}
