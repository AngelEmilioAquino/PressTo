const AWS = require('aws-sdk');
const dynamodb = new AWS.DynamoDB.DocumentClient();

// Your actual table names
const ORDERS_TABLE = 'pressto-working-dev-orders';
const USERS_TABLE = 'pressto-working-dev-users';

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
    
    const response = await processMessage(message.toLowerCase(), user_id);
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        response: response.text,
        suggestions: response.suggestions,
        actions: response.actions || [],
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
        response: 'Hola, soy tu asistente de PressTo. ¿En qué puedo ayudarte?',
        suggestions: ['Estado de pedido', 'Crear pedido', 'Ver precios'],
        timestamp: new Date().toISOString()
      })
    };
  }
};

async function processMessage(message, userId) {
  // Check for order status requests
  if (message.includes('pedido') || message.includes('orden') || message.includes('estado')) {
    return await handleOrderInquiry(message, userId);
  }
  
  // Check for pricing requests
  if (message.includes('precio') || message.includes('costo') || message.includes('tarifa')) {
    return await handlePricingInquiry();
  }
  
  // Check for service information
  if (message.includes('servicio') || message.includes('que hacen') || message.includes('como funciona')) {
    return await handleServiceInquiry();
  }
  
  // Check for location/branch information
  if (message.includes('sucursal') || message.includes('ubicacion') || message.includes('donde')) {
    return await handleLocationInquiry();
  }
  
  // Check for hours/schedule
  if (message.includes('horario') || message.includes('hora') || message.includes('abierto')) {
    return await handleScheduleInquiry();
  }
  
  // Default greeting/help
  return {
    text: 'Hola, soy tu asistente de PressTo. Puedo ayudarte con información sobre tus pedidos, precios, servicios y ubicaciones.',
    suggestions: ['Estado de mi pedido', 'Ver precios', 'Crear nuevo pedido', 'Ubicaciones']
  };
}

async function handleOrderInquiry(message, userId) {
  try {
    // Get user's orders from YOUR real database
    const params = {
      TableName: ORDERS_TABLE,
      FilterExpression: 'client_id = :userId',
      ExpressionAttributeValues: {
        ':userId': userId
      }
    };
    
    const result = await dynamodb.scan(params).promise();
    
    if (result.Items && result.Items.length > 0) {
      // Sort by creation date (most recent first)
      const sortedOrders = result.Items.sort((a, b) => 
        new Date(b.created_at || b.timestamp) - new Date(a.created_at || a.timestamp)
      );
      
      const recentOrder = sortedOrders[0];
      const orderCount = result.Items.length;
      
      // Get real status from your database
      const statusText = getStatusDescription(recentOrder.status);
      const orderCode = recentOrder.qr_code || recentOrder.id;
      
      return {
        text: `Tienes ${orderCount} pedido(s) registrado(s). Tu pedido más reciente ${orderCode} está: ${statusText}`,
        suggestions: ['Ver detalles del pedido', 'Crear nuevo pedido', 'Contactar soporte'],
        actions: [{ type: 'view_order', order_id: recentOrder.id }]
      };
    } else {
      return {
        text: 'No tienes pedidos registrados aún. ¿Te gustaría crear tu primer pedido con nosotros?',
        suggestions: ['Crear pedido', 'Ver precios', 'Como funciona el servicio']
      };
    }
  } catch (error) {
    console.error('Order inquiry error:', error);
    return {
      text: 'No pude consultar tus pedidos en este momento. ¿Tienes el código QR de algún pedido específico?',
      suggestions: ['Intentar de nuevo', 'Contactar soporte', 'Crear nuevo pedido']
    };
  }
}

async function handlePricingInquiry() {
  // Get real pricing from your system (you can make this dynamic later)
  return {
    text: 'Nuestros precios por libra son:\n\nCamisas: RD$40-60\nPantalones: RD$50-70\nVestidos: RD$55-85\nChaquetas: RD$65-120\n\nEnvío: RD$150 (fijo)\n\nLos precios varían según el material (algodón, seda, lana) y si hay manchas especiales.',
    suggestions: ['Crear pedido', 'Ver servicios', 'Ubicaciones']
  };
}

async function handleServiceInquiry() {
  return {
    text: 'PressTo es tu lavandería digital con:\n\n• Recogida y entrega a domicilio\n• Lavado y planchado profesional\n• Análisis automático de prendas con IA\n• Cuidado especial según tipo de tela\n• Seguimiento en tiempo real\n• Pago digital con Stripe\n• Precios por peso real\n\nTodo desde tu teléfono.',
    suggestions: ['Ver precios', 'Crear pedido', 'Ver ubicaciones']
  };
}

async function handleLocationInquiry() {
  // You can make this dynamic by reading from your database later
  const locations = [
    'Sede Principal - Av. Gregorio Luperón, Santo Domingo',
    'Centro - Zona Colonial, Santo Domingo', 
    'Naco - Av. Tiradentes, Santo Domingo',
    'Santiago - Calle del Sol, Santiago'
  ];
  
  return {
    text: `Tenemos ${locations.length} ubicaciones de servicio:\n\n${locations.map((loc, i) => `${i + 1}. ${loc}`).join('\n')}\n\nRecogemos y entregamos en toda la zona metropolitana.`,
    suggestions: ['Crear pedido', 'Ver horarios', 'Calcular envío']
  };
}

async function handleScheduleInquiry() {
  return {
    text: 'Horarios de servicio:\n\nLunes a Viernes: 7:00 AM - 7:00 PM\nSábados: 8:00 AM - 5:00 PM\nDomingos: 9:00 AM - 3:00 PM\n\nRecogida y entrega disponible en horario de servicio. Pedidos después de las 5:00 PM se procesan al día siguiente.',
    suggestions: ['Crear pedido ahora', 'Ver ubicaciones', 'Contactar']
  };
}

function getStatusDescription(status) {
  const descriptions = {
    'recibido': 'RECIBIDO - Hemos recibido tu pedido y está siendo procesado',
    'lavando': 'EN LAVADO - Tu ropa está siendo lavada con cuidado profesional',
    'secando': 'SECANDO - Tu ropa está en proceso de secado',
    'planchando': 'PLANCHANDO - Estamos planchando tu ropa',
    'listo': 'LISTO - Tu pedido está terminado y listo para entrega',
    'en_camino': 'EN CAMINO - Nuestro repartidor está en camino hacia ti',
    'entregado': 'ENTREGADO - Tu pedido ha sido entregado exitosamente',
    'pagado': 'PAGADO - Pago confirmado, procesando tu pedido'
  };
  
  return descriptions[status] || `Estado: ${status.toUpperCase()}`;
}
