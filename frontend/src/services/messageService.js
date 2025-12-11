import api from '../api';

export const messageService = {
  // Konuşmaları listele
  getConversations: async () => {
    try {
      const response = await api.get('messages/conversations/');
      return response.data;
    } catch (error) {
      console.error('Error fetching conversations:', error);
      throw error;
    }
  },

  // Belirli bir kullanıcıyla olan mesajları getir
  getMessagesWithUser: async (userId) => {
    try {
      const response = await api.get(`messages/with_user/?user_id=${userId}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  },

  // Mesaj gönder
  sendMessage: async (recipientId, content) => {
    try {
      const response = await api.post('messages/', {
        recipient: recipientId,
        content: content
      });
      return response.data;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  // Mesajı okundu olarak işaretle
  markAsRead: async (messageId) => {
    try {
      const response = await api.post(`messages/${messageId}/mark_as_read/`);
      return response.data;
    } catch (error) {
      console.error('Error marking message as read:', error);
      throw error;
    }
  },

  // Mesajı soft delete (kendi görüntüsünden sil)
  deleteMessage: async (messageId) => {
    try {
      const response = await api.post(`messages/${messageId}/soft_delete/`);
      return response.data;
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  }
};
