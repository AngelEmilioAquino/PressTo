import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert
} from 'react-native';
import { useAuthStore } from '../store/authStore';

export default function ChatbotScreen({ navigation }) {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState([
    {
      id: '1',
      text: '¡Hola! 👋 Soy tu asistente de IA de PressTo. ¿En qué puedo ayudarte hoy?',
      isBot: true,
      timestamp: new Date().toISOString(),
      suggestions: ['Estado de mi pedido', 'Crear nuevo pedido', 'Ver precios', 'Zonas de cobertura']
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollViewRef = useRef(null);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const sendMessage = async (messageText = inputText) => {
    if (!messageText.trim()) return;

    const userMessage = {
      id: Date.now().toString(),
      text: messageText,
      isBot: false,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setLoading(true);

    try {
      // Use the working proxy+ endpoint that handles all routes
      const response = await fetch(`https://0fid3tl2ph.execute-api.us-east-1.amazonaws.com/dev/chatbot-simple`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'chat',
          message: messageText,
          user_id: user?.id || 'anonymous',
          context: {
            screen: 'chatbot',
            user_name: user?.full_name || 'Usuario'
          }
        })
      });

      // Fallback to simple response if endpoint fails
      if (!response.ok) {
        throw new Error('Endpoint not available');
      }

      const data = await response.json();
      const botResponse = data.body ? JSON.parse(data.body) : data;

      const botMessage = {
        id: (Date.now() + 1).toString(),
        text: botResponse.response || botResponse.message || getSimpleResponse(messageText),
        isBot: true,
        timestamp: botResponse.timestamp || new Date().toISOString(),
        suggestions: botResponse.suggestions || getSimpleSuggestions(messageText),
        actions: botResponse.actions || [],
        intent: botResponse.intent || 'general',
        confidence: botResponse.confidence || 0.9
      };

      setMessages(prev => [...prev, botMessage]);

      if (botResponse.actions && botResponse.actions.length > 0) {
        handleBotActions(botResponse.actions);
      }

    } catch (error) {
      console.error('Chatbot error:', error);
      
      // Use fallback response
      const fallbackMessage = {
        id: (Date.now() + 1).toString(),
        text: getSimpleResponse(messageText),
        isBot: true,
        timestamp: new Date().toISOString(),
        suggestions: getSimpleSuggestions(messageText),
        actions: [],
        intent: 'fallback',
        confidence: 0.8
      };
      
      setMessages(prev => [...prev, fallbackMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleBotActions = (actions) => {
    actions.forEach(action => {
      switch (action.type) {
        case 'create_order':
          // Auto-navigate to create order after a delay
          setTimeout(() => {
            Alert.alert(
              'Crear Pedido',
              '¿Te gustaría ir a la pantalla de crear pedido ahora?',
              [
                { text: 'Más tarde', style: 'cancel' },
                { text: 'Sí, vamos', onPress: () => navigation.navigate('CreateOrder') }
              ]
            );
          }, 2000);
          break;
        case 'view_order':
          setTimeout(() => {
            Alert.alert(
              'Ver Pedido',
              '¿Quieres ver los detalles de tu pedido?',
              [
                { text: 'No', style: 'cancel' },
                { text: 'Sí', onPress: () => navigation.navigate('OrderDetail', { orderId: action.order_id }) }
              ]
            );
          }, 2000);
          break;
      }
    });
  };

  const handleSuggestionPress = (suggestion) => {
    sendMessage(suggestion);
  };

  const getSimpleResponse = (message) => {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('hola') || lowerMessage.includes('buenos') || lowerMessage.includes('buenas')) {
      return '¡Hola! 👋 Soy tu asistente de PressTo. ¿En qué puedo ayudarte?';
    }
    else if (lowerMessage.includes('pedido') || lowerMessage.includes('orden')) {
      return '📦 Para ver tus pedidos o crear uno nuevo, puedo ayudarte. ¿Qué necesitas?';
    }
    else if (lowerMessage.includes('precio') || lowerMessage.includes('costo')) {
      return '💰 Nuestros precios:\n\n👕 Camisas: $8.00\n👖 Pantalones: $10.00\n👗 Vestidos: $12.00\n🧥 Chaquetas: $15.00\n\n🚚 Envío desde $2.00 según tu zona.';
    }
    else if (lowerMessage.includes('sucursal') || lowerMessage.includes('ubicacion')) {
      return '🏢 Tenemos 4 sucursales:\n\n📍 Sede Principal - Av. Gregorio Luperón\n📍 Centro - Zona Colonial\n📍 Naco - Av. Tiradentes\n📍 Santiago - Calle del Sol\n\n¿Te gustaría ver la más cercana?';
    }
    else {
      return '🤖 Puedo ayudarte con:\n\n📦 Estado de pedidos\n💰 Precios y servicios\n🏢 Sucursales\n📱 Notificaciones WhatsApp\n\n¿Qué necesitas?';
    }
  };

  const getSimpleSuggestions = (message) => {
    const lowerMessage = message.toLowerCase();
    
    if (lowerMessage.includes('hola') || lowerMessage.includes('buenos') || lowerMessage.includes('buenas')) {
      return ['Estado de mi pedido', 'Crear nuevo pedido', 'Ver precios', 'Sucursales'];
    }
    else if (lowerMessage.includes('pedido') || lowerMessage.includes('orden')) {
      return ['Ver mis pedidos', 'Crear nuevo pedido', 'Estado del pedido'];
    }
    else if (lowerMessage.includes('precio') || lowerMessage.includes('costo')) {
      return ['Crear pedido', 'Ver zonas', 'Más servicios'];
    }
    else if (lowerMessage.includes('sucursal') || lowerMessage.includes('ubicacion')) {
      return ['Ver sucursales', 'Sucursal más cercana', 'Crear pedido'];
    }
    else {
      return ['Estado de pedido', 'Crear pedido', 'Ver precios', 'Sucursales'];
    }
  };

  const renderMessage = (message) => (
    <View key={message.id} style={[
      styles.messageContainer,
      message.isBot ? styles.botMessageContainer : styles.userMessageContainer
    ]}>
      <View style={[
        styles.messageBubble,
        message.isBot ? styles.botBubble : styles.userBubble
      ]}>
        <Text style={[
          styles.messageText,
          message.isBot ? styles.botText : styles.userText
        ]}>
          {message.text}
        </Text>
        
        {message.confidence && (
          <Text style={styles.confidenceText}>
            Confianza: {Math.round(message.confidence * 100)}%
          </Text>
        )}
      </View>
      
      <Text style={styles.timestamp}>
        {new Date(message.timestamp).toLocaleTimeString('es-ES', {
          hour: '2-digit',
          minute: '2-digit'
        })}
      </Text>

      {message.suggestions && message.suggestions.length > 0 && (
        <View style={styles.suggestionsContainer}>
          {message.suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={styles.suggestionButton}
              onPress={() => handleSuggestionPress(suggestion)}
            >
              <Text style={styles.suggestionText}>{suggestion}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🤖 Asistente IA</Text>
        <View style={styles.statusIndicator}>
          <View style={styles.onlineIndicator} />
          <Text style={styles.statusText}>En línea</Text>
        </View>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        style={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
      >
        {messages.map(renderMessage)}
        
        {loading && (
          <View style={styles.loadingContainer}>
            <View style={styles.typingIndicator}>
              <Text style={styles.typingText}>🤖 Escribiendo...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.inputContainer}>
        <TextInput
          style={styles.textInput}
          value={inputText}
          onChangeText={setInputText}
          placeholder="Escribe tu mensaje..."
          multiline
          maxLength={500}
          onSubmitEditing={() => sendMessage()}
        />
        <TouchableOpacity
          style={[styles.sendButton, !inputText.trim() && styles.sendButtonDisabled]}
          onPress={() => sendMessage()}
          disabled={!inputText.trim() || loading}
        >
          <Text style={styles.sendButtonText}>📤</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.quickActions}>
        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => sendMessage('Estado de mi pedido')}
        >
          <Text style={styles.quickActionText}>📦 Mi Pedido</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => sendMessage('Crear nuevo pedido')}
        >
          <Text style={styles.quickActionText}>➕ Nuevo</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => sendMessage('Ver precios')}
        >
          <Text style={styles.quickActionText}>💰 Precios</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: '#007AFF',
  },
  backButton: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  onlineIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#28a745',
    marginRight: 5,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
  },
  messagesContainer: {
    flex: 1,
    padding: 15,
  },
  messageContainer: {
    marginBottom: 15,
  },
  botMessageContainer: {
    alignItems: 'flex-start',
  },
  userMessageContainer: {
    alignItems: 'flex-end',
  },
  messageBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 15,
  },
  botBubble: {
    backgroundColor: 'white',
    borderBottomLeftRadius: 5,
  },
  userBubble: {
    backgroundColor: '#007AFF',
    borderBottomRightRadius: 5,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  botText: {
    color: '#333',
  },
  userText: {
    color: 'white',
  },
  confidenceText: {
    fontSize: 10,
    color: '#666',
    marginTop: 5,
    fontStyle: 'italic',
  },
  timestamp: {
    fontSize: 11,
    color: '#666',
    marginTop: 5,
  },
  suggestionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 10,
    gap: 8,
  },
  suggestionButton: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#2196f3',
  },
  suggestionText: {
    color: '#1976d2',
    fontSize: 14,
    fontWeight: '500',
  },
  loadingContainer: {
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  typingIndicator: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 15,
    borderBottomLeftRadius: 5,
  },
  typingText: {
    color: '#666',
    fontSize: 14,
    fontStyle: 'italic',
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 15,
    backgroundColor: 'white',
    alignItems: 'flex-end',
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    maxHeight: 100,
    fontSize: 16,
  },
  sendButton: {
    backgroundColor: '#007AFF',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#ccc',
  },
  sendButtonText: {
    fontSize: 18,
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingBottom: 15,
    backgroundColor: 'white',
    gap: 10,
  },
  quickActionButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 15,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  quickActionText: {
    fontSize: 12,
    color: '#495057',
    fontWeight: '500',
  },
});
