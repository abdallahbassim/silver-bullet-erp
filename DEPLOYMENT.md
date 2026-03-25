# 🚀 Deployment Guide (v125)

## Using Docker (recommended)

### 1. Install docker
```bash
sudo apt update
sudo apt install docker.io docker-compose -y
```

### 2. Run system
```bash
docker-compose up --build
```

Access:
http://your-server-ip:8000

---

## Production Tips

### Domain
- use nginx + domain
- point domain to server IP

### SSL
- install certbot
```bash
sudo apt install certbot python3-certbot-nginx
```

### Backup
```bash
docker exec -t <db_container> pg_dump -U erp_user erp_db > backup.sql
```

---

## Result

Your ERP is now:
- online
- multi-user
- production ready
