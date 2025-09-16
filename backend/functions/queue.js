// Digital Queue Management
let digitalQueue = [];

// Simulate other customers joining periodically
const mockCustomers = [
  { name: 'María García', id: 'mock_1' },
  { name: 'Carlos López', id: 'mock_2' },
  { name: 'Ana Martínez', id: 'mock_3' },
  { name: 'Luis Rodríguez', id: 'mock_4' },
  { name: 'Sofia Hernández', id: 'mock_5' },
  { name: 'Diego Morales', id: 'mock_6' }
];

// Add mock customers periodically
setInterval(() => {
  if (digitalQueue.length < 8 && Math.random() > 0.7) {
    const randomCustomer = mockCustomers[Math.floor(Math.random() * mockCustomers.length)];
    const existsAlready = digitalQueue.find(item => item.user_id === randomCustomer.id);
    
    if (!existsAlready) {
      const mockItem = {
        id: Date.now().toString() + '_mock',
        user_id: randomCustomer.id,
        user_name: randomCustomer.name,
        joinedAt: new Date().toISOString(),
        position: digitalQueue.length + 1,
        estimatedWaitTime: (digitalQueue.length + 1) * 15,
        isMock: true
      };
      digitalQueue.push(mockItem);
    }
  }
}, 30000); // Every 30 seconds

// Remove customers periodically (simulate being served)
setInterval(() => {
  if (digitalQueue.length > 0 && Math.random() > 0.6) {
    digitalQueue.shift(); // Remove first person
    // Update positions
    digitalQueue = digitalQueue.map((item, index) => ({
      ...item,
      position: index + 1,
      estimatedWaitTime: (index + 1) * 15
    }));
  }
}, 45000); // Every 45 seconds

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
    const { httpMethod } = event;
    
    switch (httpMethod) {
      case 'GET':
        return getQueueStatus(headers);
      case 'POST':
        return joinQueue(event, headers);
      case 'DELETE':
        return leaveQueue(event, headers);
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
};

function getQueueStatus(headers) {
  // Update queue positions and times
  digitalQueue = digitalQueue.map((item, index) => ({
    ...item,
    position: index + 1,
    estimatedWaitTime: (index + 1) * 15 // 15 minutes per person
  }));

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      success: true,
      queue: digitalQueue,
      totalInQueue: digitalQueue.length
    })
  };
}

function joinQueue(event, headers) {
  const { user_id, user_name } = JSON.parse(event.body || '{}');
  
  // Check if user already in queue
  const existingIndex = digitalQueue.findIndex(item => item.user_id === user_id);
  if (existingIndex !== -1) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: false,
        message: 'Ya estás en la fila',
        position: existingIndex + 1,
        queueItem: digitalQueue[existingIndex]
      })
    };
  }

  // Add to queue
  const queueItem = {
    id: Date.now().toString(),
    user_id,
    user_name,
    joinedAt: new Date().toISOString(),
    position: digitalQueue.length + 1,
    estimatedWaitTime: (digitalQueue.length + 1) * 15
  };

  digitalQueue.push(queueItem);

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      success: true,
      message: 'Te has unido a la fila digital',
      queueItem
    })
  };
}

function leaveQueue(event, headers) {
  const { user_id } = JSON.parse(event.body || '{}');
  
  const initialLength = digitalQueue.length;
  digitalQueue = digitalQueue.filter(item => item.user_id !== user_id);
  
  const removed = initialLength > digitalQueue.length;
  
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      success: removed,
      message: removed ? 'Has salido de la fila digital' : 'No estabas en la fila'
    })
  };
}
