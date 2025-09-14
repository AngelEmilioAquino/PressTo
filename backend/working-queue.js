// Working queue function without external dependencies
let digitalQueue = [];
let queueCounter = 1;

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
    const { httpMethod } = event;

    switch (httpMethod) {
      case 'GET':
        return await getQueueStatus(headers);
      case 'POST':
        return await joinQueue(event, headers);
      case 'PUT':
        return await updateQueue(event, headers);
      case 'DELETE':
        return await leaveQueue(event, headers);
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }
  } catch (error) {
    console.error('Queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Queue service failed' }) };
  }
};

async function getQueueStatus(headers) {
  try {
    // Clean old entries (older than 2 hours)
    const twoHoursAgo = Date.now() - (2 * 60 * 60 * 1000);
    digitalQueue = digitalQueue.filter(item => 
      new Date(item.created_at).getTime() > twoHoursAgo
    );

    const currentQueue = digitalQueue.filter(item => item.status === 'waiting');
    const estimatedWaitTime = currentQueue.length * 15; // 15 min per person

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        queue: currentQueue,
        total_waiting: currentQueue.length,
        estimated_wait_time: estimatedWaitTime,
        current_serving: digitalQueue.find(item => item.status === 'serving') || null,
        queue_open: true
      })
    };
  } catch (error) {
    console.error('Get queue status error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get queue status' }) };
  }
}

async function joinQueue(event, headers) {
  try {
    const { user_id, user_name } = JSON.parse(event.body);
    
    // Check if user already in queue
    const existingEntry = digitalQueue.find(item => 
      item.user_id === user_id && item.status === 'waiting'
    );
    
    if (existingEntry) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Ya estás en la fila' })
      };
    }

    const queueEntry = {
      id: `queue-${queueCounter++}`,
      user_id: user_id,
      user_name: user_name,
      queue_number: queueCounter,
      status: 'waiting',
      estimated_time: new Date(Date.now() + (digitalQueue.length * 15 * 60 * 1000)).toISOString(),
      created_at: new Date().toISOString()
    };

    digitalQueue.push(queueEntry);

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        queue_entry: queueEntry,
        position: digitalQueue.filter(item => item.status === 'waiting').length,
        message: 'Te has unido a la fila digital'
      })
    };
  } catch (error) {
    console.error('Join queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to join queue' }) };
  }
}

async function updateQueue(event, headers) {
  try {
    const { action, queue_id, user_id } = JSON.parse(event.body);
    
    if (action === 'serve_next') {
      // Mark current as served and serve next
      digitalQueue = digitalQueue.map(item => 
        item.status === 'serving' ? { ...item, status: 'served' } : item
      );
      
      const nextInLine = digitalQueue.find(item => item.status === 'waiting');
      if (nextInLine) {
        digitalQueue = digitalQueue.map(item => 
          item.id === nextInLine.id ? { ...item, status: 'serving' } : item
        );
      }
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Fila actualizada'
      })
    };
  } catch (error) {
    console.error('Update queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to update queue' }) };
  }
}

async function leaveQueue(event, headers) {
  try {
    const { user_id } = JSON.parse(event.body);
    
    digitalQueue = digitalQueue.filter(item => item.user_id !== user_id);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Has salido de la fila'
      })
    };
  } catch (error) {
    console.error('Leave queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to leave queue' }) };
  }
}
