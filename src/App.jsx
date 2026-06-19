import { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Sidebar from './components/Sidebar/Sidebar';
import ChatHeader from './components/ChatHeader/ChatHeader';
import MessageList from './components/MessageList/MessageList';
import ChatInput from './components/ChatInput/ChatInput';
import './index.css';

const API_BASE_URL = window.location.hostname === 'localhost'
  ? 'http://localhost:3888/api'
  : 'https://chatgpt-clone-backend-ircb.onrender.com/';

function App() {
  const [conversations, setConversations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Scroll to bottom when conversations change or loading starts
  useEffect(() => {
    scrollToBottom();
  }, [conversations, isLoading]);
const fetchConversations = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/chat/conversations`);
        if (response.data?.success) {
          // Fallback safely to an empty array if data payload structure varies
          const fetchedData = response.data.data?.conversations || response.data.data || [];
          
          if (Array.isArray(fetchedData)) {
            setConversations(fetchedData);
          } else {
            console.error('API did not return a valid array:', fetchedData);
            setConversations([]);
          }
        }
      } catch (error) {
        console.error('Error fetching conversations:', error);
        setConversations([]); // Prevent breaking state on failure
      }
    };
  // Fetch initial messages on component mount
  useEffect(() => {
    
    fetchConversations();
  }, []);

  const handleSendMessage = async question => {
    // Optimistically add user message
    const tempUserMessage = {
      id: Date.now(),
      role: 'user',
      content: question,
    };
    
    // Guard against non-iterable states using an array check
    setConversations(prev => (Array.isArray(prev) ? [...prev, tempUserMessage] : [tempUserMessage]));
    setIsLoading(true);

    try {
      const response = await axios.post(`${API_BASE_URL}/chat/conversations`, {
        question,
      });
      
      if (response.data?.success) {
        const { userConversation, assistantConversation } = response.data.data;
        
        // Replace temp message with actual data records from server
        setConversations(prev => {
          const safePrev = Array.isArray(prev) ? prev : [];
          const filtered = safePrev.filter(msg => msg.id !== tempUserMessage.id);
          return [...filtered, userConversation, assistantConversation];
        });
      }
    } catch (error) {
      console.error('Error posting conversation:', error);

      const errorMessage =
        error.response?.data?.message ||
        'There was an error generating a response.';

      const errorConversation = {
        id: Date.now() + 1,
        role: 'assistant',
        content: errorMessage,
      };

      setConversations(prev => (Array.isArray(prev) ? [...prev, errorConversation] : [errorConversation]));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className='app'>
      <Sidebar />

      <main className='chat'>
        <ChatHeader />

        <MessageList
          conversations={conversations}
          isLoading={isLoading}
          messagesEndRef={messagesEndRef}
        />

        <ChatInput
          handleSendMessage={handleSendMessage}
          isLoading={isLoading}
        />
      </main>
    </div>
  );
}

export default App;
