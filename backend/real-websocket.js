const { ApiGatewayManagementApiClient, PostToConnectionCommand } = require('@aws-sdk/client-apigatewaymanagementapi');
const { DynamoDBClient, PutItemCommand, DeleteItemCommand, ScanCommand } = require('@aws-sdk/client-dynamodb');

// We'll use DynamoDB for connection storage since it's faster for WebSockets
const dynamodb = new DynamoDBClient({ region: 'us-east-1' });

exports.handler = async (event) => {
  const { routeKey, connectionId, domainName, stage } = event.requestContext;
  
  // Initialize API Gateway Management API client
  const apiGateway = new ApiGatewayManagementApiClient({
    endpoint: `https://${domainName}/${stage}`
  });

  try {
    switch (routeKey) {
      case '$connect':
        return await handleConnect(connectionId, event);
      case '$disconnect':
        return await handleDisconnect(connectionId);
      case 'subscribe':
        return await handleSubscribe(connectionId, JSON.parse(event.body), apiGateway);
      case 'updateOrderStatus':
        return await handleOrderStatusUpdate(connectionId, JSON.parse(event.body), apiGateway);
      case 'sendNotification':
        return await handleSendNotification(connectionId, JSON.parse(event.body), apiGateway);
      default:
        return { statusCode: 400, body: 'Unknown route' };
    }
  } catch (error) {
    console.error('WebSocket error:', error);
    return { statusCode: 500, body: 'Internal server error' };
  }
};

async function handleConnect(connectionId, event) {
  const userId = event.queryStringParameters?.userId;
  const role = event.queryStringParameters?.role;
  const orderId = event.queryStringParameters?.orderId;

  // Store connection in DynamoDB
  const params = {
    TableName: 'PressToConnections',
    Item: {
      connectionId: { S: connectionId },
      userId: { S: userId || 'anonymous' },
      role: { S: role || 'cliente' },
      orderId: { S: orderId || 'all' },
      connectedAt: { S: new Date().toISOString() },
      ttl: { N: Math.floor(Date.now() / 1000) + 86400 } // 24 hours TTL
    }
  };

  try {
    await dynamodb.send(new PutItemCommand(params));
    console.log(`Connection stored: ${connectionId}`);
  } catch (error) {
    console.error('Error storing connection:', error);
  }

  return { statusCode: 200, body: 'Connected' };
}

async function handleDisconnect(connectionId) {
  const params = {
    TableName: 'PressToConnections',
    Key: {
      connectionId: { S: connectionId }
    }
  };

  try {
    await dynamodb.send(new DeleteItemCommand(params));
    console.log(`Connection removed: ${connectionId}`);
  } catch (error) {
    console.error('Error removing connection:', error);
  }

  return { statusCode: 200, body: 'Disconnected' };
}

async function handleSubscribe(connectionId, data, apiGateway) {
  const { subscriptions } = data;
  
  // Update connection with subscriptions
  // For now, we'll just acknowledge the subscription
  await sendToConnection(apiGateway, connectionId, {
    type: 'SUBSCRIPTION_CONFIRMED',
    subscriptions: subscriptions,
    timestamp: new Date().toISOString()
  });

  return { statusCode: 200, body: 'Subscribed' };
}

async function handleOrderStatusUpdate(connectionId, data, apiGateway) {
  const { orderId, newStatus, updatedBy, notes } = data;

  // Create status update message
  const statusUpdate = {
    type: 'ORDER_STATUS_UPDATE',
    orderId: orderId,
    newStatus: newStatus,
    updatedBy: updatedBy,
    notes: notes,
    timestamp: new Date().toISOString()
  };

  // Broadcast to all connections interested in this order
  await broadcastToOrder(apiGateway, orderId, statusUpdate);

  // Also broadcast to all admin/employee connections
  await broadcastToRoles(apiGateway, ['admin', 'empleado'], {
    type: 'GLOBAL_ORDER_UPDATE',
    ...statusUpdate
  });

  return { statusCode: 200, body: 'Status update broadcasted' };
}

async function handleSendNotification(connectionId, data, apiGateway) {
  const { targetUserId, targetRole, message, type } = data;

  const notification = {
    type: 'NOTIFICATION',
    notificationType: type,
    message: message,
    timestamp: new Date().toISOString()
  };

  if (targetUserId) {
    await broadcastToUser(apiGateway, targetUserId, notification);
  } else if (targetRole) {
    await broadcastToRoles(apiGateway, [targetRole], notification);
  }

  return { statusCode: 200, body: 'Notification sent' };
}

async function broadcastToOrder(apiGateway, orderId, message) {
  const connections = await getConnectionsByOrder(orderId);
  await sendToMultipleConnections(apiGateway, connections, message);
}

async function broadcastToUser(apiGateway, userId, message) {
  const connections = await getConnectionsByUser(userId);
  await sendToMultipleConnections(apiGateway, connections, message);
}

async function broadcastToRoles(apiGateway, roles, message) {
  const connections = await getConnectionsByRoles(roles);
  await sendToMultipleConnections(apiGateway, connections, message);
}

async function getConnectionsByOrder(orderId) {
  const params = {
    TableName: 'PressToConnections',
    FilterExpression: 'orderId = :orderId OR orderId = :all',
    ExpressionAttributeValues: {
      ':orderId': { S: orderId },
      ':all': { S: 'all' }
    }
  };

  try {
    const result = await dynamodb.send(new ScanCommand(params));
    return result.Items?.map(item => item.connectionId.S) || [];
  } catch (error) {
    console.error('Error getting connections by order:', error);
    return [];
  }
}

async function getConnectionsByUser(userId) {
  const params = {
    TableName: 'PressToConnections',
    FilterExpression: 'userId = :userId',
    ExpressionAttributeValues: {
      ':userId': { S: userId }
    }
  };

  try {
    const result = await dynamodb.send(new ScanCommand(params));
    return result.Items?.map(item => item.connectionId.S) || [];
  } catch (error) {
    console.error('Error getting connections by user:', error);
    return [];
  }
}

async function getConnectionsByRoles(roles) {
  const params = {
    TableName: 'PressToConnections',
    FilterExpression: roles.map((_, index) => `#role = :role${index}`).join(' OR '),
    ExpressionAttributeNames: {
      '#role': 'role'
    },
    ExpressionAttributeValues: roles.reduce((acc, role, index) => {
      acc[`:role${index}`] = { S: role };
      return acc;
    }, {})
  };

  try {
    const result = await dynamodb.send(new ScanCommand(params));
    return result.Items?.map(item => item.connectionId.S) || [];
  } catch (error) {
    console.error('Error getting connections by roles:', error);
    return [];
  }
}

async function sendToMultipleConnections(apiGateway, connectionIds, message) {
  const promises = connectionIds.map(connectionId => 
    sendToConnection(apiGateway, connectionId, message)
  );
  
  await Promise.allSettled(promises);
}

async function sendToConnection(apiGateway, connectionId, message) {
  try {
    await apiGateway.send(new PostToConnectionCommand({
      ConnectionId: connectionId,
      Data: JSON.stringify(message)
    }));
  } catch (error) {
    if (error.statusCode === 410) {
      // Connection is stale, remove it
      await handleDisconnect(connectionId);
    } else {
      console.error(`Error sending to connection ${connectionId}:`, error);
    }
  }
}
