# Deployment Guide: Next.js (App Router) + Prisma App to AWS EC2 (Ubuntu)

This document contains step-by-step instructions and copy-pasteable commands to deploy your Next.js + Prisma app from this repository to an Ubuntu EC2 instance. It's written so you can paste it into GPT or a terminal editor.

---

## Assumptions
- Your app uses Next.js App Router and runs in production with `next build` + `next start` on port `3000`.
- Database is PostgreSQL (RDS recommended) and Prisma is used.
- You use S3 for file storage via presigned URLs (or will use IAM role / keys).
- You have a domain (e.g., `example.com`) and can set DNS to point to EC2 public IP.
- EC2 keypair file is `my-key.pem` and accessible from your machine.

---

## Overview
1. Create EC2 (Ubuntu) and security groups (SSH/HTTP/HTTPS).
2. SSH into EC2 and install Node, nginx, PM2, Certbot.
3. Copy or clone your repo to EC2.
4. Create `.env.production` with secrets.
5. Build app and run with PM2 (or systemd).
6. Run Prisma migrations.
7. Configure nginx as reverse proxy and enable SSL with Certbot.
8. (Optional) attach IAM role for S3 access.

---

## 1) Provision EC2 and Security Group
- Launch an EC2 Ubuntu 22.04 LTS instance (t3.small or similar).
- Create / attach an SSH Key pair (download `my-key.pem`).
- Security Group inbound rules:
  - SSH (22) — restrict to your IP (or 0.0.0.0/0 for testing, but avoid for prod)
  - HTTP (80) — 0.0.0.0/0
  - HTTPS (443) — 0.0.0.0/0
  - (optional) port 3000 — 0.0.0.0/0 for debugging only (not recommended long-term)

If using RDS, ensure RDS security group allows traffic from the EC2 instance (either by reference to EC2 SG or by allowing EC2 private IP range).

---

## 2) SSH from Windows PowerShell
Replace `<EC2_PUBLIC_IP>` and `my-key.pem` accordingly.

PowerShell local commands:

```powershell
# make key secure locally (Windows)
icacls .\my-key.pem /inheritance:r
icacls .\my-key.pem /grant:r "$($env:USERNAME):(R)"

# SSH into instance
ssh -i .\my-key.pem ubuntu@<EC2_PUBLIC_IP>
```

(If you use WSL, you can also use Linux tools.)

---

## 3) Bootstrap server (on EC2)
Run these commands once logged into the Ubuntu instance.

```bash
# update & essentials
sudo apt update && sudo apt -y upgrade
sudo apt -y install build-essential git curl nginx

# install Node.js 18 (LTS)
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt -y install nodejs

# verify
node -v
npm -v

# install PM2 globally
sudo npm install -g pm2
```

---

## 4) Deploy code to server
Option A — clone from repo (recommended if you use source control):

```bash
cd /home/ubuntu
git clone https://github.com/your-username/your-repo.git pengumpulan
cd pengumpulan
npm ci
```

Option B — copy from local (scp/rsync):

```powershell
# from Windows (PowerShell)
scp -i .\my-key.pem -r .\path\to\project ubuntu@<EC2_PUBLIC_IP>:/home/ubuntu/pengumpulan
```

Then on server:

```bash
cd /home/ubuntu/pengumpulan
npm ci
```

---

## 5) Environment variables (.env.production)
Create `.env.production` at project root (not committed). Example contents — adapt values:

```
DATABASE_URL="postgresql://DBUSER:DBPASS@your-rds-endpoint:5432/dbname?schema=public"
NEXTAUTH_SECRET="<A_LONG_RANDOM_SECRET>"
NEXTAUTH_URL="https://example.com"
AWS_REGION="ap-southeast-1"
S3_BUCKET_NAME="your-bucket"
AWS_ACCESS_KEY_ID="AKIA..."
AWS_SECRET_ACCESS_KEY="..."
# any NEXT_PUBLIC_ variables required by your client
```

Save and protect file:

```bash
chmod 600 .env.production
```

Note: It's more secure to attach an IAM role to the EC2 instance for S3 access and avoid storing AWS keys on disk. See section "IAM role" below.

---

## 6) Build & run (PM2)
Build and start the app in production mode.

```bash
# in project root
npm run build

# start with PM2 using npm start script
pm2 start npm --name "pengumpulan" -- start --env production
pm2 save
# setup PM2 to run on boot (this prints a command you must run as sudo)
pm2startup_cmd=$(pm2 startup systemd -u $USER --hp $HOME)
# Run the printed command (pm2 startup outputs a command to run as sudo). Example on a server you run the printed command.
```

PM2 will run `npm start` (which should call `next start`). If you configured a custom port, ensure it's `3000` or adjust nginx accordingly.

Alternative: Use `pm2 ecosystem` file. (See example below.)

---

## 7) Prisma migrations & seed
If you use migrations in production, apply them on the server (ensure `.env.production` is present):

```bash
npx prisma migrate deploy      # applies pending migrations
# or, if you used db push for simpler setups:
npx prisma db push
# run seeds if you have them
node prisma/seed.js
```

Note: `prisma migrate deploy` is the recommended command for CI / production.

---

## 8) nginx reverse proxy
Create an nginx site file to forward HTTP/HTTPS to `http://127.0.0.1:3000`.

