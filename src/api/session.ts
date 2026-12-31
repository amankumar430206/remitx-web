import { apiClient } from './client'

const session = {
  /** Ends this sign-in only; the user's other devices stay signed in. Works after the access token expires. */
  end: (refreshToken: string) => apiClient.post('/auth/session/end', { refreshToken }),
}

export default session
