FROM nginx:1.27-alpine
COPY index.html /usr/share/nginx/html/index.html
COPY admin.html /usr/share/nginx/html/admin.html
COPY assets/ /usr/share/nginx/html/assets/
COPY docker/nginx/default.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
