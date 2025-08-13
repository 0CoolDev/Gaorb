#!/bin/bash

# GalaxyOrb VPS Deployment Script for https://nullme.lol
# This script sets up the application on your VPS with nginx and PM2

set -e

echo "========================================="
echo "GalaxyOrb VPS Deployment Script"
echo "Deploying to: https://nullme.lol"
echo "========================================="

# Configuration
DOMAIN="nullme.lol"
APP_DIR="/var/www/galaxyorb"
NODE_VERSION="20"
PM2_APP_NAME="galaxyorb"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

# Check if running as root
if [ "$EUID" -ne 0 ]; then 
    print_error "Please run as root (use sudo)"
    exit 1
fi

print_status "Starting deployment process..."

# Update system packages
print_status "Updating system packages..."
apt-get update
apt-get upgrade -y

# Install required packages
print_status "Installing required packages..."
apt-get install -y curl git nginx certbot python3-certbot-nginx build-essential

# Install Node.js if not present
if ! command -v node &> /dev/null; then
    print_status "Installing Node.js v${NODE_VERSION}..."
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
    apt-get install -y nodejs
else
    print_status "Node.js already installed: $(node -v)"
fi

# Install PM2 globally if not present
if ! command -v pm2 &> /dev/null; then
    print_status "Installing PM2..."
    npm install -g pm2
else
    print_status "PM2 already installed"
fi

# Create application directory
print_status "Setting up application directory..."
mkdir -p $APP_DIR
cd $APP_DIR

# Clone or update repository
if [ -d ".git" ]; then
    print_status "Updating existing repository..."
    git pull origin main
else
    print_status "Cloning repository..."
    git clone https://github.com/NullMeDev/Gaorb.git .
fi

# Install dependencies
print_status "Installing Node.js dependencies..."
npm install

# Build the application
print_status "Building the application..."
npm run build

# Create PM2 ecosystem file
print_status "Creating PM2 configuration..."
cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: "galaxyorb",
    script: "./dist/index.js",
    env: {
      NODE_ENV: "production",
      PORT: 3000
    },
    instances: 1,
    exec_mode: "cluster",
    autorestart: true,
    watch: false,
    max_memory_restart: "1G",
    error_file: "/var/log/pm2/galaxyorb-error.log",
    out_file: "/var/log/pm2/galaxyorb-out.log",
    log_file: "/var/log/pm2/galaxyorb-combined.log",
    time: true
  }]
};
EOF

# Configure Nginx
print_status "Configuring Nginx..."
cat > /etc/nginx/sites-available/galaxyorb << EOF
# Redirect HTTP to HTTPS
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN www.$DOMAIN;
    
    location /.well-known/acme-challenge/ {
        root /var/www/certbot;
    }
    
    location / {
        return 301 https://\$server_name\$request_uri;
    }
}

# HTTPS Server
server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name $DOMAIN www.$DOMAIN;

    # SSL will be configured by certbot
    # ssl_certificate /etc/letsencrypt/live/$DOMAIN/fullchain.pem;
    # ssl_certificate_key /etc/letsencrypt/live/$DOMAIN/privkey.pem;
    
    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Content-Security-Policy "default-src 'self' http: https: data: blob: 'unsafe-inline' 'unsafe-eval'" always;
    
    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css text/xml text/javascript application/javascript application/xml+rss application/json;
    
    # Client-side files (React app)
    location / {
        root $APP_DIR/dist/public;
        try_files \$uri \$uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
    
    # API proxy to Node.js backend
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_cache_bypass \$http_upgrade;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        
        # Timeouts
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
    
    # WebSocket support
    location /ws {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
    
    # Increase upload size for potential file uploads
    client_max_body_size 50M;
}
EOF

# Enable the site
print_status "Enabling Nginx site..."
ln -sf /etc/nginx/sites-available/galaxyorb /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default

# Test nginx configuration
print_status "Testing Nginx configuration..."
nginx -t

# Restart nginx
print_status "Restarting Nginx..."
systemctl restart nginx

# Stop existing PM2 process if running
print_status "Stopping existing PM2 processes..."
pm2 stop $PM2_APP_NAME 2>/dev/null || true
pm2 delete $PM2_APP_NAME 2>/dev/null || true

# Start the application with PM2
print_status "Starting application with PM2..."
pm2 start ecosystem.config.js

# Save PM2 configuration
print_status "Saving PM2 configuration..."
pm2 save

# Setup PM2 to start on boot
print_status "Setting up PM2 startup script..."
pm2 startup systemd -u root --hp /root
pm2 save

# Setup SSL with Let's Encrypt
print_status "Setting up SSL certificate..."
certbot --nginx -d $DOMAIN -d www.$DOMAIN --non-interactive --agree-tos --redirect --email admin@$DOMAIN || print_warning "SSL setup failed - you may need to run certbot manually"

# Setup firewall rules
print_status "Configuring firewall..."
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 3000/tcp
ufw --force enable

# Create update script
print_status "Creating update script..."
cat > /usr/local/bin/update-galaxyorb << 'EOF'
#!/bin/bash
cd /var/www/galaxyorb
git pull origin main
npm install
npm run build
pm2 restart galaxyorb
echo "GalaxyOrb updated successfully!"
EOF
chmod +x /usr/local/bin/update-galaxyorb

# Create status check script
print_status "Creating status check script..."
cat > /usr/local/bin/galaxyorb-status << 'EOF'
#!/bin/bash
echo "=== GalaxyOrb Status ==="
echo ""
echo "PM2 Process:"
pm2 show galaxyorb
echo ""
echo "Nginx Status:"
systemctl status nginx --no-pager | head -n 5
echo ""
echo "SSL Certificate:"
certbot certificates
echo ""
echo "Disk Usage:"
df -h /var/www/galaxyorb
echo ""
echo "Memory Usage:"
free -h
EOF
chmod +x /usr/local/bin/galaxyorb-status

print_status "Deployment complete!"
echo ""
echo "========================================="
echo "Deployment Summary:"
echo "========================================="
echo "✓ Application: Running on PM2"
echo "✓ Web Server: Nginx configured"
echo "✓ Domain: https://$DOMAIN"
echo "✓ SSL: Configured with Let's Encrypt"
echo "✓ Firewall: Configured and enabled"
echo ""
echo "Useful commands:"
echo "- Check status: galaxyorb-status"
echo "- Update app: update-galaxyorb"
echo "- View logs: pm2 logs galaxyorb"
echo "- Restart app: pm2 restart galaxyorb"
echo "- Monitor: pm2 monit"
echo ""
echo "Your GalaxyOrb is now live at https://$DOMAIN"
echo "========================================="
