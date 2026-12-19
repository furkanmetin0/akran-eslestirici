# Tek servis: önce arayüz derlenir, sonra backend onu / altında sunar (tek port: 8000).
# Derleme ana klasörde:  docker build -f backend/Dockerfile -t kopruacik .
# Çalıştırma:            docker run -p 8000:8000 --env-file .env kopruacik
# Durum bellekte tutulur: tek örnek (1 instance) olarak çalıştırın, ölçeklemeyin.

FROM node:22-slim AS arayuz
WORKDIR /uygulama/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend .
RUN npm run build

FROM python:3.11-slim
WORKDIR /uygulama/backend
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend .
COPY icerik /uygulama/icerik
COPY --from=arayuz /uygulama/frontend/dist /uygulama/frontend/dist
ENV PORT=8000
EXPOSE 8000
# Render ve Railway PORT değişkenini kendileri verir.
CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
