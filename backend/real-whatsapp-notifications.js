const twilio = require('twilio');

const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
const WHATSAPP_FROM = process.env.TWILIO_WHATSAPP_FROM || 'whatsapp:+14155238886'; // Twilio Sandbox

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const { action } = JSON.parse(event.body);

    switch (action) {
      case 'send-order-confirmation':
        return await sendOrderConfirmation(JSON.parse(event.body), headers);
      case 'send-status-update':
        return await sendStatusUpdate(JSON.parse(event.body), headers);
      case 'send-delivery-notification':
        return await sendDeliveryNotification(JSON.parse(event.body), headers);
      case 'send-payment-confirmation':
        return await sendPaymentConfirmation(JSON.parse(event.body), headers);
      case 'webhook':
        return await handleWebhook(event, headers);
      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action' }) };
    }
  } catch (error) {
    console.error('WhatsApp notification error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Notification failed' }) };
  }
};

async function sendOrderConfirmation(data, headers) {
  const { customerPhone, customerName, orderId, orderCode, totalAmount, estimatedDelivery } = data;

  const message = `🧺 *PressTo - Confirmación de Pedido*

¡Hola ${customerName}! Tu pedido ha sido recibido exitosamente.

📋 *Detalles del Pedido:*
• Código: ${orderCode}
• Total: $${totalAmount}
• Entrega estimada: ${new Date(estimatedDelivery).toLocaleDateString('es-DO')}

📱 Puedes seguir el estado de tu pedido en tiempo real desde la app.

¡Gracias por confiar en PressTo! 🚀`;

  try {
    const result = await client.messages.create({
      from: WHATSAPP_FROM,
      to: `whatsapp:${customerPhone}`,
      body: message
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        messageId: result.sid,
        status: result.status
      })
    };
  } catch (error) {
    console.error('WhatsApp send error:', error);
    return { statusCode: 400, headers, body: JSON.stringify({ error: error.message }) };
  }
}

async function sendStatusUpdate(data, headers) {
  const { customerPhone, customerName, orderId, orderCode, oldStatus, newStatus, notes } = data;

  const statusEmojis = {
    'recibido': '📥',
    'lavando': '🧽',
    'secando': '💨',
    'planchado': '👔',
    'listo': '✅',
    'en_camino': '🚚',
    'entregado': '🎉'
  };

  const statusMessages = {
    'recibido': 'Tu pedido ha sido recibido y está en cola',
    'lavando': 'Tu ropa está siendo lavada con cuidado',
    'secando': 'Tu ropa está en proceso de secado',
    'planchado': 'Tu ropa está siendo planchada',
    'listo': '¡Tu pedido está listo para entrega!',
    'en_camino': 'Tu pedido está en camino',
    'entregado': '¡Tu pedido ha sido entregado exitosamente!'
  };

  const message = `${statusEmojis[newStatus]} *PressTo - Actualización de Estado*

¡Hola ${customerName}!

📋 *Pedido:* ${orderCode}
🔄 *Estado:* ${statusMessages[newStatus]}

${notes ? `📝 *Notas:* ${notes}` : ''}

📱 Ve más detalles en la app PressTo.`;

  try {
    const result = await client.messages.create({
      from: WHATSAPP_FROM,
      to: `whatsapp:${customerPhone}`,
      body: message
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        messageId: result.sid,
        status: result.status
      })
    };
  } catch (error) {
    console.error('WhatsApp status update error:', error);
    return { statusCode: 400, headers, body: JSON.stringify({ error: error.message }) };
  }
}

async function sendDeliveryNotification(data, headers) {
  const { customerPhone, customerName, orderId, orderCode, deliveryAddress, estimatedArrival, deliveryPersonName } = data;

  const message = `🚚 *PressTo - Tu pedido está en camino*

¡Hola ${customerName}!

📋 *Pedido:* ${orderCode}
📍 *Dirección:* ${deliveryAddress}
⏰ *Llegada estimada:* ${new Date(estimatedArrival).toLocaleTimeString('es-DO')}
👤 *Delivery:* ${deliveryPersonName}

📱 Puedes rastrear la ubicación en tiempo real desde la app.

¡Prepárate para recibir tu ropa limpia! ✨`;

  try {
    const result = await client.messages.create({
      from: WHATSAPP_FROM,
      to: `whatsapp:${customerPhone}`,
      body: message
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        messageId: result.sid,
        status: result.status
      })
    };
  } catch (error) {
    console.error('WhatsApp delivery notification error:', error);
    return { statusCode: 400, headers, body: JSON.stringify({ error: error.message }) };
  }
}

async function sendPaymentConfirmation(data, headers) {
  const { customerPhone, customerName, orderId, orderCode, amount, paymentMethod, receiptUrl } = data;

  const message = `💳 *PressTo - Pago Confirmado*

¡Hola ${customerName}!

✅ Tu pago ha sido procesado exitosamente.

📋 *Detalles:*
• Pedido: ${orderCode}
• Monto: $${amount}
• Método: ${paymentMethod}

${receiptUrl ? `🧾 Recibo: ${receiptUrl}` : ''}

¡Gracias por tu pago! Tu pedido será procesado inmediatamente. 🚀`;

  try {
    const result = await client.messages.create({
      from: WHATSAPP_FROM,
      to: `whatsapp:${customerPhone}`,
      body: message
    });

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        messageId: result.sid,
        status: result.status
      })
    };
  } catch (error) {
    console.error('WhatsApp payment confirmation error:', error);
    return { statusCode: 400, headers, body: JSON.stringify({ error: error.message }) };
  }
}

async function handleWebhook(event, headers) {
  // Handle incoming WhatsApp messages
  const body = event.body;
  
  try {
    // Parse Twilio webhook data
    const params = new URLSearchParams(body);
    const from = params.get('From');
    const messageBody = params.get('Body');
    const messageSid = params.get('MessageSid');

    console.log(`Received WhatsApp message from ${from}: ${messageBody}`);

    // Process incoming message
    const response = await processIncomingMessage(from, messageBody);

    // Send automated response if needed
    if (response.shouldReply) {
      await client.messages.create({
        from: WHATSAPP_FROM,
        to: from,
        body: response.message
      });
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ success: true })
    };
  } catch (error) {
    console.error('WhatsApp webhook error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
}

async function processIncomingMessage(from, messageBody) {
  const message = messageBody.toLowerCase().trim();
  
  // Simple command processing
  if (message.includes('estado') || message.includes('status')) {
    return {
      shouldReply: true,
      message: '📱 Para ver el estado de tu pedido, abre la app PressTo y ve a "Mis Pedidos". ¡Ahí encontrarás toda la información actualizada en tiempo real!'
    };
  }
  
  if (message.includes('ayuda') || message.includes('help')) {
    return {
      shouldReply: true,
      message: `🧺 *PressTo - Comandos Disponibles*

• "Estado" - Ver estado del pedido
• "Ayuda" - Ver este menú
• "Contacto" - Información de contacto

📱 Para más opciones, usa la app PressTo.`
    };
  }
  
  if (message.includes('contacto') || message.includes('contact')) {
    return {
      shouldReply: true,
      message: `📞 *PressTo - Contacto*

• WhatsApp: Este número
• Email: soporte@pressto.com
• Teléfono: +1 (809) 123-4567

🕒 Horario: Lun-Sab 8AM-8PM`
    };
  }

  // Default response for unrecognized messages
  return {
    shouldReply: true,
    message: '¡Hola! 👋 Soy el asistente de PressTo. Escribe "ayuda" para ver los comandos disponibles o usa la app para gestionar tus pedidos. 📱'
  };
}
