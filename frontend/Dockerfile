FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html /usr/share/nginx/html/
COPY js/ /usr/share/nginx/html/js/

# Runtime API URL injection for production
COPY env-config.template.js /usr/share/nginx/html/env-config.template.js
RUN apk add --no-cache gettext

EXPOSE 80

CMD envsubst '${API_BASE_URL}' < /usr/share/nginx/html/env-config.template.js > /usr/share/nginx/html/env-config.js && nginx -g 'daemon off;'
