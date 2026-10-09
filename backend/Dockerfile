FROM python:3.11-slim

WORKDIR /app

# Copiar todo el backend
COPY . /app

# Variables de entorno para producción
ENV PYTHONUNBUFFERED=1
ENV PORT=8080

EXPOSE 8080

# Iniciar servidor REST con frontend incluido
CMD ["python", "server.py"]

