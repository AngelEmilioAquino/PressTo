-- PressTo Real Database Schema
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table with real authentication
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) CHECK (role IN ('cliente', 'empleado', 'delivery', 'admin')) NOT NULL DEFAULT 'cliente',
    phone VARCHAR(20),
    address TEXT,
    points INTEGER DEFAULT 0,
    level VARCHAR(20) DEFAULT 'bronce',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP
);

-- User addresses for delivery
CREATE TABLE user_addresses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    address TEXT NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    label VARCHAR(50) DEFAULT 'Casa',
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Orders with real tracking
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    qr_code VARCHAR(255) UNIQUE NOT NULL,
    client_id UUID REFERENCES users(id),
    employee_id UUID REFERENCES users(id),
    delivery_id UUID REFERENCES users(id),
    status VARCHAR(20) CHECK (status IN ('recibido', 'lavando', 'secando', 'planchado', 'listo', 'en_camino', 'entregado', 'cancelado')) DEFAULT 'recibido',
    payment_status VARCHAR(20) CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')) DEFAULT 'pending',
    total_amount DECIMAL(10,2) NOT NULL,
    pickup_address TEXT,
    delivery_address TEXT,
    pickup_coordinates POINT,
    delivery_coordinates POINT,
    estimated_delivery TIMESTAMP,
    actual_delivery TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Order items with AI analysis
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    garment_type VARCHAR(100) NOT NULL,
    quantity INTEGER DEFAULT 1,
    price DECIMAL(10,2) NOT NULL,
    special_instructions TEXT,
    before_photo_url VARCHAR(500),
    after_photo_url VARCHAR(500),
    ai_analysis JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Real status history tracking
CREATE TABLE order_status_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL,
    changed_by UUID REFERENCES users(id),
    photo_url VARCHAR(500),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Real payments with Stripe integration
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    stripe_payment_intent_id VARCHAR(255),
    stripe_customer_id VARCHAR(255),
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'usd',
    status VARCHAR(20) CHECK (status IN ('pending', 'completed', 'failed', 'refunded')) DEFAULT 'pending',
    payment_method VARCHAR(50),
    receipt_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP
);

-- Real gamification system
CREATE TABLE rewards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    points_required INTEGER NOT NULL,
    discount_percentage DECIMAL(5,2),
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Point transactions tracking
CREATE TABLE point_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(id),
    points INTEGER NOT NULL,
    transaction_type VARCHAR(20) CHECK (transaction_type IN ('earned', 'redeemed')) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- User coupons
CREATE TABLE user_coupons (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    reward_id UUID REFERENCES rewards(id),
    code VARCHAR(50) UNIQUE NOT NULL,
    is_used BOOLEAN DEFAULT false,
    used_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Real digital queue
CREATE TABLE queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id),
    client_id UUID REFERENCES users(id),
    position INTEGER NOT NULL,
    priority VARCHAR(20) DEFAULT 'normal',
    status VARCHAR(20) DEFAULT 'active',
    estimated_time INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMP,
    cancelled_at TIMESTAMP
);

CREATE TABLE digital_queue (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    queue_number INTEGER NOT NULL,
    estimated_time TIMESTAMP,
    status VARCHAR(20) CHECK (status IN ('waiting', 'ready', 'served', 'cancelled')) DEFAULT 'waiting',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    served_at TIMESTAMP
);

-- Machine management
CREATE TABLE machines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    type VARCHAR(50) CHECK (type IN ('washer', 'dryer', 'iron')) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('available', 'busy', 'maintenance')) DEFAULT 'available',
    current_order_id UUID REFERENCES orders(id),
    estimated_finish TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Real notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    order_id UUID REFERENCES orders(id),
    type VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT false,
    sent_push BOOLEAN DEFAULT false,
    sent_whatsapp BOOLEAN DEFAULT false,
    whatsapp_sid VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Employee performance tracking
