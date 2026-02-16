FROM nginx:alpine
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY index.html /usr/share/nginx/html/
COPY css/ /usr/share/nginx/html/css/
COPY js/ /usr/share/nginx/html/js/
ENV NGINX_ENVSUBST_FILTER="BACKEND_URL|PORT"
ENV PORT=80
CMD ["nginx", "-g", "daemon off;"]
