// Digital queue management function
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
        return await getQueueStatus(headers);
      case 'POST':
        return await joinQueue(JSON.parse(event.body), headers);
      case 'PUT':
        return await updateQueue(JSON.parse(event.body), headers);
      case 'DELETE':
        return await leaveQueue(JSON.parse(event.body), headers);
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }
  } catch (error) {
    console.error('Queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal server error' }) };
  }
};

// Mock queue data
let digitalQueue = [
  {
    id: '1',
    user_id: 'cliente-1',
    user_name: 'Juan Cliente',
    queue_number: 1,
    status: 'waiting',
    estimated_time: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    user_id: 'cliente-2',
    user_name: 'Ana García',
    queue_number: 2,
    status: 'waiting',
    estimated_time: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
    created_at: new Date(Date.now() - 5 * 60 * 1000).toISOString()
  }
];

// Mock machines data
let machines = [
  {
    id: '1',
    name: 'Lavadora 1',
    type: 'washer',
    status: 'busy',
    current_order_id: 'order-1',
    estimated_finish: new Date(Date.now() + 45 * 60 * 1000).toISOString()
  },
  {
    id: '2',
    name: 'Lavadora 2',
    type: 'washer',
    status: 'available',
    current_order_id: null,
    estimated_finish: null
  },
  {
    id: '3',
    name: 'Secadora 1',
    type: 'dryer',
    status: 'busy',
    current_order_id: 'order-2',
    estimated_finish: new Date(Date.now() + 30 * 60 * 1000).toISOString()
  },
  {
    id: '4',
    name: 'Plancha 1',
    type: 'iron',
    status: 'available',
    current_order_id: null,
    estimated_finish: null
  }
];

async function getQueueStatus(headers) {
  const currentQueue = digitalQueue.filter(q => q.status === 'waiting');
  const availableMachines = machines.filter(m => m.status === 'available');
  const busyMachines = machines.filter(m => m.status === 'busy');

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      queue: currentQueue,
      machines: {
        available: availableMachines,
        busy: busyMachines,
        total: machines.length
      },
      estimated_wait_time: currentQueue.length * 15, // 15 minutes per person
      current_serving: currentQueue.length > 0 ? currentQueue[0].queue_number : null
    })
  };
}

async function joinQueue(queueData, headers) {
  const { user_id, user_name } = queueData;
  
  // Check if user is already in queue
  const existingEntry = digitalQueue.find(q => q.user_id === user_id && q.status === 'waiting');
  if (existingEntry) {
    return {
      statusCode: 400,
      headers,
      body: JSON.stringify({ error: 'User already in queue' })
    };
  }

  const queueNumber = Math.max(...digitalQueue.map(q => q.queue_number), 0) + 1;
  const estimatedTime = new Date(Date.now() + queueNumber * 15 * 60 * 1000).toISOString();

  const newQueueEntry = {
    id: String(digitalQueue.length + 1),
    user_id: user_id,
    user_name: user_name,
    queue_number: queueNumber,
    status: 'waiting',
    estimated_time: estimatedTime,
    created_at: new Date().toISOString()
  };

  digitalQueue.push(newQueueEntry);

  return {
    statusCode: 201,
    headers,
    body: JSON.stringify({
      queue_entry: newQueueEntry,
      position: queueNumber,
      estimated_wait: queueNumber * 15
    })
  };
}

async function updateQueue(updateData, headers) {
  const { action, queue_id, user_id } = updateData;

  if (action === 'serve_next') {
    // Mark current first person as served
    const nextInQueue = digitalQueue.find(q => q.status === 'waiting');
    if (nextInQueue) {
      nextInQueue.status = 'served';
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          served_user: nextInQueue,
          remaining_queue: digitalQueue.filter(q => q.status === 'waiting')
        })
      };
    }
  }

  if (action === 'update_machines') {
    const { machine_id, status, order_id } = updateData;
    const machine = machines.find(m => m.id === machine_id);
    
    if (machine) {
      machine.status = status;
      machine.current_order_id = order_id;
      machine.estimated_finish = status === 'busy' ? 
        new Date(Date.now() + 60 * 60 * 1000).toISOString() : null;
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ machine: machine })
      };
    }
  }

  return {
    statusCode: 400,
    headers,
    body: JSON.stringify({ error: 'Invalid action' })
  };
}

async function leaveQueue(leaveData, headers) {
  const { user_id } = leaveData;
  
  const queueIndex = digitalQueue.findIndex(q => q.user_id === user_id && q.status === 'waiting');
  if (queueIndex === -1) {
    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'User not in queue' })
    };
  }

  digitalQueue[queueIndex].status = 'cancelled';

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ message: 'Left queue successfully' })
  };
}
