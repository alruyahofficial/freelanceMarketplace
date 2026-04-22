import { createContext, useContext, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import { useSelector, useDispatch } from 'react-redux';
import { addMessage, updateLastMessage, setTyping } from '../store/slices/chatSlice';
import { addNotification } from '../store/slices/notificationSlice';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { accessToken, isAuthenticated } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    const socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000', {
      auth: { token: accessToken },
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.on('connect', () => console.log('Socket connected'));
    socket.on('disconnect', () => console.log('Socket disconnected'));
    socket.on('connect_error', (err) => console.error('Socket error:', err.message));

    // Chat events
    socket.on('message:new', (message) => {
      dispatch(addMessage(message));
      dispatch(updateLastMessage({
        conversationId: message.conversationId,
        lastMessage: { text: message.text || '📎 File', senderId: message.senderId, timestamp: message.createdAt },
      }));
    });

    socket.on('typing:start', ({ userId, name, conversationId }) => {
      dispatch(setTyping({ conversationId, userId, name, isTyping: true }));
    });

    socket.on('typing:stop', ({ userId, conversationId }) => {
      dispatch(setTyping({ conversationId, userId, name: '', isTyping: false }));
    });

    // Notifications
    socket.on('notification:new', (notification) => {
      dispatch(addNotification(notification));
      toast(notification.body, { icon: '🔔', duration: 4000 });
    });

    socketRef.current = socket;
    return () => { socket.disconnect(); socketRef.current = null; };
  }, [isAuthenticated, accessToken]);

  return (
    <SocketContext.Provider value={socketRef.current}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
