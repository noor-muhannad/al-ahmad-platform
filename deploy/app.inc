    root /usr/share/nginx/html;
    server_tokens off;
    client_max_body_size 64k;
    gzip on;
    gzip_types text/css text/javascript application/javascript application/json application/manifest+json image/svg+xml;

    # Browsers ignore this one on plain HTTP.
    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Content-Type-Options nosniff always;
    add_header X-Frame-Options DENY always;
    add_header Referrer-Policy no-referrer always;
    add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' wss://$host; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'" always;
    add_header Cache-Control $app_cache always;

    location ~ ^/(api|b)/ {
        # Wristband codes stay out of the log.
        access_log off;
        proxy_pass http://alahmad_api;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        # Replaced, not appended: a visitor cannot fake an address.
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 65s;
        # The server sets its own headers for these paths.
        add_header X-Frame-Options DENY always;
    }

    location / { try_files $uri $uri/ /index.html; }