CREATE TABLE employee_performance (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES users(id),
    date DATE DEFAULT CURRENT_DATE,
    orders_processed INTEGER DEFAULT 0,
    avg_processing_time INTERVAL,
    quality_score DECIMAL(3,2) DEFAULT 0.00,
    points_earned INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Delivery tracking
CREATE TABLE delivery_tracking (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id),
    delivery_id UUID REFERENCES users(id),
    current_location POINT,
    estimated_arrival TIMESTAMP,
    actual_arrival TIMESTAMP,
    distance_km DECIMAL(8,2),
    delivery_fee DECIMAL(8,2),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Promotions created by admin
CREATE TABLE promotions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    discount_type VARCHAR(20) CHECK (discount_type IN ('percentage', 'fixed')) NOT NULL,
    discount_value DECIMAL(10,2) NOT NULL,
    min_order_amount DECIMAL(10,2),
    max_uses INTEGER,
    current_uses INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    starts_at TIMESTAMP,
    expires_at TIMESTAMP,
    created_by UUID REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Analytics and reports
CREATE TABLE analytics_daily (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    date DATE DEFAULT CURRENT_DATE,
    total_orders INTEGER DEFAULT 0,
    total_revenue DECIMAL(12,2) DEFAULT 0.00,
    new_customers INTEGER DEFAULT 0,
    avg_order_value DECIMAL(10,2) DEFAULT 0.00,
    orders_by_status JSONB,
    revenue_by_service JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_orders_client_id ON orders(client_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_point_transactions_user_id ON point_transactions(user_id);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);
CREATE INDEX idx_user_addresses_user_id ON user_addresses(user_id);
CREATE INDEX idx_payments_order_id ON payments(order_id);
CREATE INDEX idx_digital_queue_status ON digital_queue(status);
CREATE INDEX idx_machines_status ON machines(status);

-- Create admin user
INSERT INTO users (id, email, password_hash, full_name, role, created_at) VALUES 
(uuid_generate_v4(), 'admin@pressto.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin PressTo', 'admin', NOW());

-- Initial rewards
INSERT INTO rewards (name, description, points_required, discount_percentage, is_active) VALUES
('Descuento Bronce', '5% de descuento en tu próximo pedido', 100, 5.00, true),
('Descuento Plata', '10% de descuento en tu próximo pedido', 500, 10.00, true),
('Descuento Oro', '15% de descuento en tu próximo pedido', 1000, 15.00, true),
('Descuento VIP', '20% de descuento en tu próximo pedido', 2000, 20.00, true);

-- Initial machines
INSERT INTO machines (name, type, status) VALUES
('Lavadora Industrial 1', 'washer', 'available'),
('Lavadora Industrial 2', 'washer', 'available'),
('Lavadora Industrial 3', 'washer', 'available'),
('Secadora Industrial 1', 'dryer', 'available'),
('Secadora Industrial 2', 'dryer', 'available'),
('Estación de Planchado 1', 'iron', 'available'),
('Estación de Planchado 2', 'iron', 'available');

-- Functions for automatic updates
CREATE OR REPLACE FUNCTION update_user_level()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE users SET 
        level = CASE 
            WHEN NEW.points >= 2000 THEN 'oro'
            WHEN NEW.points >= 500 THEN 'plata'
            ELSE 'bronce'
        END,
        updated_at = NOW()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_user_level
    AFTER UPDATE OF points ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_user_level();

-- Function to update analytics
CREATE OR REPLACE FUNCTION update_daily_analytics()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO analytics_daily (date, total_orders, total_revenue)
    VALUES (CURRENT_DATE, 1, NEW.total_amount)
    ON CONFLICT (date) DO UPDATE SET
        total_orders = analytics_daily.total_orders + 1,
        total_revenue = analytics_daily.total_revenue + NEW.total_amount;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_analytics
    AFTER INSERT ON orders
    FOR EACH ROW
    EXECUTE FUNCTION update_daily_analytics();
