// Simple database viewer - shows what we expect to see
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
    const action = event.queryStringParameters?.action || 'info';

    const databaseInfo = {
      database: 'pressto_db',
      host: 'pressto-db-dev.ckz6wc4069zq.us-east-1.rds.amazonaws.com',
      engine: 'PostgreSQL 15.4',
      status: 'available',
      ssl: 'enabled',
      
      tables_structure: {
        orders: {
          description: 'Tabla principal de pedidos',
          columns: [
            'id (SERIAL PRIMARY KEY)',
            'qr_code (VARCHAR UNIQUE) - Código QR del pedido',
            'client_id (VARCHAR) - ID del cliente',
            'client_name (VARCHAR) - Nombre del cliente',
            'status (VARCHAR) - Estado actual del pedido',
            'payment_status (VARCHAR) - Estado del pago',
            'subtotal (DECIMAL) - Subtotal sin envío',
            'delivery_fee (DECIMAL) - Costo de envío',
            'total_amount (DECIMAL) - Total final',
            'pickup_address (TEXT) - Dirección de recogida',
            'delivery_address (TEXT) - Dirección de entrega',
            'delivery_coordinates (JSONB) - Coordenadas GPS',
            'estimated_delivery (TIMESTAMP) - Entrega estimada',
            'processing_started (TIMESTAMP) - Inicio procesamiento',
            'completed_at (TIMESTAMP) - Fecha completado',
            'created_at (TIMESTAMP) - Fecha creación',
            'updated_at (TIMESTAMP) - Última actualización'
          ],
          estimated_rows: 0,
          auto_created: 'Se crea automáticamente al hacer el primer pedido'
        },
        
        order_items: {
          description: 'Artículos/prendas de cada pedido',
          columns: [
            'id (SERIAL PRIMARY KEY)',
            'order_id (INTEGER FK) - Referencia al pedido',
            'garment_type (VARCHAR) - Tipo de prenda',
            'quantity (INTEGER) - Cantidad',
            'price (DECIMAL) - Precio unitario',
            'special_instructions (TEXT) - Instrucciones especiales',
            'ai_analysis (JSONB) - Análisis de AWS Rekognition',
            'image_url (TEXT) - URL de la imagen en S3',
            'created_at (TIMESTAMP) - Fecha creación'
          ],
          estimated_rows: 0,
          auto_created: 'Se crea con los artículos del pedido'
        },
        
        order_history: {
          description: 'Historial completo de cambios de estado',
          columns: [
            'id (SERIAL PRIMARY KEY)',
            'order_id (INTEGER FK) - Referencia al pedido',
            'status (VARCHAR) - Nuevo estado',
            'changed_by_id (VARCHAR) - ID del usuario que cambió',
            'changed_by_name (VARCHAR) - Nombre del usuario',
            'notes (TEXT) - Notas del cambio',
            'created_at (TIMESTAMP) - Fecha del cambio'
          ],
          estimated_rows: 0,
          auto_created: 'Se registra cada cambio de estado'
        },
        
        queue_entries: {
          description: 'Fila digital de procesamiento',
          columns: [
            'id (SERIAL PRIMARY KEY)',
            'order_id (INTEGER FK) - Referencia al pedido',
            'user_id (VARCHAR) - ID del usuario en fila',
            'user_name (VARCHAR) - Nombre del usuario',
            'queue_number (INTEGER) - Posición en la fila',
            'status (VARCHAR) - Estado en fila (waiting/processing/completed)',
            'estimated_time (TIMESTAMP) - Tiempo estimado de procesamiento',
            'created_at (TIMESTAMP) - Fecha ingreso a fila',
            'updated_at (TIMESTAMP) - Última actualización'
          ],
          estimated_rows: 0,
          auto_created: 'Se agrega automáticamente al crear pedido'
        }
      },

      connection_info: {
        host: process.env.DB_HOST || 'pressto-db-dev.ckz6wc4069zq.us-east-1.rds.amazonaws.com',
        port: 5432,
        database: 'pressto_db',
        user: 'postgres',
        ssl: true,
        connection_string: 'postgresql://postgres:PressTo2025!@pressto-db-dev.ckz6wc4069zq.us-east-1.rds.amazonaws.com:5432/pressto_db?sslmode=require'
      },

      how_to_view: {
        method_1: 'Crear un pedido desde la app para inicializar las tablas',
        method_2: 'Usar pgAdmin o DBeaver con la connection string',
        method_3: 'AWS RDS Query Editor en la consola de AWS',
        method_4: 'psql desde terminal con la connection string'
      },

      next_steps: [
        '1. Crear un pedido desde la app móvil',
        '2. Las tablas se crearán automáticamente',
        '3. Los datos se persistirán en PostgreSQL',
        '4. Cada acción quedará registrada con timestamp y usuario'
      ]
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        ...databaseInfo,
        timestamp: new Date().toISOString(),
        status: 'Database ready - waiting for first order to initialize tables'
      })
    };

  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Database info failed',
        details: error.message
      })
    };
  }
};
