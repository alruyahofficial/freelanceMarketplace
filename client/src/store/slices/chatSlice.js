import { createSlice } from '@reduxjs/toolkit';

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    conversations: [],
    activeConversation: null,
    messages: [],
    isLoading: false,
    typingUsers: {},
  },
  reducers: {
    setConversations: (state, action) => { state.conversations = action.payload; },
    setActiveConversation: (state, action) => { state.activeConversation = action.payload; },
    setMessages: (state, action) => { state.messages = action.payload; },
    addMessage: (state, action) => { state.messages.push(action.payload); },
    setTyping: (state, action) => {
      const { conversationId, userId, name, isTyping } = action.payload;
      if (!state.typingUsers[conversationId]) state.typingUsers[conversationId] = {};
      if (isTyping) state.typingUsers[conversationId][userId] = name;
      else delete state.typingUsers[conversationId][userId];
    },
    updateLastMessage: (state, action) => {
      const { conversationId, lastMessage } = action.payload;
      const conv = state.conversations.find(c => c._id === conversationId);
      if (conv) conv.lastMessage = lastMessage;
    },
    incrementUnread: (state, action) => {
      const conv = state.conversations.find(c => c._id === action.payload);
      if (conv && conv.unreadCount) conv.unreadCount++;
    },
  },
});

export const { setConversations, setActiveConversation, setMessages, addMessage, setTyping, updateLastMessage, incrementUnread } = chatSlice.actions;
export default chatSlice.reducer;