```bash
sudo tee /etc/nginx/sites-available/pengumpulan <<'NGINX'
server {
    listen 80;
    server_name example.com www.example.com;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;

        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
NGINX

sudo ln -s /etc/nginx/sites-available/pengumpulan /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Now visiting `http://example.com` should proxy to your Next app.

---

## 9) Enable HTTPS with Certbot (Let’s Encrypt)
Make sure your domain DNS A record points to the EC2 public IP before running Certbot.

```bash
sudo apt update
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d example.com -d www.example.com
```

Follow prompts. Certbot will modify nginx config to redirect HTTP to HTTPS and generate certificates. Certbot will auto-renew certificates.

---

## 10) IAM role (recommended) or AWS keys
Recommended: create an IAM role with S3 permissions and attach it to the EC2 instance profile.

Example minimal S3 policy (restrict to your bucket prefix):

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject", "s3:ListBucket"],
      "Resource": [
        "arn:aws:s3:::your-bucket",
        "arn:aws:s3:::your-bucket/*"
      ]
    }
  ]
}
```

Attach policy to IAM role and add role to EC2 instance. In that case, remove AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY from `.env.production` and let SDK pick up instance role credentials.

---

## 11) Logs & monitoring
- PM2 logs: `pm2 logs pengumpulan` or `pm2 monit`.
- Nginx: `/var/log/nginx/access.log` and `/var/log/nginx/error.log`.
- Systemd: `journalctl -u nginx -f`.

---

## 12) Updating the app (deploy new version)
On the server:

```bash
cd /home/ubuntu/pengumpulan
git pull
npm ci
npm run build
pm2 restart pengumpulan
# if migrations changed:
npx prisma migrate deploy
```

---

## 13) Optional: systemd service example (instead of PM2)
Create `/etc/systemd/system/pengumpulan.service`:

```ini
[Unit]
Description=Pengumpulan Next.js app
After=network.target

[Service]
Type=simple
User=ubuntu
WorkingDirectory=/home/ubuntu/pengumpulan
EnvironmentFile=/home/ubuntu/pengumpulan/.env.production
ExecStart=/usr/bin/npm start
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Then enable & start:

```bash
sudo systemctl daemon-reload
sudo systemctl enable pengumpulan
sudo systemctl start pengumpulan
sudo systemctl status pengumpulan
```

If using systemd you must ensure the environment variables are loaded (via `EnvironmentFile` or exported in a wrapper script).

---

## 14) PM2 `ecosystem.config.js` example
Place at project root to manage env per deployment:

```js
module.exports = {
  apps: [
    {
      name: 'pengumpulan',
      script: 'npm',
      args: 'start',
      env_production: {
        NODE_ENV: 'production',
        // PM2 won't load .env.production automatically; use process manager or load in script
      }
    }
  ]
}
```

Start it with:

```bash
pm install -g pm2
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup systemd
```

---

## 15) Prisma & DATABASE notes
- Use `npx prisma migrate deploy` in production.
- Keep `schema.prisma` and migration files in repo.
- If using RDS, create a maintenance plan and backups.

---

## 16) Troubleshooting
- 502 from nginx: check `pm2 status` and `pm2 logs`; ensure app listens on 127.0.0.1:3000.
- Prisma DB connection error: confirm `DATABASE_URL`, security group rules and that RDS accepts connections from EC2.
- Certbot failure: ensure DNS A points to EC2 public IP and port 80 is open.

---

## 17) Security tips
- Prefer IAM instance roles to embedded AWS keys.
- Use HTTPS always (Certbot), and set `NEXTAUTH_URL` to `https://your-domain`.
- Lock SSH to known IPs and disable password auth.
- Keep packages & Ubuntu updated.

---

## 18) Quick checklist before going live
- [ ] Domain DNS A record → EC2 IP
- [ ] `.env.production` configured and secured
- [ ] Prisma migrations applied
- [ ] Nginx proxy + Certbot configured
- [ ] IAM role attached (if used) or keys rotated
- [ ] PM2/systemd started and enabled on boot

---

## 19) Useful commands summary (copyable)
PowerShell (local):
```powershell
# Secure key
icacls .\my-key.pem /inheritance:r
icacls .\my-key.pem /grant:r "$($env:USERNAME):(R)"
# SCP upload
scp -i .\my-key.pem -r .\path\to\project ubuntu@<EC2_PUBLIC_IP>:/home/ubuntu/pengumpulan
# SSH
ssh -i .\my-key.pem ubuntu@<EC2_PUBLIC_IP>
```

On server (bash):
```bash
# install
sudo apt update && sudo apt -y upgrade
sudo apt -y install build-essential git curl nginx
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt -y install nodejs
sudo npm install -g pm2

# deploy
cd /home/ubuntu/pengumpulan
npm ci
npm run build
pm2 start npm --name "pengumpulan" -- start --env production
pm2 save
pm2 startup systemd

# prisma
npx prisma migrate deploy

# nginx
sudo ln -s /etc/nginx/sites-available/pengumpulan /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# certbot
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d example.com -d www.example.com
```

---

## 20) Want me to generate these extras?
- `ecosystem.config.js` pre-filled with your `npm start` and env placeholders.
- `pengumpulan.service` systemd unit (templated with your path).
- A sample `.env.production.example` with variable names only (no secrets).
- IAM policy JSON prepared to paste into AWS console.

Tell me which extras you want and I will create them in the repo (or paste them here for quick copy/paste).