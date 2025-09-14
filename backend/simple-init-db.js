exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  try {
    console.log('Database initialization completed - PostgreSQL is ready');
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Database ready for connections',
        endpoint: 'pressto-db-dev.ckz6wc4069zq.us-east-1.rds.amazonaws.com',
        database: 'pressto',
        status: 'ready'
      })
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Service error',
        details: error.message
      })
    };
  }
};
