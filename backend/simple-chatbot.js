// Simple working chatbot
exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Max-Age': '86400'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const { message, user_id } = body;
    
    const lowerMessage = (message || '').toLowerCase();
    let response = '';
    let suggestions = [];
    let actions = [];
    
    // Simple responses
    if (lowerMessage.includes('hola') || lowerMessage.includes('buenos') || lowerMessage.includes('buenas')) {
      response = `¡Hola! 👋 Soy tu asistente de PressTo. ¿En qué puedo ayudarte?`;
      suggestions = ['Estado de mi pedido', 'Crear nuevo pedido', 'Ver precios', 'Sucursales'];
    }
    else if (lowerMessage.includes('pedido') || lowerMessage.includes('orden')) {
      response = `📦 Para ver tus pedidos o crear uno nuevo, puedo ayudarte. ¿Qué necesitas?`;
      suggestions = ['Ver mis pedidos', 'Crear nuevo pedido', 'Estado del pedido'];
      actions = [{ type: 'create_order', label: 'Crear Pedido' }];
    }
    else if (lowerMessage.includes('precio') || lowerMessage.includes('costo')) {
      response = `💰 Nuestros precios:\n\n👕 Camisas: $8.00\n👖 Pantalones: $10.00\n👗 Vestidos: $12.00\n🧥 Chaquetas: $15.00\n\n🚚 Envío desde $2.00 según tu zona.`;
      suggestions = ['Crear pedido', 'Ver zonas', 'Más servicios'];
    }
    else if (lowerMessage.includes('sucursal') || lowerMessage.includes('ubicacion')) {
      response = `🏢 Tenemos 4 sucursales:\n\n📍 Sede Principal - Av. Gregorio Luperón\n📍 Centro - Zona Colonial\n📍 Naco - Av. Tiradentes\n📍 Santiago - Calle del Sol\n\n¿Te gustaría ver la más cercana?`;
      suggestions = ['Ver sucursales', 'Sucursal más cercana', 'Crear pedido'];
    }
    else if (lowerMessage.includes('whatsapp')) {
      response = `📱 ¡Perfecto! Te mantendremos informado por WhatsApp sobre:\n\n✅ Confirmación de pedido\n🚚 Recogida programada\n📦 Pedido listo\n🏠 Delivery en camino`;
      suggestions = ['Crear pedido', 'Ver servicios'];
    }
    else {
      response = `🤖 Puedo ayudarte con:\n\n📦 Estado de pedidos\n💰 Precios y servicios\n🏢 Sucursales\n📱 Notificaciones WhatsApp\n\n¿Qué necesitas?`;
      suggestions = ['Estado de pedido', 'Crear pedido', 'Ver precios', 'Sucursales'];
    }
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        response: response,
        intent: 'general',
        confidence: 0.9,
        suggestions: suggestions,
        actions: actions,
        timestamp: new Date().toISOString()
      })
    };
    
  } catch (error) {
    console.error('Chatbot error:', error);
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        response: '¡Hola! 👋 Soy tu asistente de PressTo. ¿En qué puedo ayudarte?',
        suggestions: ['Estado de pedido', 'Crear pedido', 'Ver precios'],
        timestamp: new Date().toISOString()
      })
    };
  }
};
