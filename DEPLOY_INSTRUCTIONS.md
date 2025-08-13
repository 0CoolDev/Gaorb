# GalaxyOrb VPS Deployment Instructions
## Deploy to https://nullme.lol

Since SSH access is having issues, here are manual steps to deploy GalaxyOrb to your VPS:

## Method 1: Quick Deploy with Script (Recommended)

1. **Connect to your VPS** using your preferred SSH client (PuTTY, Termius, etc.)
   ```
   ssh root@95.217.132.221 -p 9922
   ```

2. **Upload and run the deployment script:**
   ```bash
   # Download the deployment script
   wget https://raw.githubusercontent.com/NullMeDev/Gaorb/main/deploy-to-vps.sh
   
   # Make it executable
   chmod +x deploy-to-vps.sh
   
   # Run the deployment
   sudo ./deploy-to-vps.sh
   ```

## Method 2: Manual Step-by-Step Deployment

### 1. Connect to VPS
```bash
ssh root@95.217.132.221 -p 9922
```

### 2. Update System
```bash
apt update && apt upgrade -y
```

### 3. Install Required Software
```bash
# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
apt install -y nodejs

# Install nginx
apt install -y nginx

# Install PM2
npm install -g pm2

# Install git
apt install -y git
```

### 4. Clone the Repository
```bash
# Create app directory
mkdir -p /var/www/galaxyorb
cd /var/www/galaxyorb

# Clone your repository (using the original version)
git clone https://github.com/NullMeDev/Gaorb.git .

# Reset to original version (before optimizations)
git reset --hard 8ad7dfc
```

### 5. Install Dependencies and Build
```bash
# Install Node packages
npm install

# Build the application
npm run build
```

### 6. Configure Nginx
Create file `/etc/nginx/sites-available/nullme.lol`:

```nginx
server {
    listen 80;
    server_name nullme.lol www.nullme.lol;
    
    # Redirect to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name nullme.lol www.nullme.lol;
    
    # SSL certificates (will be added by certbot)
    # ssl_certificate /etc/letsencrypt/live/nullme.lol/fullchain.pem;
    # ssl_certificate_key /etc/letsencrypt/live/nullme.lol/privkey.pem;
    
    # Serve static files
    location / {
        root /var/www/galaxyorb/dist/public;
        try_files $uri $uri/ /index.html;
    }
    
    # API proxy
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Enable the site:
```bash
ln -s /etc/nginx/sites-available/nullme.lol /etc/nginx/sites-enabled/
nginx -t
systemctl restart nginx
```

### 7. Start Application with PM2
```bash
# Create ecosystem file
cat > /var/www/galaxyorb/ecosystem.config.js << 'EOF'
module.exports = {
  apps: [{
    name: "galaxyorb",
    script: "./dist/index.js",
    env: {
      NODE_ENV: "production",
      PORT: 3000
    }
  }]
};
EOF

# Start the app
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 8. Setup SSL with Let's Encrypt
```bash
# Install certbot
apt install -y certbot python3-certbot-nginx

# Get SSL certificate
certbot --nginx -d nullme.lol -d www.nullme.lol
```

### 9. Configure Firewall
```bash
ufw allow 22
ufw allow 80
ufw allow 443
ufw enable
```

## Performance Optimization for VPS

Since we're running on a dedicated VPS, the original 25,000 particles should work fine. The VPS has dedicated resources unlike GitHub Pages.

If you still experience performance issues, you can adjust these values in `/var/www/galaxyorb/client/src/pages/GalaxyLoginPage.tsx`:

```javascript
// Original settings (beautiful but heavy)
particleDensity: 25000,  // Can reduce to 15000 if needed
rotationSpeed: 0.6,
bloomIntensity: 2.2,     // Can reduce to 1.8 if needed
```

## Monitoring and Maintenance

### Check Application Status
```bash
pm2 status
pm2 logs galaxyorb
```

### Update Application
```bash
cd /var/www/galaxyorb
git pull origin main
npm install
npm run build
pm2 restart galaxyorb
```

### Monitor Server Resources
```bash
htop  # CPU and memory usage
df -h  # Disk usage
pm2 monit  # PM2 monitoring
```

## Troubleshooting

### If the app won't start:
```bash
# Check logs
pm2 logs galaxyorb --lines 100

# Check if port 3000 is in use
lsof -i :3000

# Restart everything
pm2 kill
pm2 start ecosystem.config.js
```

### If nginx shows 502 error:
```bash
# Check if app is running
pm2 status

# Check nginx error log
tail -f /var/log/nginx/error.log

# Restart services
pm2 restart galaxyorb
systemctl restart nginx
```

## Expected Result

Once deployed, your GalaxyOrb will be accessible at:
- https://nullme.lol
- https://www.nullme.lol

The VPS should handle the original 25,000 particles without issues since it has dedicated CPU and GPU resources.

## Support

If you encounter issues, check:
1. PM2 logs: `pm2 logs galaxyorb`
2. Nginx logs: `/var/log/nginx/error.log`
3. System resources: `htop`

---
Good luck with your deployment! The original beautiful galaxy visualization should run smoothly on your VPS.
