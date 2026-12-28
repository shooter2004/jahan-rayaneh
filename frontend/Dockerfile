# ---- Frontend container (nginx serves the static shop + proxies /api) ----
FROM nginx:1.27-alpine

COPY index.html /usr/share/nginx/html/index.html
COPY admin.html /usr/share/nginx/html/admin.html
COPY checkout.html /usr/share/nginx/html/checkout.html
COPY config.html /usr/share/nginx/html/config.html
COPY assets/ /usr/share/nginx/html/assets/
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
